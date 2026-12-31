'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');
const { Worker } = require('node:worker_threads');

const DURATION_MS = 20000; // 20s safe auto-stop per stress run

const CPU_WORKER = `
const { parentPort } = require('node:worker_threads');
let acc = 1.234567;
function slice() {
  const t0 = Date.now();
  let ops = 0;
  while (Date.now() - t0 < 45) {
    for (let i = 0; i < 25000; i++) {
      acc = Math.sin(acc + i * 0.00013) * Math.cos(acc * 0.91) + Math.sqrt(Math.abs(acc) + 1.07);
    }
    ops += 25000;
  }
  parentPort.postMessage({ ops, keep: acc > -999 });
  setImmediate(slice);
}
slice();
`;

const RAM_WORKER = `
const { parentPort } = require('node:worker_threads');
const N = 24 * 1024 * 1024; // 24M float64s = 192 MB per worker
const buf = new Float64Array(N);
for (let i = 0; i < N; i += 4096) buf[i] = i * 0.5;
let cursor = 0;
function slice() {
  const t0 = Date.now();
  let bytes = 0;
  while (Date.now() - t0 < 45) {
    const end = Math.min(N, cursor + 524288);
    for (let i = cursor; i < end; i += 8) {
      buf[i] = buf[i] * 1.000001 + 0.25;
      buf[i + 4] = buf[i] + 0.75;
    }
    bytes += (end - cursor) * 16; // read + write 8 bytes per element
    cursor = end >= N ? 0 : end;
  }
  parentPort.postMessage({ bytes });
  setImmediate(slice);
}
slice();
`;

// Without a helper of its own (Windows): writing goes through to the disk, reading may come from the memory of the system.
const DISK_WORKER = `
const fs = require('node:fs');
const { parentPort, workerData } = require('node:worker_threads');
const CHUNK = 4 * 1024 * 1024, PASS = 64 * 1024 * 1024, TOTAL = 256 * 1024 * 1024;
const MOST = 8 * 1024 ** 3; // no more is written in one run, so that the test does not wear out an SSD
const wbuf = require('node:crypto').randomBytes(CHUNK), rbuf = Buffer.allocUnsafe(CHUNK);
let fd = null, pos = 0, reading = false, wrote = 0;
try { fd = fs.openSync(workerData.file, 'w+'); } catch (e) { parentPort.postMessage({ err: e.message }); process.exit(0); }

function slice() {
  try {
    const t0 = performance.now();
    for (const end = pos + PASS; pos < end; pos += CHUNK) {
      if (reading) fs.readSync(fd, rbuf, 0, CHUNK, pos); else fs.writeSync(fd, wbuf, 0, CHUNK, pos);
    }
    if (!reading) { fs.fsyncSync(fd); wrote += PASS; }
    parentPort.postMessage({ [reading ? 'read' : 'write']: PASS, sec: (performance.now() - t0) / 1000 });
    if (pos >= TOTAL) { pos = 0; reading = !reading || wrote >= MOST; }
  } catch (e) {
    parentPort.postMessage({ err: e.message });
    return;
  }
  setImmediate(slice);
}
slice();
`;

class StressRunner {
  constructor(onChange = () => {}, diskHelper = null) {
    this.onChange = onChange;
    this.diskHelper = diskHelper; // on a Mac the collector measures the disk itself, past the memory of the system
    this.kind = null; // 'cpu' | 'gpu' | 'ram' | 'disk' | 'combo'
    this.startedAt = 0;
    this.endsAt = 0;
    this.workers = [];
    this.timer = null;
    this.scratchFile = path.join(os.tmpdir(), `pc-pulse-stress-${process.pid}.tmp`);
    this.counter = 0;
    this.lastRateAt = 0;
    this.rate = 0; // Mops/s (cpu), GB/s (ram), MB/s (disk)
    this.threads = 0;
    this.disk = { write: 0, read: 0 }; // MB/s
  }

  start(kind) {
    if (!['cpu', 'gpu', 'ram', 'disk', 'combo'].includes(kind)) return this.status();
    if (this.kind === kind) {
      this.stop();
      return this.status();
    }
    this.stop(false);
    this.kind = kind;
    this.startedAt = Date.now();
    this.endsAt = this.startedAt + DURATION_MS;
    this.counter = 0;
    this.lastRateAt = this.startedAt;
    this.rate = 0;
    this.disk = { write: 0, read: 0 };

    const cores = Math.max(1, os.cpus().length);
    const spawnEval = (code, workerData, field) => {
      const w = new Worker(code, { eval: true, workerData });
      w.on('message', m => {
        if (m && typeof m[field] === 'number') this.accumulate(m[field]);
      });
      w.on('error', () => {});
      this.workers.push(w);
    };

    if (kind === 'cpu') {
      const n = Math.max(1, cores - 1); // leave 1 logical thread responsive for smooth 60fps UI
      this.threads = n;
      for (let i = 0; i < n; i++) spawnEval(CPU_WORKER, null, 'ops');
    } else if (kind === 'ram') {
      this.threads = 2;
      for (let i = 0; i < 2; i++) spawnEval(RAM_WORKER, null, 'bytes');
    } else if (kind === 'disk') {
      this.threads = 1;
      this.startDisk();
    } else if (kind === 'gpu') {
      this.threads = 1; // executed on WebGL2 shader cores in renderer
    } else if (kind === 'combo') {
      const n = Math.max(1, cores - 2);
      this.threads = n + 1;
      for (let i = 0; i < n; i++) spawnEval(CPU_WORKER, null, 'ops');
      spawnEval(RAM_WORKER, null, 'bytes');
    }

    this.timer = setTimeout(() => this.stop(), DURATION_MS);
    this.onChange(this.status());
    return this.status();
  }

  startDisk() {
    const onPass = m => {
      if (m.err) { console.error('disk test:', m.err); this.stop(); return; }
      for (const k of ['write', 'read']) if (m[k] && m.sec > 0) {
        const now = m[k] / 1024 ** 2 / m.sec;
        this.disk[k] = this.disk[k] > 0 ? this.disk[k] * 0.65 + now * 0.35 : now;
      }
      this.rate = this.disk.write;
    };
    if (this.diskHelper) {
      const child = spawn(this.diskHelper, ['--disk-test', this.scratchFile], { stdio: ['pipe', 'pipe', 'ignore'] });
      const mine = m => { if (this.workers.includes(handle)) onPass(m); };
      const handle = { terminate: () => child.kill('SIGKILL') };
      child.on('error', e => mine({ err: e.message }));
      child.stdin.on('error', () => {});
      createInterface({ input: child.stdout }).on('line', l => mine(JSON.parse(l)));
      this.workers.push(handle);
    } else {
      const w = new Worker(DISK_WORKER, { eval: true, workerData: { file: this.scratchFile } });
      w.on('message', m => { if (this.workers.includes(w)) onPass(m); });
      w.on('error', () => {});
      this.workers.push(w);
    }
  }

  accumulate(delta) {
    this.counter += delta;
    const now = Date.now(), dt = (now - this.lastRateAt) / 1000;
    if (dt >= 0.35) {
      let instant = 0;
      if (this.kind === 'cpu' || this.kind === 'combo') instant = (this.counter / 1e6) / dt; // Mops/s
      else if (this.kind === 'ram') instant = (this.counter / (1024 ** 3)) / dt; // GB/s
      this.rate = this.rate > 0 ? this.rate * 0.65 + instant * 0.35 : instant;
      this.counter = 0;
      this.lastRateAt = now;
    }
  }

  stop(notify = true) {
    clearTimeout(this.timer);
    this.timer = null;
    const old = this.workers.splice(0);
    for (const w of old) { try { w.terminate(); } catch {} }
    try { if (fs.existsSync(this.scratchFile)) fs.unlinkSync(this.scratchFile); } catch {}
    this.kind = null;
    this.rate = 0;
    this.threads = 0;
    if (notify) this.onChange(this.status());
  }

  status() {
    if (!this.kind) return { active: false, kind: null, progress: 0, leftSec: 0, rate: 0, unit: '', threads: 0 };
    const now = Date.now();
    const elapsed = Math.max(0, now - this.startedAt);
    const leftSec = Math.max(0, Math.ceil((this.endsAt - now) / 1000));
    const progress = Math.min(1, elapsed / DURATION_MS);
    const unit = this.kind === 'ram' ? 'GB/s' : this.kind === 'disk' ? 'MB/s' : this.kind === 'gpu' ? 'Gops/s' : 'Mops/s';
    return { active: true, kind: this.kind, progress, leftSec, rate: +this.rate.toFixed(1), unit, threads: this.threads, ...(this.kind === 'disk' ? { write: Math.round(this.disk.write), read: Math.round(this.disk.read), cached: !this.diskHelper } : {}) };
  }
}

module.exports = { StressRunner };
