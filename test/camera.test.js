// The camera follows the hand: no lag, half a second of glide after a release, and the same at every frame rate.
const test = require('node:test');
const assert = require('node:assert/strict');

test('after a release the picture runs on for half a second, equally far at 30 and at 60 frames per second', async () => {
  const { GLIDE, Glide } = await import('../src/renderer/glide.js');
  assert.equal(GLIDE, 0.5);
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
  assert.ok(a.time <= 0.5 + 1 / 60 && b.time <= 0.5 + 1 / 30, `${a.time} ${b.time}`);
  assert.ok(a.x > 40 && a.x < 120 && a.y < 0, `a short way in the direction of the hand: ${a.x}`);
  assert.deepEqual(run(60, 60), { time: 0, x: 0, y: 0 }, 'the hand stood still before the release: nothing runs on');
});

test('the camera controls have no glide of their own: a drag is applied at once and in full', () => {
  const stage = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/renderer/scene/stage.js'), 'utf8');
  assert.match(stage, /enableDamping: false/);
  assert.doesNotMatch(stage, /dampingFactor|enableDamping = |enableDamping: true/);
});

test('trackpad: what macOS sends after the fingers are gone is faded out within half a second, fingers themselves are not', async () => {
  const { Gestures } = await import('../src/renderer/gestures.js');
  const e = (x, y = 0) => ({ deltaX: Math.round(x), deltaY: Math.round(y), deltaMode: 0, ctrlKey: false, shiftKey: false });
  for (const hz of [60, 120]) for (const tau of [200, 325, 500]) for (const top of [4, 10, 40, 120]) {
    const g = new Gestures();
    let t = 0;
    for (let i = 0; i < 12; i++) g.of(e(top * (1 + 0.12 * Math.sin(i * 2.3)), 1), t += 1000 / hz);
    const lift = t;
    let last = 0;
    for (let d; (d = Math.round(top * Math.exp(-(t + 1000 / hz - lift) / tau))) > 0;) { g.of(e(d), t += 1000 / hz); if (g.share > 0) last = t - lift; }
    assert.ok(last <= 530 && (top < 10 || last >= 250), `${hz} Hz, ${tau}, ${top}: ${last} ms`);
    g.of(e(top), t += 16); // new fingers on the pad are felt at once
    assert.equal(g.share, 1);
  }
  const kept = f => { const g = new Gestures(); let t = 0, all = 0, got = 0; for (let i = 0; i < 240; i++) { const d = Math.round(f(i)); g.of(e(d), t += 16); all += d; got += d * g.share; } return got / all; };
  assert.equal(kept(() => 3), 1);
  assert.ok(kept(i => 20 + i * 7 % 5) > 0.95);
});

const orbit = async (pos, at, floor) => {
  const THREE = await import('three'), { Orbit } = await import('../src/renderer/scene/orbit.js');
  const cam = new THREE.PerspectiveCamera(33, 1.6, 0.1, 260);
  cam.position.set(...pos);
  const c = new Orbit(cam, null);
  Object.assign(c, { zoomToCursor: true, minDistance: 0.9, maxDistance: 80, floor });
  c.domElement = { clientWidth: 1440, clientHeight: 900, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }) };
  c.target.set(...at);
  c.update();
  cam.updateMatrixWorld();
  return { c, cam, zoom: (k, x = 720, y = 450) => { c._updateZoomParameters(x, y); if (k < 1) c._dollyIn(k); else c._dollyOut(1 / k); c.update(); cam.updateMatrixWorld(); } };
};

test('floor: a turn slows down before it and never goes below, also with a target under or over it', async () => {
  for (const at of [[0, 2, -1.2], [0, 0.46, 0], [0, -1, 0]]) {
    const { c, cam } = await orbit([0, 8.6, 23.2], at, 0.3);
    let before = c.angle(), step = Infinity;
    for (let i = 0; i < 400; i++) {
      c._rotateUp(-0.02); c.update();
      const now = c.angle() - before;
      assert.ok(now >= -1e-9 && now <= step + 1e-6, 'only ever slower');
      if (i === 0) assert.ok(Math.abs(now - 0.02) < 1e-6, 'exact while there is room');
      before += now; step = now;
      assert.ok(cam.position.y >= 0.3 - 1e-6, `${cam.position.y}`);
    }
    assert.ok(cam.position.y < 0.4, 'it does come down to the floor');
    c._rotateUp(0.02); c.update();
    assert.ok(Math.abs(before - c.angle() - 0.02) < 1e-6, 'and leaves it at once');
  }
});

test('floor: sliding and zooming do not go through it either', async () => {
  const a = await orbit([0, 3, 12], [0, 1, 0], 0.3);
  for (let i = 0; i < 200; i++) { a.c._pan(0, -20); a.c.update(); assert.ok(a.cam.position.y >= 0.3 - 1e-6); }
  const b = await orbit([0, 3, 12], [0, 1, 0], 0.3);
  for (let i = 0; i < 200; i++) { b.zoom(0.95, 720, 880); assert.ok(b.cam.position.y >= 0.3 - 1e-6, `${b.cam.position.y}`); }
});

test('galaxy: there is no floor, the scene is seen from right above to right below', async () => {
  const { c, cam } = await orbit([0, 8.6, 23.2], [0, 2, -1.2], null);
  for (let i = 0; i < 400; i++) { c._rotateUp(-0.02); c.update(); }
  assert.ok(c.angle() > 3 && cam.position.y < -20, `${c.angle()} ${cam.position.y}`);
  for (let i = 0; i < 600; i++) { c._rotateUp(0.02); c.update(); }
  assert.ok(c.angle() < 0.15);
});

test('the soft stop is the same in one step and in many', async () => {
  const { ease } = await import('../src/renderer/scene/orbit.js');
  let room = 1;
  for (let i = 0; i < 100; i++) room -= ease(room, 0.015, 0.2);
  assert.ok(Math.abs(1 - room - ease(1, 1.5, 0.2)) < 1e-9);
});

test('zooming out brings the scene back to the middle from anywhere, without a jump, wherever the pointer is', async () => {
  const THREE = await import('three'), home = { at: new THREE.Vector3(0, 2, -1.2), pos: new THREE.Vector3(0, 10, 28) };
  for (const [pos, at] of [[[1.5, 4, 5], [1.2, 0.46, -1.4]], [[0, 5, 0], [0, 3, -16.5]], [[9, 9, 23], [9, 2, -1]]]) {
    const { c, cam, zoom } = await orbit(pos, at, 0.3);
    c.home = home;
    for (let i = 0; i < 60; i++) {
      const was = c.target.distanceTo(home.at);
      zoom(1.04, 60, 40); // the pointer is in a corner
      const now = c.target.distanceTo(home.at);
      assert.ok(now <= was + 1e-9 && was - now <= 0.14 * was + 1e-9, `${was} ${now}`);
      const p = c.target.clone().project(cam);
      assert.ok(Math.hypot(p.x, p.y) < 1e-6);
    }
    assert.ok(c.target.distanceTo(home.at) < 0.35, `${c.target.distanceTo(home.at)}`);
  }
});

test('zooming in still goes to the pointer', async () => {
  const { cam, zoom } = await orbit([0, 8.6, 23.2], [0, 2, -1.2], 0.3);
  zoom(0.7, 1200, 300);
  assert.ok(cam.position.x > 1);
});

test('home shows everything inside the free space, for every size of it', async () => {
  const THREE = await import('three'), { fit } = await import('../src/renderer/scene/orbit.js');
  const balls = [[-6.4, 2, -1, 1.7], [6.5, 2.5, -1, 1.7], [0, 0.6, 5, 1.7], [0, 3.1, -16.5, 4.2]];
  for (const [w, h, all] of [[640, 660, 900], [1400, 860, 900], [300, 800, 900], [1100, 300, 700]]) {
    const f = all / 2 / Math.tan(33 * Math.PI / 360), v = fit(balls, new THREE.Vector3(0, 2, -1.2), new THREE.Vector3(0, 6.6, 24.4), w, h, f);
    const cam = new THREE.PerspectiveCamera(33, 1, 0.1, 500);
    cam.position.copy(v.pos); cam.lookAt(v.at); cam.updateMatrixWorld();
    let most = 0;
    for (const [x, y, z, r] of balls) { const p = new THREE.Vector3(x, y, z).applyMatrix4(cam.matrixWorldInverse); most = Math.max(most, (Math.abs(p.x) + r) * f / -p.z / (w / 2), (Math.abs(p.y) + r) * f / -p.z / (h / 2)); }
    assert.ok(most <= 1.001 && most > 0.99, `${w}x${h}: ${most}`);
  }
});
