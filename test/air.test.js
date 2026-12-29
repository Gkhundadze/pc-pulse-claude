// The MacBook Air in the scene: its shape, its keyboard and its colours.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('MacBook: proportions of the 15-inch Air, lid and base equally thick, room for the board', async () => {
  const air = await import('../src/renderer/scene/air.js'), { W, D, Y } = await import('../src/renderer/scene/pcb.js');
  const { CASE, LID, SCREEN } = air;
  assert.ok(Math.abs(CASE.w / CASE.d - 340.4 / 237.6) < 0.001);
  assert.ok(Math.abs(SCREEN.w / SCREEN.h - 2880 / 1864) < 0.001);
  assert.ok(CASE.w > W && CASE.d > D && CASE.top > Y && CASE.top - CASE.thick > 0);
  assert.ok(SCREEN.w < CASE.w && SCREEN.h < LID.h && SCREEN.w / CASE.w > 0.94, 'a thin frame');
  const size = g => { g.computeBoundingBox(); return g.boundingBox.max.clone().sub(g.boundingBox.min); }, b = size(air.base()), l = size(air.lid());
  assert.ok(Math.abs(b.y - l.z) < 1e-6 && Math.abs(b.y - CASE.thick) < 1e-6 && Math.abs(b.x - l.x) < 1e-6);
});

test('MacBook: every face of the case looks outwards', async () => {
  const air = await import('../src/renderer/scene/air.js'), THREE = await import('three');
  for (const g of [air.base(), air.lid()]) {
    const p = g.attributes.position, n = g.attributes.normal, i = g.index.array, v = k => new THREE.Vector3().fromBufferAttribute(p, k);
    for (let t = 0; t < i.length; t += 3) {
      const [a, b, c] = [v(i[t]), v(i[t + 1]), v(i[t + 2])], face = b.sub(a).cross(c.sub(a));
      if (face.length() < 1e-9) continue;
      const up = [0, 1, 2].reduce((s, k) => s.add(new THREE.Vector3().fromBufferAttribute(n, i[t + k])), new THREE.Vector3());
      assert.ok(face.dot(up) > 0, `triangle ${t / 3}`);
    }
  }
});

test('MacBook: keyboard fits into the case, keys do not overlap', async () => {
  const { keys, KEYBOARD, CASE } = await import('../src/renderer/scene/air.js'), list = keys();
  assert.ok(KEYBOARD.w < CASE.w - 0.4 && KEYBOARD.z - KEYBOARD.d / 2 > -CASE.d / 2);
  assert.equal(list.length, 78);
  for (const a of list) {
    assert.ok(a.x - a.w / 2 >= 0 && a.x + a.w / 2 <= KEYBOARD.w + 1e-9 && a.z + a.d / 2 <= KEYBOARD.d, a.name);
    for (const b of list) if (a !== b) assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 1e-9 || Math.abs(a.z - b.z) >= (a.d + b.d) / 2 - 1e-9, `${a.name} ${b.name}`);
  }
});

test('MacBook: the keyboard is there from far away and gone near the chip and the battery', async () => {
  const { present } = await import('../src/renderer/scene/air.js');
  assert.equal(present({ x: 0, y: 8.8, z: 28 }), 1);
  assert.equal(present({ x: 0, y: 4, z: 2.5 }), 0);
  assert.equal(present({ x: 0, y: -9, z: 3 }), 0);
});

test('MacBook: four colours, the same ones in the settings, in the menu and in the scene; no Apple logo', async () => {
  const { FINISHES } = await import('../src/renderer/scene/air.js'), { strings } = require('../src/main/strings'), ids = Object.keys(FINISHES);
  assert.deepEqual(ids, ['starlight', 'midnight', 'silver', 'space']);
  assert.match(read('src/main/main.js'), new RegExp(`FINISHES = \\[${ids.map(i => `'${i}'`).join(', ')}\\]`));
  globalThis.document ??= { documentElement: {} };
  const i18n = await import('../src/renderer/i18n.js?air');
  for (const l of ['ka', 'en']) { i18n.setLang(l); assert.deepEqual(Object.keys(i18n.T.finishes), ids); assert.deepEqual(Object.keys(strings(true)[l].mac.finishes), ids); }
  for (const f of ['laptop', 'm3', 'air']) assert.doesNotMatch(read(`src/renderer/scene/${f}.js`), /\uF8FF|\\uF8FF/);
});
