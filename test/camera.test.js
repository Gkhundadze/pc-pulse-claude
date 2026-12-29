// The camera follows the hand: no lag, no long glide, and the same at every frame rate.
const test = require('node:test');
const assert = require('node:assert/strict');

test('after a release the picture runs on for at most 0.15 s, equally far at 30 and at 60 frames per second', async () => {
  const { GLIDE, Glide } = await import('../src/renderer/glide.js');
  assert.ok(GLIDE <= 0.15);
  const run = (fps, stood = 0) => {
    const g = new Glide();
    for (let i = 1; i <= 20; i++) g.move(8, -4, i * 16); // 500 pixels per second
    g.release(320 + stood);
    let n = 0, x = 0, y = 0, before = Infinity;
    for (let s; (s = g.step(1 / fps)); n++) { x += s[0]; y += s[1]; assert.ok(s[0] <= before, 'only ever slower'); before = s[0]; }
    return { time: n / fps, x, y };
  };
  const a = run(60), b = run(30), c = run(144);
  for (const r of [a, b, c]) assert.ok(Math.abs(r.x - a.x) < 1e-9 && Math.abs(r.y - a.y) < 1e-9, 'the same place');
  assert.ok(a.time <= 0.15 + 1 / 60 && b.time <= 0.15 + 1 / 30, `${a.time} ${b.time}`);
  assert.ok(a.x > 5 && a.x < 40 && a.y < 0, `a short way in the direction of the hand: ${a.x}`);
  assert.deepEqual(run(60, 60), { time: 0, x: 0, y: 0 }, 'the hand stood still before the release: nothing runs on');
});

test('the camera controls have no glide of their own: a drag is applied at once and in full', () => {
  const stage = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/renderer/scene/stage.js'), 'utf8');
  assert.match(stage, /enableDamping: false/);
  assert.doesNotMatch(stage, /dampingFactor|enableDamping = |enableDamping: true/);
});

test('trackpad: what macOS sends after the fingers are gone is faded out within 0.15 s, fingers themselves are not', async () => {
  const { Gestures } = await import('../src/renderer/gestures.js');
  const e = (x, y = 0) => ({ deltaX: Math.round(x), deltaY: Math.round(y), deltaMode: 0, ctrlKey: false, shiftKey: false });
  for (const hz of [60, 120]) for (const tau of [200, 325, 500]) for (const top of [4, 10, 40, 120]) {
    const g = new Gestures();
    let t = 0;
    for (let i = 0; i < 12; i++) g.of(e(top * (1 + 0.12 * Math.sin(i * 2.3)), 1), t += 1000 / hz);
    const lift = t;
    let last = 0;
    for (let d; (d = Math.round(top * Math.exp(-(t + 1000 / hz - lift) / tau))) > 0;) { g.of(e(d), t += 1000 / hz); if (g.share > 0) last = t - lift; }
    assert.ok(last <= 150, `${hz} Hz, ${tau}, ${top}: ${last} ms`);
    g.of(e(top), t += 16); // new fingers on the pad are felt at once
    assert.equal(g.share, 1);
  }
  const kept = f => { const g = new Gestures(); let t = 0, all = 0, got = 0; for (let i = 0; i < 240; i++) { const d = Math.round(f(i)); g.of(e(d), t += 16); all += d; got += d * g.share; } return got / all; };
  assert.equal(kept(() => 3), 1);
  assert.ok(kept(i => 20 + i * 7 % 5) > 0.95);
});
