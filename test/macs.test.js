// Every Mac is drawn as what it is. The other models are invented here, in the form in which macOS would describe them.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { describe, lidName, FINISHES } = require('../src/main/macs');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const laptop = (model, product, cpu, fast, calm, gpuCores, more) => ({ model, product, cpu, cores: fast + calm, fast, calm, gpuCores, kinds: 'E'.repeat(calm) + 'P'.repeat(fast), ram: 16 * 2 ** 30, chassis: 'laptop', ...more });
const desk = (...a) => ({ ...laptop(...a), chassis: 'desktop' });
const RAW = {
  mine: laptop('Mac15,13', 'MacBook Air (15-inch, M3, 2024)', 'Apple M3', 4, 4, 10, { housing: 8, fans: null }),
  airM1: laptop('MacBookAir10,1', null, 'Apple M1', 4, 4, 7, { housing: 3 }),
  airM4: laptop('Mac16,12', 'MacBook Air (13-inch, M4, 2025)', 'Apple M4', 4, 6, 10, { housing: 11 }),
  pro13: laptop('Mac14,7', 'MacBook Pro (13-inch, M2, 2022)', 'Apple M2', 4, 4, 10, { housing: 2, fans: 1 }),
  pro14: laptop('Mac15,3', 'MacBook Pro (14-inch, M3, Nov 2023)', 'Apple M3', 4, 4, 10, { housing: 1 }),
  pro16: laptop('Mac16,5', 'MacBook Pro (16-inch, Nov 2024)', 'Apple M4 Max', 12, 4, 40, { housing: 9, fans: 2 }),
  imac: desk('Mac16,3', 'iMac (24-inch, 2024, Four ports)', 'Apple M4', 4, 6, 10, { housing: 12, fans: 2 }),
  mini: desk('Mac16,11', 'Mac mini (2024)', 'Apple M4 Pro', 10, 4, 20, { fans: 1 }),
  studio: desk('Mac15,14', 'Mac Studio (2025)', 'Apple M3 Ultra', 24, 8, 80, { kinds: `${'E'.repeat(4)}${'P'.repeat(12)}`.repeat(2), fans: 2 }),
  unknown: { model: 'Mac99,7', cpu: 'Apple M9', cores: 12, fast: 8, calm: 4, chassis: 'laptop' },
};

test('Macs: this computer is recognised, with its colour', () => {
  const m = describe(RAW.mine);
  assert.deepEqual([m.known, m.form, m.name, m.size, m.chip, m.fast, m.calm, m.gpu, m.ram, m.fans, m.battery, m.magsafe, m.notch, m.finish], [true, 'air', 'MacBook Air', 15, 'M3', 4, 4, 10, 16, 0, true, true, true, 'starlight']);
});

test('Macs: the others get their own form, fans, battery and colours', () => {
  const of = (k, ...p) => { const m = describe(RAW[k]); return p.map(x => m[x]); };
  assert.deepEqual(of('airM1', 'form', 'size', 'fans', 'magsafe', 'notch', 'finish'), ['air', 13, 0, false, false, 'gold']);
  assert.deepEqual(of('airM4', 'form', 'fans', 'calm', 'finish'), ['air', 0, 6, 'sky']);
  assert.deepEqual(of('pro13', 'form', 'fans', 'magsafe', 'notch', 'finish'), ['pro', 1, false, false, 'space']);
  assert.deepEqual(of('pro14', 'form', 'fans', 'magsafe', 'battery'), ['pro', 1, true, true]); // the sensors said nothing about fans
  assert.deepEqual(of('pro16', 'form', 'size', 'fans', 'gpu', 'finish'), ['pro', 16, 2, 40, 'black']);
  assert.deepEqual(of('imac', 'form', 'desk', 'battery', 'magsafe', 'fans', 'finish'), ['imac', true, false, false, 2, 'pink']);
  assert.deepEqual(of('mini', 'form', 'desk', 'battery', 'fans', 'finish'), ['mini', true, false, 1, 'silver']);
  assert.deepEqual(of('studio', 'form', 'desk', 'battery', 'npu', 'gpu'), ['studio', true, false, 32, 80]);
  assert.equal(describe({ ...RAW.imac, model: 'Mac15,5', housing: 7 }).finish, 'purple'); // older iMacs number their colours differently
  assert.equal(describe({ ...RAW.airM4, fans: 3 }).fans, 0);
  for (const r of Object.values(RAW)) { const m = describe(r); assert.ok(m.finishes.length && m.finishes.every(f => FINISHES.includes(f))); assert.ok(!m.finish || m.finishes.includes(m.finish)); }
});

test('Macs: an Ultra counts its cores in two halves, and the kinds of cores may have other names', () => {
  const s = describe(RAW.studio).slow;
  assert.equal(s.filter(Boolean).length, 8); assert.deepEqual([s[0], s[4], s[16], s[20]], [true, false, true, false]);
  const m5 = describe(laptop('Mac17,9', 'MacBook Pro (14-inch, 2026)', 'Apple M5 Max', 6, 12, 40, { kinds: 'M'.repeat(12) + 'P'.repeat(6), levels: ['Super', 'Performance'] }));
  assert.deepEqual([m5.slow.filter(Boolean).length, ...m5.sorts], [12, 'SUPER', 'PERFORMANCE']);
  assert.deepEqual(describe({ cores: 4, fast: 2, calm: 2 }).slow, [true, true, false, false]);
});

test('Macs: an unknown one, and any nonsense, ends as a simple laptop and never as an error', () => {
  const m = describe(RAW.unknown);
  assert.deepEqual([m.known, m.form, m.fans, m.battery, m.finish, m.chip], [false, 'laptop', 0, true, null, 'M9']); // no colour: the app asks
  for (const x of [undefined, null, 5, 'x', [], {}, { model: 7, product: {}, cpu: [], cores: -1, fast: 'a', gpuCores: 1e9, kinds: 3, levels: 'x', housing: 'y', fans: {} }, { cores: 1e9 }]) {
    const d = describe(x);
    assert.equal(d.form, 'laptop'); assert.equal(d.slow.length, d.fast + d.calm); assert.ok(d.title && d.chip);
  }
});

test('Macs: the board follows the model: its places, lines and explanations, in both languages', async () => {
  globalThis.document ??= { documentElement: {} };
  const pcb = await import('../src/renderer/scene/pcb.js'), laptopJs = await import('../src/renderer/scene/laptop.js'), m3 = await import('../src/renderer/scene/m3.js'), { Vector3 } = await import('three'), air = await import('../src/renderer/scene/air.js');
  for (const [name, raw] of Object.entries(RAW)) {
    const m = describe(raw), i18n = await import(`../src/renderer/i18n.js?${name}`);
    m3.useMac(new Vector3(), m); i18n.setPlatform('darwin', m);
    const { SPOTS, BUSES, W, D } = pcb, { BITS, LINES } = laptopJs, ids = [...Object.keys(BITS), ...BUSES.map(b => `line-${b.id}`)];
    assert.equal('fan' in SPOTS, m.fans > 0, name); assert.equal('fan2' in SPOTS, m.fans > 1, name);
    assert.equal('battery' in SPOTS, m.battery, name); assert.equal('mains' in SPOTS, !m.battery, name); assert.equal('magsafe' in SPOTS, m.magsafe, name);
    for (const l of ['ka', 'en']) {
      i18n.setLang(l);
      const T = i18n.T;
      for (const id of ids) assert.ok(T.bits[id]?.[1].length > 20, `${name} ${l} ${id}`);
      for (const id in T.bits) assert.ok(ids.includes(id), `${name}: ${id} is explained but not there`);
      const all = JSON.stringify([T.bits, Object.values(T.parts).map(([a, f]) => [a, f(m.fast + m.calm)])]);
      assert.doesNotMatch(all, /[{}](chip|fast|calm|gpu|npu|cool|thrift)|undefined|null/);
      assert.ok(all.includes(m.chip), name);
      if (!m.battery) assert.doesNotMatch(JSON.stringify(T.bits).replace(T.bits.mains[1], ''), /ბატარე|batter|MagSafe/i, name);
    }
    // everything lies on the board, inside its case, and nothing on top of another thing
    const flat = Object.entries(SPOTS).filter(([id]) => !['m3', 'battery'].includes(id));
    for (const [id, [x, z, w, d]] of flat) assert.ok(Math.abs(x) + w / 2 <= W / 2 + 0.01 && Math.abs(z) + d / 2 <= D / 2 + 0.01, `${name} ${id}`);
    for (const [a, p] of flat) for (const [b, q] of flat) if (a < b) assert.ok(Math.abs(p[0] - q[0]) >= (p[2] + q[2]) / 2 - 0.021 || Math.abs(p[1] - q[1]) >= (p[3] + q[3]) / 2 - 0.021, `${name}: ${a} and ${b}`);
    assert.ok(air.CASE.top - air.CASE.thick > 0 && air.SCREEN.w < air.LID.w && air.SCREEN.h < air.LID.h, name);

    const c = m3.cores(m.fast + m.calm, m.slow);
    assert.equal(c.filter(x => x.fast).length, m.fast, name);
    assert.equal(new Set(c.map(x => `${x.x.toFixed(4)},${x.z.toFixed(4)}`)).size, c.length, name);
    const g = m3.painters(m.gpu ?? 2), [gx, gz, gw, gd] = SPOTS.gpu;
    assert.equal(g.length, m.gpu ?? 2);
    for (const [x, z, w, d] of g) assert.ok(Math.abs(x - gx) + w / 2 <= gw / 2 && Math.abs(z - gz) + d / 2 <= gd / 2 && Math.abs(z + 0.98) > d / 2 + 0.06, `${name}: the lines of the memory stay free`);
  }
  m3.useMac(new Vector3());
});

test('Macs: the name on the lid is short and clean, and stays on this computer', () => {
  assert.equal(lidName('  Alex \n'), 'Alex'); assert.equal(lidName('ალექსი'), 'ალექსი'); assert.equal(lidName('a\u0000\u202eb'), 'a b');
  assert.equal(lidName('x'.repeat(50)).length, 18); for (const v of [null, undefined, 4, {}]) assert.equal(lidName(v), '');
  const main = read('src/main/main.js');
  assert.ok(main.indexOf('delete m.account') > 0 && main.indexOf('delete m.account') < main.indexOf('model.ingest(m)')); // nothing that talks to the network ever holds it
  for (const f of fs.readdirSync(path.join(__dirname, '../src/main'))) if (!['main.js', 'macs.js', 'strings.js'].includes(f)) assert.doesNotMatch(read(`src/main/${f}`), /lidName|account\b/, f);
  for (const f of ['app.js', 'hud.js', 'scene/m3.js', 'scene/stage.js']) assert.doesNotMatch(read(`src/renderer/${f}`), /fetch\(|XMLHttpRequest|WebSocket|sendBeacon/, f);
  assert.match(read('src/renderer/index.html'), /default-src 'none'/); // the window cannot reach the network at all
  assert.doesNotMatch(main, /console\.\w+\([^)]*(account|lidName)/);
});
