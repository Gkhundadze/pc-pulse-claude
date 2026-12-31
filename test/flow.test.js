// Particles: only the living are drawn, however many have flown before.
const test = require('node:test');
const assert = require('node:assert/strict');

test('particles: the dead are not drawn, the living stay, and there are never too many', async () => {
  globalThis.document ??= { documentElement: {} };
  const { Emitter } = await import('../src/renderer/scene/flow.js'), THREE = await import('three');
  for (const points of [false, true]) {
    const e = new Emitter(points ? null : new THREE.BoxGeometry(), new THREE.ShaderMaterial(), 50, {}, points), g = e.mesh.geometry, drawn = () => (points ? g.drawRange.count : g.instanceCount), white = new THREE.Color(1, 1, 1);
    const seeds = () => Array.from({ length: drawn() }, (_, i) => Math.round(e.data[i * 12 + 3])).sort((a, b) => a - b), born = (seed, start, dur) => e.spawn(1, white, start, dur, 1, seed, 0, 0, 0, 0);
    e.flush(0); assert.equal(drawn(), 0); assert.equal(e.mesh.visible, false);
    for (let i = 0; i < 10; i++) born(i, 1, i % 2 ? 1 : 5); // one not yet on its way counts too
    e.flush(0.5); assert.equal(drawn(), 10); assert.equal(e.mesh.visible, true);
    e.flush(3); assert.deepEqual(seeds(), [0, 2, 4, 6, 8]);
    const sent = e.ib.version; e.flush(3.1); assert.equal(e.ib.version, sent, 'nothing new, nothing sent');
    e.rebase(3); e.flush(2.9); assert.equal(drawn(), 5); assert.ok(e.ib.version > sent);
    e.flush(3.1); assert.equal(drawn(), 0);
    for (let i = 0; i < 130; i++) born(i, 4, 1);
    e.flush(4); assert.equal(drawn(), 50); assert.equal(new Set(seeds()).size, 50); assert.ok(seeds().includes(129));
    e.flush(9); assert.equal(drawn(), 0);
    const live = []; // a long mixed flight against a simple list; every flight ends between two frames
    for (let k = 1; k < 500; k++) {
      const t = 10 + k / 8;
      if (live.filter(p => p.end > t).length < 45) { const dur = 0.3125 + (k * 7 % 10) / 4; born(k, t, dur); live.push({ k, end: t + dur }); }
      e.flush(t);
      assert.deepEqual(seeds(), live.filter(p => p.end > t).map(p => p.k));
    }
  }
});
