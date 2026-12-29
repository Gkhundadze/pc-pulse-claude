'use strict';
const assert = require('node:assert/strict');
const { execFileSync, spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { MAC_APPS, MAC_GROUP, MAC_ID, MAC_PARTS, APPS } = require('../src/main/catalog');
const { Geo } = require('../src/main/geo');
const { Model } = require('../src/main/model');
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
    assert.equal(shape(mac.T), shape(win.T));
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

test('collector on this Mac speaks the language of the app', { skip: process.platform !== 'darwin' }, async () => {
  const child = spawn(path.join(__dirname, '..', 'build', 'pulse-collector'), [], { stdio: ['pipe', 'pipe', 'ignore'] }), m = new Model({ geo, selfPid: 1e9, mac: true });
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
  const sum = last.procs.reduce((v, p) => v + p[1], 0);
  assert.ok(Math.abs(sum - last.cpu.total) < 8, `${sum} ${last.cpu.total}`);
  assert.equal(execFileSync('ps', ['-axo', 'ppid=,comm='], { encoding: 'utf8' }).split('\n').some(l => l.trim().startsWith(`${child.pid} `)), false); // nettop is gone too

  // Ended by force it leaves nothing behind either: a forgotten nettop takes more than a whole core.
  const mine = p => execFileSync('ps', ['-axo', 'pid=,ppid=,comm='], { encoding: 'utf8' }).split('\n').map(l => l.trim().split(/\s+/)).filter(([a, b, c]) => (b === String(p) || a === String(p)) && c?.endsWith('nettop')).map(x => +x[0]);
  const rough = spawn(path.join(__dirname, '..', 'build', 'pulse-collector'), [], { stdio: ['pipe', 'ignore', 'ignore'] });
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
