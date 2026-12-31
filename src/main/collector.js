'use strict';
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { EventEmitter } = require('node:events');
const net = require('node:net');

function lines(stream, onMessage) {
  let buf = '';
  stream.setEncoding('utf8');
  stream.on('data', d => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i);
      buf = buf.slice(i + 1);
      if (line) onMessage(JSON.parse(line));
    }
  });
}

// Owns the native helper(s): the normal one as a child process, the elevated one over a private pipe.
class Collector extends EventEmitter {
  constructor(exe) {
    super();
    this.exe = exe;
    this.stopping = false;
    this.exactState = 'off'; // off | starting | on
  }

  start() {
    this.child = spawn(this.exe, [], { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true });
    lines(this.child.stdout, m => this.emit('message', m));
    this.child.stdin.on('error', () => {}); // the exit handler below deals with a dead child
    this.child.on('error', e => this.emit('fatal', e.message));
    this.child.on('exit', () => { if (!this.stopping) setTimeout(() => this.start(), 2000); });
  }

  requestIcon(path) { this.child.stdin.write(`icon\t${path}\n`); }
  requestTrace(ip) { this.child.stdin.write(`trace\t${ip}\n`); }

  startExact() {
    if (process.platform !== 'win32' || this.exactState !== 'off') return; // macOS gives exact figures without a password
    this.setExact('starting');
    const name = `pc-pulse-${randomUUID()}`;
    const server = this.server = net.createServer(sock => {
      server.close(); // one client only
      this.sock = sock;
      sock.on('error', () => {});
      sock.on('close', () => this.setExact('off'));
      lines(sock, m => {
        if (m.type === 'exact-ready') this.setExact('on');
        else if (m.type === 'exact-failed') this.emit('exact-error', `failed:${m.code}`);
        else this.emit('message', m);
      });
    });
    server.listen(`\\\\.\\pipe\\${name}`, () => {
      const q = s => `'${s.replaceAll("'", "''")}'`;
      const ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
        `Start-Process -FilePath ${q(this.exe)} -ArgumentList '--exact',${q(name)} -Verb RunAs -WindowStyle Hidden -ErrorAction Stop`], { windowsHide: true, stdio: 'ignore' });
      ps.on('exit', code => {
        if (code === 0) return;
        server.close();
        this.setExact('off');
        this.emit('exact-error', 'denied');
      });
    });
  }

  stopExact() { this.sock?.destroy(); }
  setExact(s) { if (s !== this.exactState) { this.exactState = s; this.emit('exact-state', s); } }

  stop() {
    this.stopping = true;
    this.stopExact();
    this.child?.stdin.end();
  }
}

module.exports = { Collector };
