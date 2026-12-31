'use strict';
const assert = require('node:assert/strict');
const { execFileSync, spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { MAC_APPS, MAC_GROUP, MAC_ID, MAC_PARTS, APPS } = require('../src/main/catalog');
const { Energy, advise } = require('../src/main/energy');
const { Geo } = require('../src/main/geo');
const { Model } = require('../src/main/model');
const { Narrator } = require('../src/main/narrator');
const { StressRunner } = require('../src/main/stress');

const geo = new Geo(path.join(__dirname, '..', 'build', 'geo'));
const tick = o => ({
  type: 'tick', dt: 0.5, cpu: { total: 10, mhz: 0, cores: [10] }, mem: { total: 16e9, used: 8e9 }, disk: { read: 100, write: 0, active: 0, drives: [] },
  net: { down: 0, up: 0, pktIn: 0, pktOut: 0, name: null, kind: null, cards: [] }, gpu: null, uptime: 1, fg: -1, idle: 9999, conns: [], udp: [], ...o,
});
const CHROME = '/Applications/Google Chrome.app', SAFARI = '/System/Volumes/Preboot/Cryptexes/App/System/Applications/Safari.app', WEBKIT = '/System/Library/Frameworks/WebKit.framework/com.apple.WebKit.WebContent';
const ITEMS = [
  { pid: 0, ppid: 0, name: 'kernel_task', path: null, system: true },
  { pid: 10, ppid: 1, name: 'Google Chrome', path: `${CHROME}/Contents/MacOS/Google Chrome`, app: 'com.google.Chrome', appPath: CHROME, desc: 'Google Chrome', system: false },
  { pid: 11, ppid: 10, name: 'Google Chrome Helper', path: `${CHROME}/Contents/Frameworks/Google Chrome Helper.app/Contents/MacOS/Google Chrome Helper`, app: 'com.google.Chrome', appPath: CHROME, desc: 'Google Chrome', system: false },
  { pid: 20, ppid: 1, name: 'Safari', path: `${SAFARI}/Contents/MacOS/Safari`, app: 'com.apple.Safari', appPath: SAFARI, desc: 'Safari', system: false },
  { pid: 21, ppid: 1, name: 'com.apple.WebKit.WebContent', path: WEBKIT, app: 'com.apple.Safari', appPath: SAFARI, desc: 'Safari', system: true },
  { pid: 22, ppid: 1, name: 'com.apple.WebKit.WebContent', path: WEBKIT, app: 'com.apple.mail', appPath: '/System/Applications/Mail.app', desc: 'Mail', system: true },
  { pid: 30, ppid: 1, name: 'WindowServer', path: '/System/Library/WindowServer', system: true },
  { pid: 40, ppid: 5, name: 'node', path: '/opt/homebrew/bin/node', app: 'com.apple.Terminal', appPath: '/System/Applications/Utilities/Terminal.app', desc: 'Terminal', system: false },
  { pid: 50, ppid: 1, name: 'My Tool', path: '/Applications/My.app/Contents/MacOS/My Tool', app: 'org.me.Tool', appPath: '/Applications/My.app', desc: '\u200eMy Tool', system: false },
  { pid: 900, ppid: 1, name: 'Electron', path: '/x/Electron.app/Contents/MacOS/Electron', app: 'com.github.Electron', appPath: '/x/Electron.app', desc: 'Electron', system: false },
  { pid: 901, ppid: 900, name: 'pulse-collector', path: '/x/build/pulse-collector', system: false }, { pid: 902, ppid: 901, name: 'nettop', path: '/usr/bin/nettop', system: true },
  { pid: 903, ppid: 1, name: 'MTLCompilerService', path: '/System/Library/MTLCompilerService', for: 900, app: 'com.github.Electron', appPath: '/x/Electron.app', desc: 'Electron', system: true },
];
const model = () => { const m = new Model({ geo, selfPid: 900, mac: true }); m.ingest({ type: 'procinfo', items: ITEMS.map(p => ({ app: null, appPath: null, desc: null, ...p })) }); return m; };
const procs = ITEMS.map(p => [p.pid, 1, 100, p.pid === 900 ? 100 : 0, 0, 0, 0, 0.1]);

test('Mac: one program is one figure, also when its helpers belong to the system', () => {
  const s = model().snapshot(tick({ procs })), count = Object.fromEntries([...s.groups].map(([id, g]) => [id, g.pids.length]));
  assert.deepEqual(count, { windows: 2, chrome: 2, 'com.apple.safari': 2, 'com.apple.mail': 1, node: 1, 'org.me.tool': 1, self: 4 });
  const app = id => s.apps.find(a => a.id === id);
  assert.equal(app('windows').title, 'macOS');
  assert.equal(app('org.me.tool').title, 'My Tool'); // without the invisible mark some programs carry in their name
  assert.equal(app('chrome').path, CHROME);
  assert.deepEqual(app('windows').parts.map(p => p[0]), ['kernel_task', 'WindowServer']);
  assert.equal(app('self').read, 100); // the disk test of the app itself is real disk use
});

test('Mac: every description exists in both languages and does not speak of Windows', () => {
  for (const id of Object.values(MAC_ID)) assert.ok(APPS[id], id);
  for (const [id, a] of [...Object.entries(MAC_APPS), ['group', MAC_GROUP]]) {
    assert.match(a.what.ka, /[ა-ჰ]/, id);
    assert.doesNotMatch(a.what.en + a.title.en, /[ა-ჰ]/, id);
    assert.doesNotMatch(JSON.stringify(a), /Windows/, id);
  }
  for (const [name, [ka, en]] of Object.entries(MAC_PARTS)) { assert.ok(ka && en, name); assert.doesNotMatch(en, /[ა-ჰ]|Windows/, name); }
});

test('Mac: no text speaks of Windows, and on Windows nothing has changed', async () => {
  const { strings } = require('../src/main/strings');
  assert.doesNotMatch(JSON.stringify(strings(true)), /Windows/);
  assert.match(strings(true).ka.boot, /^macOS-თან/);
  assert.equal(strings(false).en.boot, 'Start with Windows');
  globalThis.document = { documentElement: {} };
  const win = await import('../src/renderer/i18n.js?win'), mac = await import('../src/renderer/i18n.js?mac');
  const all = v => (typeof v === 'object' ? Object.values(v).map(all).join('|') : String(v)), shape = v => (typeof v === 'object' ? Object.entries(v).map(([k, x]) => k + shape(x)).join() : typeof v);
  mac.setPlatform('darwin'); win.setPlatform('win32');
  for (const l of ['ka', 'en']) {
    mac.setLang(l); win.setLang(l);
    assert.doesNotMatch(all(mac.T), /Windows|F11/);
    assert.equal(mac.T.kinds.system, 'macOS');
    assert.equal(win.T.kinds.system, 'Windows');
    assert.match(win.T.bar.fullscreen, /F11/);
    const move = T => T.help[2].find(x => x[0] === 'move')[2];
    assert.match(move(mac.T), /Shift/); assert.doesNotMatch(move(win.T), /Shift/);
    const same = ({ parts, bits, kv, ...rest }) => rest; // a MacBook has other parts
    assert.equal(shape(same(mac.T)), shape(same(win.T)));
    assert.deepEqual(Object.keys(mac.T.parts), Object.keys(win.T.parts));
    const texts = JSON.stringify([mac.T.bits, Object.values(mac.T.parts).map(([name, what]) => [name, what(8)])]);
    assert.doesNotMatch(texts, /BIOS|VRAM|PCIe|ჩიპსეტ|chipset|ვიდეობარათ|graphics card/i);
    assert.ok(win.T.bits.fan && win.T.bits.bios && !win.T.bits.npu && !mac.T.bits.fan);
  }
});

test('Mac: the window reaches full screen, hides and comes back, also when asked in the middle of the animation', async () => {
  const { EventEmitter } = require('node:events');
  const { MacWindow } = require('../src/main/macWindow');
  const box = { x: 0, y: 0, width: 1710, height: 1107 }, log = [];
  const win = Object.assign(new EventEmitter(), {
    full: false, next: null, isDestroyed: () => false, isFullScreen: () => win.full, isVisible: () => win.awake, isFocused: () => win.awake, awake: true, getBounds: () => box, setBounds: () => log.push('bounds'), show: () => log.push('show'), focus() {}, hide: () => log.push('hide'), minimize: () => log.push('min'),
    setFullScreen: v => { assert.equal(win.next, null, 'one change at a time'); win.next = v; },
  });
  const land = () => { win.full = win.next; win.next = null; win.emit(win.full ? 'enter-full-screen' : 'leave-full-screen'); };
  const m = new MacWindow(win, () => ({ bounds: box, workArea: box }));
  m.go('full'); m.go('hidden');          // Cmd+W while it is still growing
  land(); assert.equal(win.next, false); // first out of full screen,
  assert.ok(!log.includes('hide'));
  land(); assert.equal(log.at(-1), 'hide'); // then away: no black screen stays behind
  assert.equal(m.away, true);
  m.back(); land(); assert.equal(win.full, true);
  win.full = false; win.emit('leave-full-screen'); // macOS did it itself
  assert.equal(m.goal, 'window');
  m.go('hidden'); m.back(); assert.equal(win.next, null); // it comes back the way it was

  // From the Dock: macOS is still waking the app, refuses without a word, and the window stayed between the menu bar and the Dock.
  const nap = ms => new Promise(r => setTimeout(r, ms)), q = new MacWindow(win, () => ({ bounds: box, workArea: box }), () => {}, { wait: 30, settle: 15 });
  win.removeAllListeners(); for (const e of ['enter-full-screen', 'leave-full-screen']) win.on(e, () => q.settled(e === 'enter-full-screen'));
  win.full = false; win.awake = false;
  q.go('full'); assert.equal(win.next, null, 'not before the app is awake');
  await nap(25); assert.equal(win.next, true);
  win.next = null; win.awake = true;      // refused
  await nap(40); assert.equal(win.next, true, 'asked again');
  land(); assert.equal(win.full, true); assert.equal(q.busy, false);
  win.full = false; q.tries = 0; q.go('full');
  for (let i = 0; i < 6; i++) { win.next = null; await nap(35); }
  assert.equal(q.goal, 'window', 'it does not ask for ever, and the button then means full screen again');
});

test('stress: the disk is written and read at two separate speeds, and no file is left behind', async () => {
  const run = async helper => {
    const r = new StressRunner(() => {}, helper);
    r.start('disk');
    let s;
    for (let i = 0; i < 80 && !(s?.write > 0 && s.read > 0); i++) { await new Promise(f => setTimeout(f, 100)); s = r.status(); }
    r.stop(false);
    assert.ok(s.write > 0 && s.read > 0, JSON.stringify(s));
    assert.equal(s.cached, !helper);
    assert.equal(fs.existsSync(r.scratchFile), false);
    return s;
  };
  console.log('worker', await run(null));
  if (process.platform === 'darwin') console.log('collector', await run(path.join(__dirname, '..', 'build', 'pulse-collector')));
});

test('collector on this Mac speaks the language of the app', { skip: process.platform !== 'darwin' || !!process.env.CI }, async t => {
  const started = [], end = c => { started.push(c); return c; };
  t.after(() => started.forEach(c => c.kill('SIGKILL'))); // also when a check in the middle fails
  const child = end(spawn(path.join(__dirname, '..', 'build', 'pulse-collector'), [], { stdio: ['pipe', 'pipe', 'ignore'] })), m = new Model({ geo, selfPid: 1e9, mac: true });
  let text = '', last;
  child.stdout.setEncoding('utf8').on('data', d => { text += d; });
  await new Promise(f => setTimeout(f, 5000));
  child.stdin.end();
  await new Promise(f => child.on('exit', f));
  for (const line of text.trim().split('\n')) { const x = JSON.parse(line); m.ingest(x); if (x.type === 'tick') { last = x; m.snapshot(x); } }
  const s = m.snapshot(last);
  assert.equal(s.exact, true);
  assert.ok(text.split('"type":"exact"').length > 3, 'traffic comes every second, also with few connections');
  assert.equal(s.cpu.cores.length, os.cpus().length);
  assert.ok(s.groups.get('windows').pids.length > 50);
  assert.ok(last.procs.some(p => p[7] > 0) && last.power.cpu > 0, 'watts');
  assert.equal(typeof s.power.dram, 'number');
  assert.ok(s.energy.system > 0.5 && Math.abs(s.energy.system - s.energy.rest - s.energy.apps.reduce((v, a) => v + a.watts, 0)) < 1e-6, 'energy adds up');
  const finder = +execFileSync('pgrep', ['-x', 'Finder'], { encoding: 'utf8' }).split('\n')[0];
  assert.ok(last.open.includes(finder), 'it tells which programs are open');
  if (last.battery) assert.ok(typeof s.ports.magsafe === 'boolean' && s.ports.usbc.length >= 2, 'sockets');
  const sum = last.procs.reduce((v, p) => v + p[1], 0);
  assert.ok(Math.abs(sum - last.cpu.total) < 8, `${sum} ${last.cpu.total}`);
  assert.equal(execFileSync('ps', ['-axo', 'ppid=,comm='], { encoding: 'utf8' }).split('\n').some(l => l.trim().startsWith(`${child.pid} `)), false); // nettop is gone too

  // Ended by force it leaves nothing behind either: a forgotten nettop takes more than a whole core.
  const mine = p => execFileSync('ps', ['-axo', 'pid=,ppid=,comm='], { encoding: 'utf8' }).split('\n').map(l => l.trim().split(/\s+/)).filter(([a, b, c]) => (b === String(p) || a === String(p)) && c?.endsWith('nettop')).map(x => +x[0]);
  const rough = end(spawn(path.join(__dirname, '..', 'build', 'pulse-collector'), [], { stdio: ['pipe', 'ignore', 'ignore'] }));
  await new Promise(f => setTimeout(f, 1500));
  const [net] = mine(rough.pid);
  assert.ok(net, 'nettop runs');
  rough.kill('SIGKILL');
  await new Promise(f => setTimeout(f, 1000));
  assert.deepEqual(mine(net), []);
});

test('a tired graphics card: the picture stays light and does not jump back and forth', async () => {
  const { Relief } = await import('../src/renderer/relief.js');
  // A card that is full with the whole picture and free with the light one, two measurements a second, one hour.
  const run = (full, light, hours = 1) => { const r = new Relief(); let on = false, turns = 0, heavy = 0; for (let i = 0; i < hours * 7200; i++) { const was = on; on = r.tick(on ? light : full(i), i * 500); turns += on !== was; heavy += !on; } return { on, turns, heavy }; };
  const weak = run(() => 100, 74);
  assert.ok(weak.turns <= 15, `${weak.turns} changes in an hour, it was 720`);
  assert.ok(weak.heavy < 60, 'only short tries of the full picture');
  assert.equal(run(() => 80, 60).turns, 0);                     // strong enough: nothing happens
  assert.equal(run(i => (i % 4 ? 80 : 100), 60).turns, 0);      // single peaks do not count
  const game = run(i => (i < 1200 ? 100 : 60), 60);             // something else was heavy for ten minutes
  assert.equal(game.on, false, 'the full picture comes back');
  const r = new Relief();
  for (let i = 0; i < 40; i++) assert.equal(r.tick(100, i * 500, true), false); // our own stress test is no reason
});

test('trackpad and mouse: two fingers turn, with Shift they slide, a pinch and the wheel zoom', async () => {
  const { Gestures } = await import('../src/renderer/gestures.js');
  const e = (deltaX, deltaY, more = {}) => ({ deltaX, deltaY, deltaMode: 0, ctrlKey: false, shiftKey: false, ...more });
  const play = (list, step = 16) => { const g = new Gestures(); return list.map((x, i) => g.of(x, 1000 + i * step)); };
  const all = (list, want, step) => assert.deepEqual([...new Set(play(list, step))], [want]);
  all([e(0, 1), e(0, 3), e(-2, 14), e(0, 40), e(0, 80), e(0, 7), e(0, 1)], 'turn');  // 40 in the middle of a swipe is still a swipe
  all([e(-3, 0), e(-40, 0), e(-9, 0)], 'turn');
  all([e(0, 2, { shiftKey: true }), e(5, 9, { shiftKey: true })], 'slide');
  all([e(0, -1.25, { ctrlKey: true }), e(0, 3, { ctrlKey: true })], 'zoom');
  all([e(0, 4.000244140625), e(0, 12.4), e(0, 40), e(0, 120)], 'zoom');               // a wheel that speeds up
  all([e(0, 40), e(0, -40), e(0, 80)], 'zoom', 400);                                  // slow single notches
  all([e(4.000244140625, 0, { shiftKey: true })], 'zoom');
  const g = new Gestures();                                                           // from the mouse to the trackpad and back
  assert.equal(g.of(e(0, 4.000244140625), 0), 'zoom'); assert.equal(g.of(e(0, 2), 900), 'turn'); assert.equal(g.of(e(0, 4.000244140625), 1800), 'zoom');
});

test('MacBook: one chip with its memory beside it, every line has its place and every part an explanation', async () => {
  globalThis.document ??= { documentElement: {} };
  const pcb = await import('../src/renderer/scene/pcb.js'), laptop = await import('../src/renderer/scene/laptop.js'), m3 = await import('../src/renderer/scene/m3.js'), i18n = await import('../src/renderer/i18n.js?board');
  const THREE = await import('three'), windows = JSON.stringify([pcb.SPOTS, laptop.BITS]);
  assert.match(windows, /bios.*fan|fan.*bios/); // nothing changes until the MacBook is asked for
  m3.useMac(new THREE.Vector3());
  i18n.setPlatform('darwin');
  const { BUSES, D, SPOTS, W, Pcb } = pcb, { BITS, LINES, PARTS } = laptop;
  for (const gone of ['fan', 'fins', 'bios', 'chipset', 'coin', 'lan', 'magnet']) assert.ok(!(gone in SPOTS) && !(gone in BITS), gone);
  assert.equal(pcb.VRAM.length, 0);

  const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])), cross = (a, b, c, d) => side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
  const parts = BUSES.flatMap(b => b.lines.flatMap(p => p.slice(1).map((q, i) => [b.id, p[i], q, b.up])));
  for (const [id, a, b] of parts) for (const [x, z] of [a, b]) assert.ok(Math.abs(x) < W / 2 && Math.abs(z) < D / 2, `${id} leaves the board: ${x}, ${z}`);
  parts.forEach(([id, a, b, up], i) => parts.slice(0, i).forEach(([other, c, d, up2]) => { if (id !== other && up === up2) assert.ok(!cross(a, b, c, d), `${id} crosses ${other} at ${a} ${b}`); }));
  for (const l of ['ka', 'en']) {
    i18n.setLang(l);
    for (const id of [...Object.keys(BITS), ...new Set(BUSES.map(b => `line-${b.id}`))]) assert.ok(i18n.T.bits[id]?.[1].length > 20, `${l} ${id}`);
    for (const id in i18n.T.bits) assert.ok(id in BITS || id.slice(5) in LINES, `${id} is explained but not there`);
  }
  for (const id in BITS) assert.ok(SPOTS[id], id);
  for (const of of [...Object.values(LINES), ...Object.values(BITS).map(b => b[1])]) assert.ok(!of || PARTS[of], of);

  // the processor and the graphics both reach both chips of the one memory, and nothing else calls itself memory
  const [rx, rz, rw] = SPOTS.ram;
  for (const id of ['mem-cpu', 'mem-gpu']) {
    const ends = BUSES.find(b => b.id === id).lines.map(l => l.at(-1));
    assert.ok(ends.every(([x]) => Math.abs(x - (rx - 0.33)) < 1e-9 && x > rx - rw));
    assert.equal(ends.filter(e => e[1] < rz).length, 3); assert.equal(ends.filter(e => e[1] > rz).length, 3);
  }
  const inside = (a, b) => Math.abs(a[0] - b[0]) + a[2] / 2 <= b[2] / 2 && Math.abs(a[1] - b[1]) + a[3] / 2 <= b[3] / 2 + 1e-9;
  for (const id of ['fast', 'calm', 'gpu', 'npu', 'ram']) assert.ok(inside(SPOTS[id], SPOTS.m3), `${id} is on the package`);
  assert.equal(Pcb.near(0.9, -0.44, 0.012, true), 'mem-gpu'); assert.equal(Pcb.near(0.9, -0.44, 0.012), null);

  // macOS counts the efficiency cores first
  const c = m3.cores(8);
  assert.deepEqual(c.map(x => x.fast), [false, false, false, false, true, true, true, true]);
  assert.ok(c.every(x => inside([x.x, x.z, x.w, x.d], x.fast ? SPOTS.fast : SPOTS.calm)));
  assert.equal(new Set(c.map(x => `${x.x.toFixed(3)},${x.z.toFixed(3)}`)).size, 8);

  // light follows the watts of the memory, divided between its two users
  const share = m3.memoryShare({ dram: 0.6, cpu: 1, gpu: 3 }, 0.9, 0.9);
  assert.ok(share[1] > share[0] && share[0] > 0);
  assert.deepEqual(m3.memoryShare({ dram: 0, cpu: 1, gpu: 1 }, 0.9, 0.9), [0, 0]);
  assert.deepEqual(m3.memoryShare(null, 0.2, 0.3), [0.2, 0.3]);
});

test('memory: a Mac listens only to its pressure, Windows keeps its percentages', () => {
  const s = (os, share, pressure) => ({ host: { os }, cpu: { total: 5 }, mem: { total: 100, used: share, pressure }, gpu: null, disk: { drives: [] }, groups: new Map() });
  const say = (...a) => { const n = new Narrator(), x = s(...a); return [n.notes(x).map(e => e.title.en).join(), n.health(x).title.en]; };
  const calm = 'The computer is calm';
  assert.deepEqual(say('mac', 99, 'normal'), ['', calm]);
  assert.deepEqual(say('mac', 99, null), ['', calm]); // unknown is not a reason to worry anybody
  assert.deepEqual(say('mac', 60, 'warn'), ['Memory is under pressure:', calm]);
  assert.deepEqual(say('mac', 60, 'critical'), ['There is not enough memory,', 'There is not enough memory']);
  for (const os of [undefined, 'windows']) {
    assert.deepEqual(say(os, 89), ['', calm]);
    assert.deepEqual(say(os, 91), ['Memory is filling up', calm]);
    assert.deepEqual(say(os, 93), ['Memory is filling up', 'Memory is almost full']);
  }
});

const spend = (e, n, { watts = [1, 0.5, 0.1], gpu = [10, 0, 60], power = {}, battery = { pct: 50, ac: false, left: 25 }, ports, dt = 0.5 } = {}) => {
  let r;
  const apps = ['chrome', 'windows', 'self'].map((id, i) => ({ id, title: id, kindId: id === 'windows' ? 'system' : 'app', watts: watts[i], gpu: gpu[i] }));
  for (let i = 0; i < n; i++) r = e.add({ dt, power: { system: 6, cpu: 1.7, gpu: 1, dram: 0.5, ...power }, battery, ports }, apps);
  return r;
};
const total = r => r.rest + r.apps.reduce((v, a) => v + a.watts, 0);

test('energy: programs and the rest are together exactly the whole computer, never more', () => {
  const r = spend(new Energy(), 40);
  assert.ok(Math.abs(r.system - 6) < 1e-6 && Math.abs(total(r) - 6) < 1e-6);
  assert.ok(Math.abs(r.rest - (6 - 1.7 + 0.1 - 1 - 0.5)) < 0.1, `${r.rest}`);
  assert.ok(r.apps.find(a => a.id === 'self').watts > 0.9, 'this app shows its own share too');
  for (const o of [{ power: { system: 1 } }, { watts: [9, 9, 9] }, { power: { gpu: 0, cpu: 0, dram: 5 } }, { gpu: [100, 100, 100] }, { gpu: [0, 0, 0] }]) { // sensors that do not agree
    const x = spend(new Energy(), 7, o);
    assert.ok(Math.abs(total(x) - x.system) < 1e-6 && x.rest >= 0 && x.apps.every(a => a.watts >= 0), JSON.stringify(o));
  }
  const e = new Energy(); // and while everything jumps
  for (let i = 0; i < 60; i++) { const x = spend(e, 1, { power: { system: 3 + (i % 7) * 4, cpu: i % 3 }, watts: [i % 5, i % 2, 0.2] }); assert.ok(x.rest >= -1e-9 && Math.abs(total(x) - x.system) < 1e-6); }
});

test('energy: without watts there is no number', () => {
  const e = new Energy();
  spend(e, 10);
  for (const power of [null, { system: null, cpu: 1 }, { system: 5, cpu: null }, { system: 0, cpu: 0 }]) assert.equal(e.add({ dt: 0.5, power }, []), null);
  assert.equal(spend(new Energy(), 100, { battery: { pct: 50, ac: false, left: null } }).left, null);
});

test('energy: advice only on battery, after five minutes, for more than ten minutes, in steps of five', () => {
  const five = { watts: [2, 0.5, 0.1], power: { cpu: 2.6 } }, e = new Energy();
  assert.equal(spend(e, 590, five).tip, null, 'not yet five minutes');
  const r = spend(e, 20, five);
  assert.equal(r.tip.id, 'chrome');
  assert.equal(r.tip.minutes % 5, 0);
  assert.ok(Math.abs(r.left - 250) < 1, '25 Wh at 6 W');
  assert.equal(spend(e, 1, { ...five, battery: { pct: 50, ac: true, left: 25 }, ports: { magsafe: true, usbc: [] } }).tip, null);
  assert.equal(spend(e, 20, five).tip, null, 'after the charger the five minutes begin again');

  const app = (mean, more) => ({ id: 'a', title: 'A', mean, closes: true, ...more });
  assert.deepEqual(advise(20, 5, [app(0.714)]), { id: 'a', title: 'A', minutes: 40 }); // 40 minutes more than four hours
  assert.equal(advise(20, 5, [app(0.199)]), null); // just under ten
  assert.equal(advise(20, 5, [app(0.24)]).minutes % 5, 0);
  assert.equal(advise(20, 5, [app(3, { closes: false })]), null); // macOS itself cannot be closed
});

test('energy: it comes from the battery, and on the charger from the socket that is in use', () => {
  const from = (battery, ports) => spend(new Energy(), 1, { battery, ports }).source, ac = { pct: 50, ac: true };
  assert.equal(from({ pct: 50, ac: false }, { magsafe: false, usbc: [true, false] }), 'battery');
  assert.equal(from(ac, { magsafe: true, usbc: [true, false] }), 'magsafe');
  assert.equal(from(ac, { magsafe: false, usbc: [false, true] }), 'usb2');
  assert.equal(from(ac, null), 'magsafe');
  assert.equal(spend(new Energy(), 100, { battery: ac }).left, null);
});

test('energy: own colour, thicker with more watts, and words in both languages', async () => {
  globalThis.document ??= { documentElement: {} };
  const { HEX, apart } = await import('../src/renderer/palette.js'), { thick } = await import('../src/renderer/scene/stage.js'), i18n = await import('../src/renderer/i18n.js?energy');
  for (const [k, hex] of Object.entries(HEX)) if (k !== 'energy') assert.ok(apart(hex, HEX.energy) > 0.1, k);
  assert.ok(thick(0) < thick(0.1) && thick(0.1) < thick(1) && thick(1) < thick(6));
  i18n.setPlatform('darwin'); i18n.setLang('ka');
  assert.equal(i18n.T.energy.tip('Chrome', 40), 'Chrome-ის დახურვა ≈40 წუთს მოგიმატებს.');
  assert.equal(i18n.T.energy.tip('წიგნები', 15), 'წიგნების დახურვა ≈15 წუთს მოგიმატებს.');
  i18n.setLang('en');
  assert.equal(i18n.T.energy.tip('Chrome', 40), 'Closing Chrome would give you ≈40 more minutes.');
});

test('Mac: a figure is there only while its program is open; what stays behind counts as macOS', () => {
  const m = model(), n = new Narrator(), all = [10, 20, 50], run = (open, busy = {}) => {
    const s = m.snapshot(tick({ open, procs: ITEMS.map(p => [p.pid, busy[p.pid] ?? 0, 100, 0, 0, 0, 0, 0]) }));
    return { s, ids: s.apps.map(a => a.id), news: n.story(s, () => ''), app: id => s.apps.find(a => a.id === id) };
  };
  let r = run(all);
  assert.deepEqual(r.ids.sort(), ['chrome', 'com.apple.safari', 'org.me.tool', 'self', 'windows']); // Mail left only a helper, node does nothing
  assert.equal(r.app('windows').count, 4); // the core, WindowServer, the helper of Mail and node
  const before = r.s.apps.reduce((v, a) => v + a.ram, 0);
  // My Tool is quit. Its process goes on and is even busy for a moment.
  r = run([10, 20], { 50: 9 });
  assert.ok(!r.ids.includes('org.me.tool')); // at the first look after the Dock let it go
  assert.equal(r.app('windows').count, 5);
  assert.equal(r.s.apps.reduce((v, a) => v + a.ram, 0), before); // nothing is lost from the sum
  assert.match([...r.news, ...run([10, 20]).news].map(x => x.text.ka).join(), /ახლა macOS-ში ითვლება/);
  for (let i = 0; i < 5; i++) assert.ok(!run([10, 20], { 50: 9 }).ids.includes('org.me.tool')); // the end of the closing
  for (let i = 0; i < 40; i++) assert.ok(!run([10, 20]).ids.includes('org.me.tool'));
});

test('Mac: a closed program that really works in the background stays and says so', () => {
  const m = model(), run = (open, cpu, times) => { let s; for (let i = 0; i < times; i++) s = m.snapshot(tick({ open, procs: ITEMS.map(p => [p.pid, p.pid === 22 ? cpu : 0, 100, 0, 0, 0, 0, 0]) })); return s.apps.find(a => a.id === 'com.apple.mail'); };
  assert.equal(run([10], 5, 4), undefined); // two seconds are not work yet
  assert.equal(run([10], 5, 6).back, true);
  assert.equal(run([10], 0, 20).back, true); // a pause of ten seconds does not make it jump
  assert.equal(run([10], 0, 12), undefined);
  assert.equal(run([22], 0, 1).back, false); // opened: an ordinary figure
  const old = model().snapshot(tick({ procs })); // a collector that does not tell what is open
  assert.ok(old.apps.some(a => a.id === 'com.apple.mail') && old.apps.every(a => !a.back));
});

test('Mac: a second copy of this app is this app, not a figure called Electron', () => {
  const m = model();
  m.ingest({ type: 'procinfo', items: [{ pid: 910, ppid: 1, name: 'Electron', path: '/x/Electron.app/Contents/MacOS/Electron', app: 'com.github.Electron', appPath: '/x/Electron.app', desc: 'Electron', system: false },
    { pid: 920, ppid: 1, name: 'Electron', path: '/other/Electron.app/Contents/MacOS/Electron', app: 'com.github.Electron', appPath: '/other/Electron.app', desc: 'Electron', system: false }] });
  const s = m.snapshot(tick({ open: [900, 910, 920], procs: [...procs, [910, 1, 100, 0, 0, 0, 0, 0], [920, 1, 100, 0, 0, 0, 0, 0]] }));
  assert.equal(s.groups.get('self').pids.length, 5);
  assert.deepEqual(s.groups.get('com.github.electron').pids, [920]); // somebody else's program made with the same tool stays itself
});

test('Mac: a call is told by the microphone and live data together, also when the other end has no address', () => {
  const m = model(), n = new Narrator(), CHAT = { pid: 60, ppid: 1, name: 'WhatsApp', path: '/Applications/WhatsApp.app/Contents/MacOS/WhatsApp', app: 'net.whatsapp.WhatsApp', appPath: '/Applications/WhatsApp.app', desc: 'WhatsApp', system: false };
  m.ingest({ type: 'procinfo', items: [CHAT] });
  const news = [];
  const run = (mic, udp, times = 1, port = 64388) => {
    let s;
    for (let i = 0; i < times; i++) {
      m.ingest({ type: 'exact', dt: 1, net: udp ? [[60, 'UDP', '*', port, udp / 2, udp / 2, 9, 9]] : [], disk: null });
      s = m.snapshot(tick({ open: [60], mic, procs: [...procs, [60, 5, 100, 0, 0, 0, 0, 0]] }));
      news.push(...n.story(s, () => ''));
    }
    return s.apps.find(a => a.id === 'whatsapp');
  };
  assert.equal(run([60], 0).call, false); // a voice message: only the microphone
  assert.equal(run([], 9000).call, false); // live data without a voice
  assert.equal(run([30], 9000).call, false); // the system listens, not this program
  assert.equal(run([60], 9000, 1, 5353).call, false); // devices looking for each other
  const a = run([60], 9000, 6);
  assert.equal(a.call, true);
  assert.equal(a.down + a.up, 9000);
  assert.deepEqual(a.hosts, []); // no server is invented
  assert.ok(news.some(x => x.app === 'whatsapp' && /ცოცხალი ზარი/.test(x.text.ka) && /live call/.test(x.text.en)));
  assert.equal(run([], 2000, 20).call, true); // muted
  assert.equal(run([], 0, 4).call, true); // a short gap
  assert.equal(run([60], 0, 4).call, false); // hung up, although something still records
});

test('words: a call, work in the background and waiting are told in both languages', async () => {
  const text = fs.readFileSync(path.join(__dirname, '..', 'src', 'renderer', 'i18n.js'), 'utf8');
  for (const w of ["call: 'ცოცხალი ზარი'", "call: 'Live call'", "back: 'ფონურად მუშაობს'", "back: 'Works in the background'", 'ჩართულია, მაგრამ ახლა არაფერს აკეთებს', 'it is on, but it is doing nothing right now']) assert.ok(text.includes(w), w);
});
