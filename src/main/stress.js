'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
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

const DISK_WORKER = `
const fs = require('node:fs');
const { parentPort, workerData } = require('node:worker_threads');
const file = workerData.file;
const CHUNK = 4 * 1024 * 1024; // 4 MB block
const TOTAL = 64 * 1024 * 1024; // 64 MB scratch ring
const wbuf = Buffer.allocUnsafe(CHUNK);
for (let i = 0; i < CHUNK; i += 17) wbuf[i] = (i * 131) & 255;
const rbuf = Buffer.allocUnsafe(CHUNK);
let fd = null, pos = 0, reading = false;
try { fd = fs.openSync(file, 'w+'); } catch (e) { parentPort.postMessage({ err: e.message }); process.exit(0); }

function slice() {
  try {
    let bytes = 0;
    if (!reading) {
      fs.writeSync(fd, wbuf, 0, CHUNK, pos);
      fs.fsyncSync(fd);
      bytes += CHUNK;
      pos += CHUNK;
      if (pos >= TOTAL) { pos = 0; reading = true; }
    } else {
      fs.readSync(fd, rbuf, 0, CHUNK, pos);
      bytes += CHUNK;
      pos += CHUNK;
      if (pos >= TOTAL) { pos = 0; reading = false; }
    }
    parentPort.postMessage({ bytes });
  } catch (e) {
    parentPort.postMessage({ err: e.message });
  }
  setTimeout(slice, 12);
}
slice();
`;

class StressRunner {
  constructor(onChange = () => {}) {
    this.onChange = onChange;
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
      spawnEval(DISK_WORKER, { file: this.scratchFile }, 'bytes');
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

  accumulate(delta) {
    this.counter += delta;
    const now = Date.now(), dt = (now - this.lastRateAt) / 1000;
    if (dt >= 0.35) {
      let instant = 0;
      if (this.kind === 'cpu' || this.kind === 'combo') instant = (this.counter / 1e6) / dt; // Mops/s
      else if (this.kind === 'ram') instant = (this.counter / (1024 ** 3)) / dt; // GB/s
      else if (this.kind === 'disk') instant = (this.counter / (1024 ** 2)) / dt; // MB/s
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
    return { active: true, kind: this.kind, progress, leftSec, rate: +this.rate.toFixed(1), unit, threads: this.threads };
  }
}

module.exports = { StressRunner };
