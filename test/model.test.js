'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const { Geo, isPrivate } = require('../src/main/geo');
const { Model } = require('../src/main/model');
const { Narrator } = require('../src/main/narrator');

const KB = 1024, MB = KB * KB;
const geo = new Geo(path.join(__dirname, '..', 'build', 'geo'));
const card = { down: 0, up: 0, pktIn: 0, pktOut: 0, name: 'Wi-Fi', kind: 'wifi', on: true, speed: 1e8, signal: 90 };

// [pid, cpu%, ram, read/s, write/s, other ops/s, gpu%]
const tick = o => ({
  type: 'tick', dt: 1, cpu: { total: 10, mhz: 3000, cores: [10, 10] }, mem: { total: 16e9, used: 8e9 },
  disk: { read: 0, write: 0, active: 0, drives: [] }, net: { down: 0, up: 0, pktIn: 0, pktOut: 0, name: 'Wi-Fi', kind: 'wifi', cards: [card] },
  gpu: null, uptime: 100, fg: 0, idle: 9999, procs: [], conns: [], udp: [], ...o,
});
function model() {
  const m = new Model({ geo, selfPid: 900 });
  m.ingest({ type: 'procinfo', items: [
    { pid: 10, ppid: 1, name: 'chrome.exe', path: 'C:\\Program Files\\Google\\chrome.exe' },
    { pid: 11, ppid: 10, name: 'chrome.exe', path: 'C:\\Program Files\\Google\\chrome.exe' },
    { pid: 20, ppid: 1, name: 'zzz.exe', path: 'D:\\zzz\\zzz.exe', desc: 'My Tool', company: 'Acme' },
    { pid: 30, ppid: 1, name: 'svchost.exe', path: 'C:\\Windows\\System32\\svchost.exe' },
    { pid: 900, ppid: 1, name: 'electron.exe', path: 'C:\\x\\electron.exe' }, { pid: 901, ppid: 900, name: 'electron.exe', path: 'C:\\x\\electron.exe' },
  ] });
  return m;
}
const app = (s, id) => s.apps.find(a => a.id === id);

test('processes of one program become one figure', () => {
  const s = model().snapshot(tick({ procs: [[10, 5, 100, 0, 0, 0, 0], [11, 3, 200, 0, 0, 0, 0], [20, 1, 50, 0, 0, 0, 0], [30, 1, 50, 0, 0, 0, 0], [900, 1, 1, 0, 0, 0, 0], [901, 1, 1, 0, 0, 0, 0]] }));
  assert.equal(app(s, 'chrome').cpu, 8);
  assert.equal(app(s, 'chrome').ram, 300);
  assert.equal(app(s, 'zzz').title, 'My Tool');
  assert.equal(app(s, 'self').count, 2);
  assert.ok(app(s, 'windows'));
});

test('disk use per program never adds up to more than the disk really did', () => {
  const s = model().snapshot(tick({ disk: { read: 10 * MB, write: 0, active: 1, drives: [] }, procs: [[10, 0, 1, 60 * MB, 0, 0, 0], [20, 0, 1, 20 * MB, 0, 0, 0]] }));
  const sum = s.apps.reduce((v, a) => v + a.read, 0);
  assert.ok(Math.abs(sum - 10 * MB) < 1);
  assert.ok(Math.abs(app(s, 'chrome').read / app(s, 'zzz').read - 3) < 1e-6);
});

test('traffic goes to the program whose activity rose above its quiet level', () => {
  const m = model(), conns = [[10, '142.250.153.188', 443], [20, '162.159.130.234', 443]];
  for (let i = 0; i < 10; i++) m.snapshot(tick({ conns, procs: [[10, 0, 1, 0, 0, 5, 0], [20, 0, 1, 0, 0, 130, 0]] }));
  const s = m.snapshot(tick({ conns, net: { ...tick().net, down: 5 * MB }, procs: [[10, 0, 1, 0, 0, 400, 0], [20, 0, 1, 0, 0, 130, 0]] }));
  assert.ok(app(s, 'chrome').down > 4.9 * MB);
  assert.ok(app(s, 'zzz').down < 0.1 * MB);
  assert.equal(s.exact, false);
});

test('exact numbers replace the estimate while they are fresh', () => {
  const m = model();
  m.ingest({ type: 'exact', net: [[20, 'UDP', '162.159.130.234', 50000, 9000, 1000, 12, 8]], disk: [[20, 777, 0]] });
  const t = tick({ procs: [[10, 0, 1, 5, 5, 9, 0], [20, 0, 1, 5, 5, 9, 0]] });
  let s = m.snapshot(t);
  assert.equal(s.exact, true);
  assert.deepEqual([app(s, 'zzz').down, app(s, 'zzz').up, app(s, 'zzz').live, app(s, 'zzz').read], [9000, 1000, 10000, 777]);
  m.exactAt -= 10000;
  s = m.snapshot(t);
  assert.equal(s.exact, false);
});

test('exact mode: no second is lost or counted twice, and a closed program still gets its last bytes', () => {
  const m = model(), row = (pid, down) => [pid, 'TCP', '1.1.1.1', 443, down, 0, 4, 0], procs = [[10, 0, 1, 0, 0, 0, 0], [20, 0, 1, 0, 0, 0, 0]];
  m.ingest({ type: 'exact', dt: 1, net: [row(20, 6000)], disk: [] });
  m.ingest({ type: 'exact', dt: 3, net: [row(20, 2000), row(10, 4000)], disk: [[20, 0, 400]] });
  let s = m.snapshot(tick({ procs }));
  assert.deepEqual([app(s, 'zzz').down, app(s, 'chrome').down, app(s, 'zzz').write], [3000, 3000, 300]);
  s = m.snapshot(tick({ procs }));
  assert.equal(app(s, 'zzz').down, 3000); // nothing new yet: the last values stay
  s = m.snapshot(tick({ procs: procs.slice(0, 1) })); // the program has closed
  m.ingest({ type: 'exact', dt: 1, net: [row(20, 9000), row(777, 5000)], disk: null });
  s = m.snapshot(tick({ procs: procs.slice(0, 1) }));
  assert.equal(s.groups.get('zzz').down, 9000);
  assert.equal(s.groups.get('windows')?.down ?? 0, 0); // nobody knows 777, so nobody gets its bytes
  for (let i = 0; i < 4; i++) { m.ingest({ type: 'exact', dt: 1, net: [], disk: null }); s = m.snapshot(tick({ procs: procs.slice(0, 1) })); }
  assert.equal(s.groups.has('zzz'), false);
});

test('at most nine figures, and they keep their places', () => {
  const m = new Model({ geo, selfPid: 900 }), items = [], procs = [];
  for (let i = 0; i < 30; i++) { items.push({ pid: 100 + i, ppid: 1, name: `p${i}.exe`, path: `D:\\p${i}.exe`, desc: `P${i}` }); procs.push([100 + i, i / 10, 1e6, 0, 0, 0, 0]); }
  m.ingest({ type: 'procinfo', items });
  const a = m.snapshot(tick({ procs })).apps.map(x => `${x.id}@${x.slot}`), b = m.snapshot(tick({ procs })).apps.map(x => `${x.id}@${x.slot}`);
  assert.equal(a.length, 9);
  assert.deepEqual(a, b);
});

test('names follow the language', () => {
  const m = model(), t = tick({ conns: [[10, '142.250.153.188', 443]], procs: [[10, 1, 1, 0, 0, 5, 0], [30, 1, 1, 0, 0, 0, 0]] });
  m.lang = 'ka'; assert.match(m.snapshot(t).conns[0].country, /[ა-ჰ]/);
  m.lang = 'en'; const s = m.snapshot(t);
  assert.equal(s.conns[0].country, 'United States');
  assert.doesNotMatch(app(s, 'windows').what, /[ა-ჰ]/);
});

test('addresses: owner, country and private ranges', () => {
  assert.deepEqual([geo.lookup('8.8.8.8').org, geo.lookup('8.8.8.8').cc], ['Google', 'US']);
  assert.equal(geo.lookup('1.1.1.1').org, 'Cloudflare');
  assert.equal(geo.lookup('2001:4860:4860::8888').org, 'Google');
  for (const ip of ['192.168.1.1', '10.0.0.5', '172.20.0.1', '127.0.0.1', '::1', 'fe80::1', 'garbage']) assert.equal(geo.lookup(ip).local, true, ip);
  assert.equal(isPrivate('172.32.0.1'), false);
});

test('story: opening a program is told once, in both languages', () => {
  const m = model(), n = new Narrator(), names = (cc, l) => geo.countryName(cc, l);
  const run = procs => n.story(m.snapshot(tick({ procs })), names);
  for (let i = 0; i < 4; i++) run([[10, 0, 1, 0, 0, 0, 0]]);
  m.ingest({ type: 'procinfo', items: [{ pid: 20, ppid: 1, name: 'zzz.exe', path: 'D:\\zzz\\zzz.exe', desc: 'My Tool' }] }); // the collector describes a process when it appears
  const said = [];
  for (let i = 0; i < 6; i++) said.push(...run([[10, 0, 1, 0, 0, 0, 0], [20, 0, 1, 0, 0, 0, 0]]));
  const opened = said.filter(e => e.type === 'open' && e.app === 'zzz');
  assert.equal(opened.length, 1);
  assert.match(opened[0].text.ka, /[ა-ჰ]/);
  assert.doesNotMatch(opened[0].text.en, /[ა-ჰ]/);
});

test('health: a loaded processor is reported', () => {
  const m = model(), n = new Narrator();
  const s = m.snapshot(tick({ cpu: { total: 97, mhz: 3000, cores: [97] }, procs: [[10, 90, 1, 0, 0, 0, 0]] }));
  const h = n.health(s);
  assert.equal(h.level, 'hot');
  assert.match(h.text.en, /Chrome/);
});

test('both languages have the same texts', async () => {
  globalThis.document = { documentElement: {} };
  const i18n = await import('../src/renderer/i18n.js');
  const shape = (v, at = '') => (typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => shape(x, `${at}.${k}`)) : [`${at}:${typeof v}`]);
  i18n.setLang('ka'); const ka = shape(i18n.T);
  i18n.setLang('en'); const en = shape(i18n.T);
  assert.deepEqual(en, ka);
});

// ------------------------------------------------------------------ the way through the internet
const { Paths, build, distance } = require('../src/main/paths');
const { cityOf, exchangeOf } = require('../src/main/cities');
const BOOK = { '192.0.2': { local: true }, '198.51.100': { org: 'Home Net', cc: 'GE' }, '203.0.113': { org: 'Arelion', cc: 'SE', wide: true }, '20.1.1': { org: 'Acme', cc: 'US' }, '20.2.2': { org: 'Google', cc: 'US' }, '20.3.3': { org: 'Cloudflare', cc: 'US' } };
const book = { lookup: ip => ({ org: null, cc: null, ...BOOK[ip.split('.').slice(0, 3).join('.')] }), centers: { GE: [42, 43.5], US: [38, -97], SE: [62, 15] } };
const HOME = { at: [42, 43.5], cc: 'GE', org: 'Home Net' };

test('cities are read from the names of routers, and only when it is sure', () => {
  const at = n => cityOf(n)?.name.en;
  assert.equal(at('ffm-bb1-link.ip.twelve99.net'), 'Frankfurt'); assert.equal(at('win-bb2-link.ip.twelve99.net'), 'Vienna');
  assert.equal(at('ae1.fra10.example.net'), 'Frankfurt'); assert.equal(at('lga34s32-in-f14.1e100.net'), 'New York');
  for (const n of [null, '', 'www.example.com', 'bus.example.net', 'led.example.net', 'core.var.example.net', 'host-1-2-3-4.example.net']) assert.equal(at(n), undefined, String(n));
  assert.equal(exchangeOf('80.81.192.10')?.city.name.en, 'Frankfurt'); assert.equal(exchangeOf('8.8.8.8'), null); assert.equal(exchangeOf('garbage'), null);
});

test('stations on the way: who they are, what for, and where', () => {
  const way = build({ ip: '20.1.1.9', end: 130, name: 'lb-7.iad.acme.net', hops: [
    [1, '192.0.2.1', 1, null], [2, '198.51.100.1', 3, null], [3, '203.0.113.1', 30, 'ae1-xcr1.tuz.cw.net'], [4, '203.0.113.2', 48, 'ffm-bb1-link.ip.twelve99.net'],
    [5, '203.0.113.3', 52, 'ffm-b5-link.ip.twelve99.net'], [6, '203.0.113.4', 128, 'acme-ic-1.nyc.example.net'], [7, '20.1.1.1', 129, null]] }, book, HOME);
  assert.deepEqual(way.nodes.slice(0, 2).map(n => [n.role, n.org, n.city.name.en]), [['transit', 'Arelion', 'Istanbul'], ['transit', 'Arelion', 'Frankfurt']]); // two routers in one city are one station
  assert.equal(way.end.role, 'balancer');
  assert.ok([...way.nodes, way.end].some(n => n.sea) && !way.nodes[1].sea); // Istanbul to Frankfurt is on land, America is behind the ocean
  assert.ok([...way.nodes, way.end].every(n => n.at.every(Number.isFinite) && n.id));
});

test('nothing stands farther away than light could travel', () => {
  const near = build({ ip: '20.3.3.3', end: 4, name: null, hops: [[1, '192.0.2.1', 1, null], [2, '198.51.100.1', 3, null]] }, book, HOME).end;
  assert.deepEqual([near.role, near.cc, near.near], ['cdn', 'GE', true]); // registered in America, answers in 4 ms
  const liar = build({ ip: '20.2.2.2', end: 30, name: 'x.nyc01.google.net', hops: [[2, '198.51.100.1', 3, null], [3, '203.0.113.1', 28, 'ae1-xcr1.tuz.cw.net']] }, book, HOME);
  for (const n of [...liar.nodes, liar.end]) assert.ok(distance(HOME.at, n.at) - 300 <= (n.ms + 1) * 100, n.org);
  const silent = build({ ip: '20.1.1.9', end: null, name: null, hops: [] }, book, HOME);
  assert.ok(silent.end.at.every(Number.isFinite));
});

test('servers are asked gently: two at once, neighbours once, nothing when it is switched off', async () => {
  const asked = [];
  let t = 1e6;
  const p = new Paths({ geo: book, ask: ip => asked.push(ip), resolve: async () => [], now: () => t });
  const all = ['20.1.1.9', '20.1.1.10', '20.2.2.2', '20.3.3.3'];
  p.want(all); p.want(all);
  assert.deepEqual(asked, ['20.1.1.9', '20.2.2.2']);
  assert.equal(p.of('20.1.1.9', HOME).end.guess, true); // drawn from the address book until the answer is here
  await p.ingest({ ip: '20.1.1.9', end: 130, hops: [[2, '198.51.100.1', 3], [3, '20.1.1.1', 129]] });
  assert.equal(p.of('20.1.1.10', HOME).end.ms, 130);
  p.want(all);
  assert.deepEqual(asked, ['20.1.1.9', '20.2.2.2', '20.3.3.3']);
  t += 10 * 60e3; p.want(['20.1.1.9']);
  assert.equal(asked.length, 3); // known for half an hour
  await p.ingest({ ip: '1.2.3.4', end: 1, hops: [] }); // an answer nobody asked for
  assert.equal(p.map.size, 3);
  p.enabled = false; p.clear(); p.want(all);
  assert.equal(asked.length, 3);
  const spots = Array.from({ length: 12 }, (_, i) => p.spot({ id: `s${i}`, at: [42, 43.5] }, HOME)); // twelve stations in one city
  spots.forEach((a, i) => { assert.ok(distance(a, HOME.at) > 400); spots.slice(0, i).forEach(b => assert.ok(distance(a, b) > 199)); });
});

// ------------------------------------------------------------------ the board
test('lines on the board stay on it, do not touch lines of another connection, and everything has an explanation', async () => {
  const { BUSES, D, Pcb, SPOTS, W } = await import('../src/renderer/scene/pcb.js'), { BITS, LINES, PARTS } = await import('../src/renderer/scene/laptop.js'), i18n = await import('../src/renderer/i18n.js');
  const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])), cross = (a, b, c, d) => side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
  const parts = BUSES.flatMap((b, k) => b.lines.flatMap(p => p.slice(1).map((q, i) => [b.id, k, p[i], q])));
  for (const [id, , a, b] of parts) for (const [x, z] of [a, b]) assert.ok(Math.abs(x) < W / 2 && Math.abs(z) < D / 2, `${id} leaves the board: ${x}, ${z}`);
  parts.forEach(([id, , a, b], i) => parts.slice(0, i).forEach(([other, , c, d]) => { if (id !== other) assert.ok(!cross(a, b, c, d), `${id} crosses ${other} at ${a} ${b}`); }));
  for (const id of new Set(BUSES.map(b => b.id))) assert.ok(i18n.T.bits[`line-${id}`], id);
  for (const id in BITS) assert.ok(i18n.T.bits[id] && SPOTS[id], id);
  for (const of of [...Object.values(LINES), ...Object.values(BITS).map(b => b[1])]) assert.ok(!of || PARTS[of], of);
  assert.equal(Pcb.near(0.12, 0.36), 'dmi'); assert.equal(Pcb.near(-3.1, -2.1), null);
});

// ------------------------------------------------------------------ roads
const roads = () => Promise.all([import('three'), import('../src/renderer/scene/routes.js')]);
const SEATS = [[-5.7, 3.8, -4.4], [-6.4, 2.2, -1.2], [-5.7, 1.3, 1.9], [-3.4, 1, 4.3], [0, 0.95, 5.1], [3.4, 1, 4.3], [5.7, 1.3, 1.9], [6.5, 2.5, -1.2], [6.2, 4.3, -4.6]];
const PLACES = [[0, 0.34, -0.62], [-2.08, 0.34, -0.72], [1.72, 0.34, -0.66], [-1.72, 0.34, 1.18], [1.95, 0.34, 1.28]];

test('roads hardly ever cross on the screen, in all three animations', async () => {
  const [THREE, { MODES, branch }] = await roads();
  const cam = new THREE.PerspectiveCamera(33, 16 / 9, 0.08, 260);
  cam.position.set(0, 8.6, 23.2); cam.lookAt(0, 2, -1.2); cam.updateMatrixWorld();
  const flat = pts => pts.map(p => p.clone().project(cam)).map(p => [p.x * 1280, p.y * 720]);
  const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  const hits = (a, b) => { let n = 0; for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) if (side(a[i - 1], a[i], b[j - 1]) * side(a[i - 1], a[i], b[j]) < 0 && side(b[j - 1], b[j], a[i - 1]) * side(b[j - 1], b[j], a[i]) < 0) n++; return n; };
  for (const mode of MODES) {
    const lines = [];
    for (const out of mode === 'galaxy' ? [false] : [false, true]) {
      for (const s of SEATS) lines.push(flat(branch(mode, { p: new THREE.Vector3(...s), r: 0.6, orb: true }, out).pts));
      for (const p of PLACES) lines.push(flat(branch(mode, { p: new THREE.Vector3(...p), r: 0 }, out).pts));
    }
    let n = 0;
    lines.forEach((a, i) => lines.slice(i + 1).forEach(b => { n += hits(a, b); }));
    assert.ok(n <= 12, `${mode}: ${n} crossings`); // straight lines from every part to every program made 427
  }
});

test('every trip starts and ends at its places and is evenly spaced', async () => {
  const [THREE, { MODES, N, resample, trip }] = await roads();
  for (const mode of MODES) for (const s of SEATS) for (const p of PLACES) for (const back of [false, true]) {
    const orb = { p: new THREE.Vector3(...s), r: 0.6, orb: true }, part = { p: new THREE.Vector3(...p), r: 0 };
    const pts = back ? trip(mode, orb, part) : trip(mode, part, orb), { points, length } = resample(pts);
    assert.ok(points.every(Number.isFinite) && length > 3 && length < 40, `${mode} ${length}`);
    const [a, b] = back ? [pts.at(-1), pts[0]] : [pts[0], pts.at(-1)];
    assert.ok(a.distanceTo(part.p) < 0.5 && b.distanceTo(orb.p) < 0.9, `${mode}: ${a.distanceTo(part.p)} ${b.distanceTo(orb.p)}`);
    for (let i = 1; i < N; i++) assert.ok(Math.hypot(points[i * 3] - points[i * 3 - 3], points[i * 3 + 1] - points[i * 3 - 2], points[i * 3 + 2] - points[i * 3 - 1]) < length / (N - 1) * 1.01);
  }
});

test('a closed road is not given away while something may still travel on it', async () => {
  const [, { ROWS, Routes }] = await roads();
  const r = new Routes(), first = r.open('a', 0).row;
  r.close('a', 0);
  for (let i = 1; i < ROWS; i++) assert.notEqual(r.open(`x${i}`, 10).row, first);
  assert.equal(r.open('late', 10), null);
  assert.equal(r.open('late', 27).row, first);
});

// ------------------------------------------------------------------ every program has its own line to the internet
test('the provider is the first public address on the way out', () => {
  const m = model(), t = tick({ procs: [[10, 5, 100, 0, 0, 0, 0]] });
  m.region = 'GE';
  const before = m.snapshot(t).provider;
  assert.equal(before.name, null); assert.equal(before.cc, 'GE'); assert.equal(before.ms, null);
  m.ingest({ type: 'route', hops: [['192.168.1.1', 1.5], ['100.64.0.1', 4], ['8.8.8.8', 7]] });
  const p = m.snapshot(t).provider;
  assert.match(p.name, /Google/); assert.equal(p.cc, 'US'); assert.equal(p.ms, 7); assert.equal(p.routerMs, 1.5);
  assert.ok(p.at.every(Number.isFinite));
});

test('warnings last as long as their reason and are not repeated in the story', () => {
  const s = { groups: new Map(), apps: [], net: { cards: [] }, battery: null, gpu: { temp: 60, util: 0 }, mem: { total: 16e9, used: 8e9 }, cpu: { total: 5 }, disk: { drives: [{ name: 'C:', total: 100e9, free: 5e9 }, { name: 'D:', total: 100e9, free: 60e9 }] } };
  const n = new Narrator();
  assert.deepEqual(n.notes(s).map(x => x.key), ['space:C:']);
  assert.match(n.notes(s)[0].title.en, /Drive C is/);
  for (let i = 0; i < 12; i++) assert.deepEqual(n.story(s, c => c), []);
  s.disk.drives[0].free = 50e9;
  assert.deepEqual(n.notes(s), []);
});

test('programs that are on the screen together have different colours and keep them', async () => {
  const { apart, dress, hexOf } = await import('../src/renderer/palette.js');
  const kinds = ['self', 'system', 'system', 'system', 'browser', 'browser', 'chat', 'chat', 'dev', 'security', 'cloud', 'app', 'app', 'media', 'game', 'ai', 'office', 'driver', 'tool'];
  const all = kinds.map((kindId, i) => ({ id: `${kindId}${i}`, kindId }));
  let seed = 7;
  const random = n => (seed = (seed * 16807) % 2147483647) % n;
  let shown = all.slice(0, 9);
  for (let round = 0; round < 300; round++) {
    dress(shown);
    const before = shown.map(a => hexOf(a.id));
    for (let i = 0; i < 9; i++) for (let j = i + 1; j < 9; j++) assert.ok(apart(before[i], before[j]) > 0.06, `${shown[i].id} ${before[i]} and ${shown[j].id} ${before[j]}`);
    const rest = all.filter(a => !shown.includes(a)), out = random(9);
    shown = shown.with(out, rest[random(rest.length)]);
    dress(shown);
    shown.forEach((a, i) => { if (i !== out) assert.equal(hexOf(a.id), before[i], `${a.id} was repainted`); });
  }
});

test('lines go from port to port, never through the Earth and never into another lane', async () => {
  const THREE = await import('three'), L = await import('../src/renderer/scene/lines.js');
  const R = 4.2, cable = [[2.6, 0.2, 1.9], [4, 0.05, 2], [5.4, 0.05, -1], [4.9, 0.2, -3.6]].map(p => new THREE.Vector3(...p));
  const near = (a, b) => assert.ok(a.distanceTo(b) < 1e-6);
  for (const home of [[42, 43.5], [38, -97], [-33, 151], [64, 26], [0, 179]]) {
    const hub = L.station(home, R);
    for (let lane = 0; lane < L.LANES; lane++) {
      for (const pts of [L.airLine(lane), L.cableLine(lane, cable)]) {
        near(pts[0], L.port(L.CARD, lane)); near(pts.at(-1), L.port(L.ROUTER, lane));
        assert.ok(pts.every(p => Number.isFinite(p.x + p.y + p.z)));
      }
      const trunk = L.trunkLine(lane, hub);
      near(trunk[0], L.port(L.ROUTER, lane)); near(trunk.at(-1), L.port(hub, lane));
      // from the provider over one, two or three stations to the server
      const ends = [home, [home[0] + 0.5, home[1]], [38, -97], [51, 9], [36, 138], [-25, 134], [-home[0], home[1] - 179.9]], tour = [[41, 29], [48.2, 16.4], [40.7, -74]];
      for (const to of ends) for (let n = 0; n < 4; n++) for (const wet of [false, true]) {
        const at = [...tour.slice(0, n), to], stops = at.map(([a, b]) => ({ n: L.toVec(a, b) })), { pts, marks, leg } = L.wayLine(lane, hub, stops, at.map((_, k) => (k - 1) * 0.03), at.map(() => wet), R, 0.12);
        near(pts[0], L.port(hub, lane));
        assert.equal(leg.length, pts.length); assert.equal(marks.length, at.length); assert.equal(marks.at(-1), pts.length - 1);
        assert.ok(pts.every(p => p.length() > R * 1.002 && p.length() < R + 3), `${home} -> ${to}: ${Math.min(...pts.map(p => p.length()))}`);
        marks.forEach((m, k) => assert.ok(pts[m].distanceTo(stops[k].n.clone().multiplyScalar(R)) < 0.3)); // it really passes every station
      }
    }
    for (const h of [L.CARD, L.ROUTER, hub]) for (let i = 1; i < L.LANES; i++) assert.ok(L.port(h, i).distanceTo(L.port(h, i - 1)) > 0.13);
  }
});
