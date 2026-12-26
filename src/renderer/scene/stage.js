import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BODY, GLOW, RGB } from '../palette.js';
import { Backdrop } from './backdrop.js';
import { Fireworks, FlowField, LANE, Pipes } from './flow.js';
import { Globe, GLOBE_POS, GLOBE_R } from './globe.js';
import { BEHIND, Disc, Mirror } from './ground.js';
import { Laptop, NIC, PARTS } from './laptop.js';
import { ANTENNA, CARD, Network, ROUTER } from './network.js';
import { Orbs } from './orbs.js';
import { bezier, branch, loop, MODES, Routes, trip } from './routes.js';
import { Stars } from './stars.js';

const lg = (v, base, span) => Math.min(1, Math.log10(1 + v / base) / span);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0), DARK = new THREE.Color(0, 0, 0);
const HOME = { pos: V(0, 8.6, 23.2), at: V(0, 2.0, -1.2) };
const PAD = V(0.15, 0.34, 1.6);
const PLACE = Object.fromEntries([...Object.entries(PARTS), ['pad', PAD]].map(([id, p]) => [id, { p, r: 0 }]));
const PART_TINT = { cpu: RGB.cpu, ram: RGB.ram, gpu: RGB.gpu, disk: RGB.read, net: RGB.down };
const RING_TINT = new THREE.Color(0.22, 0.52, 0.80);

// The three animations. room: figures per second the ring can hold before it becomes a blur, shine: brightness of tails, figs: share of solid figures, dust: grains per figure, tail: length of the light behind a figure.
const STYLE = {
  road: { look: V(1, 0, 0), figs: 1, room: 48, shine: 0.55, dust: 0, tail: 1.5, speed: 5.6, ring: 0.25, arm: 0.10, gain: 0.08, grow: 0.95 },
  galaxy: { look: V(0, 1, 0), figs: 0.22, room: 95, shine: 0.6, dust: 46, tail: 2.6, speed: 3.6, ring: 0.5, arm: 0.16, gain: 0.22, grow: 0.85 },
  circuit: { look: V(0, 0, 1), figs: 1, room: 34, shine: 0.30, dust: 0, tail: 2.2, speed: 6.4, ring: 0.36, arm: 0.17, gain: 0.05, grow: 0.8 },
};

// Particles per second for a byte rate: ten times the data is visibly more, but never a wall of light.
const flowRate = b => (b < 60 ? 0 : 2.2 * Math.pow(Math.log2(1 + b / 1200), 1.3) + 0.5);
const SIZE = { down: 0.085, up: 0.10, read: 0.075, write: 0.08, cpu: 0.16, gpu: 0.095, ram: 0.085, live: 0.09, input: 0.075 };

export class Stage {
  constructor(canvas, surface) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: false, stencil: false });
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.05;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(33, 16 / 9, 0.08, 260);
    this.camera.position.copy(HOME.pos).multiplyScalar(1.35);
    this.clock = 0;      // ambient time
    this.pEpoch = 0;     // particle clock is re-based so that floats stay precise after days of running
    this.phase = 0;      // heartbeat
    this.quality = 1;
    this.intro = 0;
    this.keys = new Set();
    this.inset = { l: 0, r: 0, b: 0, x: 0, y: 0 };

    // drag to look around, right button to slide, wheel to come closer
    const c = this.controls = new OrbitControls(this.camera, surface);
    Object.assign(c, { enableDamping: true, dampingFactor: 0.07, rotateSpeed: 0.55, panSpeed: 0.8, zoomSpeed: 0.9, zoomToCursor: true, minDistance: 0.9, maxDistance: 80, maxPolarAngle: 1.66, autoRotateSpeed: 0.55 });
    c.target.copy(HOME.at);
    c.addEventListener('start', () => { this.flight = null; this.free = true; });
    this.fly(HOME.pos, HOME.at, 2.8);

    const pm = new THREE.PMREMGenerator(r);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.scene.add(new THREE.HemisphereLight(0x9fd8ff, 0x0a1220, 0.6));
    for (const [hex, i, p] of [[0xcdeaff, 1.6, [-6, 10, 8]], [0x4fb6e0, 1.6, [3, 6, -10]]]) {
      const l = new THREE.DirectionalLight(hex, i);
      l.position.set(...p);
      this.scene.add(l);
    }

    this.back = new Backdrop();
    this.laptop = new Laptop(env);
    this.globe = new Globe();
    this.net = new Network(env);
    this.orbs = new Orbs(this.scene);
    this.stars = new Stars();
    this.routes = new Routes();
    this.flow = new FlowField(this.routes);
    this.pipes = new Pipes(this.routes);
    this.fires = new Fireworks();
    this.mirror = new Mirror();
    this.disc = new Disc();
    this.scene.add(this.back.group, this.laptop.group, this.globe.group, this.net.group, this.stars.spinner, this.pipes.mesh, this.flow.group, this.fires.mesh, this.mirror.mesh, this.disc.points);
    for (const o of [this.back.group, this.stars.spinner, this.disc.points]) o.traverse(x => x.layers.set(BEHIND));
    this.camera.layers.enable(BEHIND);
    const reflect = this.mirror.mesh.onBeforeRender; // points are measured in pixels, and the mirror image has half of them
    this.mirror.mesh.onBeforeRender = (...a) => {
      this.mirror.mesh.getReflectionCamera(a[2]).layers.set(0);
      this.flow.u.uPx.value *= 0.5;
      reflect.apply(this.mirror.mesh, a);
      this.flow.u.uPx.value *= 2;
    };
    this.mode = 'road';
    this.look = V(1, 0, 0);
    this.morph = 1;      // 0..1 while the roads bend from one animation into another
    this.chill = false;
    this.ringRow = this.routes.open('ring', 0);
    this.globe.body.userData.pick = { type: 'globe' };
    this.net.routerHit.userData.pick = { type: 'part', id: 'router' };
    this.laptop.panel.userData.pick = { type: 'part', id: 'cpu' };

    // generous invisible shapes make small things easy to point at
    this.hit = [];
    const hidden = (geo, id) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false })); m.userData.pick = { type: 'part', id }; this.hit.push(m); this.scene.add(m); return m; };
    for (const [id, w, d, h] of [['cpu', 1.8, 1.8, 0.9], ['ram', 2.1, 1.8, 0.4], ['gpu', 2.1, 1.8, 0.5], ['disk', 2.4, 1, 0.4], ['net', 1.8, 1.2, 0.8]]) hidden(new THREE.BoxGeometry(w, h, d), id).position.copy(PARTS[id]).setY(0.25 + h / 2);
    hidden(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(this.net.plugged, ...this.net.path.slice(1)), 40, 0.2, 6), 'cable');

    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.5, 0.62, 0.72));
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uIn: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse; uniform float uTime, uIn; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
        void main(){ vec2 q = vUv - .5; float r = dot(q, q);
          vec3 c = texture2D(tDiffuse, vUv).rgb;
          c *= 1. - smoothstep(.18, .75, r * 1.25) * .6;
          c += (h(gl_FragCoord.xy) - .5) * .014;                  // dither: no banding in dark gradients
          gl_FragColor = vec4(c * uIn, 1.); }`,
    });
    this.composer.addPass(this.grade);

    this.ray = new THREE.Raycaster();
    this.streams = new Map();
    this.tmp = V(0, 0, 0);
    this.tint = new THREE.Color();
    this.side = V(0, 0, 0);
    this.captions = [];
  }

  load(earth) { return this.globe.load(earth, Math.min(8, this.renderer.capabilities.getMaxAnisotropy())); }

  resize(w, h) {
    this.w = w; this.h = h;
    const pr = Math.min(window.devicePixelRatio, 1.5) * this.quality * (this.chill ? 0.75 : 1);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.flow.u.uAspect.value = w / h;
    this.px = h * pr;
    this.flow.u.uPx.value = this.disc.u.uPx.value = this.px * this.camera.projectionMatrix.elements[5] * 0.5;
    this.mirror.resize(w * pr, h * pr);
    this.reframe(true);
  }

  // Keep the middle of the scene in the middle of the space the panels leave free.
  setInsets(l, r, b) { Object.assign(this.inset, { l, r, b }); }
  reframe(now) {
    const i = this.inset, x = (i.r - i.l) / 2, y = i.b / 2;
    if (!now && Math.abs(x - i.x) + Math.abs(y - i.y) < 0.3) return;
    const k = now ? 1 : 0.12;
    i.x += (x - i.x) * k; i.y += (y - i.y) * k;
    this.camera.setViewOffset(this.w, this.h, i.x, i.y, this.w, this.h);
  }

  // ------------------------------------------------------------------ data
  set(s, screenText) {
    this.laptop.set(s);
    this.laptop.drawScreen(s.cpu.total, screenText);
    this.globe.setCountries(s.countries);
    this.net.set(s.net);
    this.back.u.uWarm.value += (Math.max(0, s.cpu.total / 100 - 0.5) * 2 - this.back.u.uWarm.value) * 0.3;
    this.stars.sync(s.stars);
    this.countriesOf = new Map(s.apps.map(a => [a.id, a.hosts.filter(h => h.cc).slice(0, 5).map(h => h.cc)]));

    const before = this.present, now = new Map(s.apps.map(a => [a.id, a]));
    this.orbs.sync(s.apps, app => {
      const [kind, power] = activity(app)[0];
      return power < 0.05 ? { act: DARK, power: 0 } : { act: RGB[kind].clone().multiplyScalar(kind === 'gpu' ? 2 : 1.2), power };
    });
    for (const e of s.story) { // a program opened or closed: a small firework in its colour
      const o = this.orbs.map.get(e.app);
      if (o && (e.type === 'open' || e.type === 'close')) this.burst(o, e.type === 'open');
    }
    if (before) for (const id of now.keys()) if (!before.has(id)) setTimeout(() => { const o = this.orbs.map.get(id); if (o) this.burst(o, true); }, 500);
    this.present = now;

    const keep = new Set();
    const add = (key, st) => {
      if (st.rate <= 0) return;
      keep.add(key);
      const old = this.streams.get(key);
      this.streams.set(key, { ...st, acc: old?.acc ?? Math.random(), grains: old?.grains ?? 0, mid: old?.mid ?? V(0, 0, 0), phase: old?.phase ?? Math.random() * 6.28, key });
    };
    const both = (key, down, up, more) => {
      add(`${key}|d`, { ...more, kind: 'down', rate: flowRate(down), power: lg(down, 2500, 3.5), dir: 1, v: down });
      add(`${key}|u`, { ...more, kind: 'up', rate: flowRate(up), power: lg(up, 2500, 3.5), dir: -1, v: up });
    };
    // 1. countries <-> router   2. router <-> network card   3. network card <-> programs
    for (const c of s.countries) both(`cc:${c.cc}`, c.down, c.up, { leg: 'cc', cc: c.cc });
    for (const c of s.net.cards) if (c.on) both(c.kind, c.down, c.up, { leg: c.kind });
    for (const a of s.apps) {
      const app = { app: a.id, leg: 'part' };
      const live = Math.min(a.live, a.down + a.up), plain = a.down + a.up > 0 ? 1 - live / (a.down + a.up) : 1;
      both(`${a.id}|n`, a.down * plain, a.up * plain, { ...app, part: 'net' });
      add(`${a.id}|l`, { ...app, part: 'net', kind: 'live', rate: flowRate(live), power: lg(live, 2500, 3), dir: 1, v: live });
      add(`${a.id}|r`, { ...app, part: 'disk', kind: 'read', rate: a.read > 1500 ? flowRate(a.read / 6) : 0, power: lg(a.read, 50000, 3), dir: 1, v: a.read });
      add(`${a.id}|w`, { ...app, part: 'disk', kind: 'write', rate: a.write > 1500 ? flowRate(a.write / 6) : 0, power: lg(a.write, 50000, 3), dir: -1, v: a.write });
      add(`${a.id}|c`, { ...app, part: 'cpu', kind: 'cpu', rate: a.cpu > 0.08 ? Math.min(42, 1 + a.cpu * 2.4) : 0, power: Math.min(1, a.cpu / 25), dir: 1, v: a.cpu });
      add(`${a.id}|g`, { ...app, part: 'gpu', kind: 'gpu', rate: a.gpu > 0.4 ? Math.min(24, 0.9 + a.gpu * 0.6) : 0, power: Math.min(1, a.gpu / 50), dir: 1, v: a.gpu });
      const m = a.ramDelta;
      add(`${a.id}|m`, { ...app, part: 'ram', kind: 'ram', rate: Math.abs(m) > 200000 ? Math.min(9, flowRate(Math.abs(m) / 60)) : 0, power: lg(Math.abs(m), 400000, 2.6), dir: m > 0 ? 1 : -1, v: m });
      add(`${a.id}|i`, { ...app, part: 'pad', kind: 'input', rate: a.fg && s.input ? 7 : 0, power: 0.45, dir: 1, v: 1 });
    }
    for (const k of this.streams.keys()) if (!keep.has(k)) { this.streams.delete(k); this.routes.close(k, this.clock); }
    this.measure(s);

    // the strongest streams get a caption that says what they are; one per program
    const used = new Map();
    this.captions = [...this.streams.values()].filter(st => st.app && st.power > 0.07).sort((x, y) => y.power - x.power)
      .filter(st => { const n = used.get(st.app) ?? 0; used.set(st.app, n + 1); return n < 1; }).slice(0, 6);
  }

  // How busy every branch is: the strongest stream decides its colour.
  measure(s) {
    const busy = this.busy = new Map();
    this.total = 0;
    const note = (key, st) => { const b = busy.get(key); if (!b) busy.set(key, { power: st.power, kind: st.kind }); else { if (st.power > b.power) b.kind = st.kind; b.power = Math.min(1, Math.max(b.power, st.power) + 0.15 * Math.min(b.power, st.power)); } };
    for (const st of this.streams.values()) {
      if (st.leg === 'cc') note(`cc:${st.cc}`, st);
      if (st.leg !== 'part') continue;
      const part = st.part === 'pad' ? 'cpu' : st.part;
      note(st.dir > 0 ? `to:${st.app}` : `of:${st.app}`, st);
      note(st.dir > 0 ? `of:${part}` : `to:${part}`, st);
      note('ring', st);
      this.total += st.rate;
    }
    this.ccs = s.countries.map(c => c.cc);
  }

  burst(orb, out) { this.fires.burst(orb.group.position, orb.color, this.clock - this.pEpoch, out); }

  setChill(on) {
    if (on === this.chill) return;
    this.chill = on;
    this.mirror.mesh.visible = !on;
    this.disc.points.geometry.setDrawRange(0, on ? this.disc.count * 0.4 : this.disc.count);
    if (this.w) this.resize(this.w, this.h);
  }

  // Another animation: every road bends from its old shape into the new one.
  setMode(mode) {
    if (!MODES.includes(mode) || mode === this.mode) return;
    this.mode = mode;
    for (const r of this.routes.rows.values()) this.routes.freeze(r);
    this.morph = 0;
  }

  // Curve between a country and the router (or a chosen program).
  arc(cc, end) {
    const p0 = V(0, 0, 0), away = this.globe.anchor(cc, p0).clone().sub(GLOBE_POS).normalize(), d = p0.distanceTo(end);
    return bezier(p0, p0.clone().addScaledVector(away, 1.2 + d * 0.22), end.clone().addScaledVector(UP, 1.2 + d * 0.2), end, 40);
  }

  // Finds the row of a road and draws its shape again when its ends have moved or the animation has changed.
  road(key, stamp, make) {
    const r = this.routes.open(key, this.clock);
    if (!r) return null;
    if (r.stamp !== stamp) { const fresh = r.stamp === null; r.stamp = stamp; this.routes.shape(r, make()); if (fresh) r.from = null; this.routes.write(r, this.bend); }
    else if (this.morph < 1) this.routes.write(r, this.bend);
    return r;
  }
  roadOf(st, orb) {
    const m = this.mode;
    if (st.leg === 'part') {
      const a = PLACE[st.part], b = orb.place;
      return this.road(st.key, `${m}${orb.moved}`, () => (st.dir > 0 ? trip(m, a, b) : trip(m, b, a)));
    }
    const way = pts => (st.dir > 0 ? pts : pts.reverse());
    if (st.leg === 'cc') return this.road(st.key, this.slowTick, () => way(this.arc(st.cc, ANTENNA)));
    if (st.leg === 'cable') return this.road(st.key, this.slowTick, () => { const p = this.net.path; return way(bezier(p[3], p[2], p[1], p[0], 60)); });
    return this.road(st.key, 'wifi', () => way(bezier(ANTENNA, ANTENNA.clone().lerp(CARD, 0.33).addScaledVector(UP, 0.5), ANTENNA.clone().lerp(CARD, 0.66).addScaledVector(UP, 0.4), CARD)));
  }

  // Send figures and dust along a road.
  emit(st, r, pt, dt, dim) {
    const S = STYLE[this.mode], air = st.leg !== 'part', wire = st.leg === 'cable', c = GLOW[st.kind], calm = this.chill ? 0.55 : 1, k = LANE[st.kind];
    const go = dt * this.intro * (dim < 1 ? 0.4 : 1) * calm * (air ? 1 : Math.min(1, S.room / this.total)), speed = (air ? 7 : S.speed) * (0.85 + st.power * 0.35);
    st.acc += st.rate * go * (air ? Math.max(0.5, S.figs) : S.figs);
    while (st.acc >= 1) {
      st.acc--;
      const start = pt + Math.random() * dt, dur = Math.max(0.7, r.len / (speed * (0.93 + Math.random() * 0.14))), seed = Math.random();
      const size = SIZE[st.kind] * (0.8 + Math.random() * 0.4 + st.power * 0.3) * (air ? 0.8 : S.grow);
      let x = 0, y = 0, spread = 0;
      if (st.leg === 'cc') spread = 0.10;
      else if (st.leg === 'wifi') spread = 0.4;
      else if (!air && this.mode === 'road') { x = Math.cos(k * 0.7) * 0.10; y = Math.sin(k * 0.7) * 0.10; spread = 0.05; }
      else if (!air && this.mode === 'galaxy') spread = 0.34;
      else if (!air) { x = (k - 4) * 0.058; y = 0.075; }
      this.flow.kinds[st.kind].spawn(r.row, c, start, dur, size, seed, x, y, spread, 0);
      if (!wire) this.flow.tails.spawn(r.row, this.tint.copy(c).multiplyScalar(air ? 0.8 : S.shine), start, dur, size * (st.kind === 'down' ? 1.15 : 0.8) * (air ? -1 : 1), seed, x, y, spread, S.tail * (st.kind === 'down' ? 1.35 : 1) * (0.7 + st.power * 0.6));
    }
    if (!S.dust || wire || st.leg === 'wifi') return;
    st.grains += st.rate * S.dust * go * (this.chill ? 0.5 : 1);
    for (; st.grains >= 1; st.grains--) {
      const a = Math.random() * 6.2832, d = Math.sqrt(-2 * Math.log(1 - Math.random() * 0.98)) * 0.5; // thick in the middle, thin at the edge
      this.flow.dust.spawn(r.row, c, pt + Math.random() * dt, r.len / (speed * (0.75 + Math.random() * 0.5)), 0.022 + 0.05 * Math.random() ** 5, Math.random(), Math.cos(a) * d, Math.sin(a) * d, (air ? 0.16 : 0.22) + st.power * 0.34, st.phase + Math.floor(Math.random() * 3) * 0.5);
    }
  }

  drawPipes(dt, selected) {
    const S = STYLE[this.mode], m = this.mode, P = this.pipes, ease = Math.min(1, dt * 3), size = STYLE[m];
    const pipe = (key, id, stamp, make, glass, mine, air) => {
      const r = this.road(key, stamp, make);
      if (!r) return;
      const b = this.busy?.get(id);
      r.power = (r.power ?? 0) + ((b?.power ?? 0) - (r.power ?? 0)) * ease;
      r.light ??= new THREE.Color(0.2, 0.4, 0.5);
      if (b) r.light.lerp(GLOW[b.kind], ease);
      r.radius = (r.radius ?? 0) + ((air ? 0.045 + r.power * 0.06 : size.arm + r.power * size.gain) - (r.radius ?? 0)) * ease;
      this.shade(r, selected && !mine ? 0.3 : 1, dt);
      P.add(r.row, r.radius, r.power * this.intro, air ? 7 : S.speed, glass, r.light, air ? 1 : 0);
    };
    P.begin();
    for (const [id, o] of this.orbs.map) {
      if (o.leaving) { for (const k of ['to:', 'of:']) if (this.routes.rows.has(k + id)) this.routes.close(k + id, this.clock); continue; }
      pipe(`to:${id}`, `to:${id}`, `${m}${o.moved}`, () => branch(m, o.place, false).pts, o.color, selected === id);
      pipe(`of:${id}`, `of:${id}`, `${m}${o.moved}`, () => branch(m, o.place, true).pts, o.color, selected === id);
    }
    for (const id in PARTS) {
      pipe(`to:${id}`, `to:${id}`, m, () => branch(m, PLACE[id], false).pts, PART_TINT[id], true);
      pipe(`of:${id}`, `of:${id}`, m, () => branch(m, PLACE[id], true).pts, PART_TINT[id], true);
    }
    for (const cc of this.ccs ?? []) pipe(`p:${cc}`, `cc:${cc}`, this.slowTick, () => this.arc(cc, ANTENNA), RING_TINT, false, true);
    for (const k of this.routes.rows.keys()) if (k.startsWith('p:') && !this.ccs.includes(k.slice(2))) this.routes.close(k, this.clock);

    // the ring road carries everything
    const ring = this.road('ring', m, () => loop(m)), b = this.busy?.get('ring');
    ring.power = (ring.power ?? 0) + ((b ? 0.35 + b.power * 0.45 : 0.1) - (ring.power ?? 0)) * ease;
    ring.radius = (ring.radius ?? 0) + (size.ring - (ring.radius ?? 0)) * ease;
    P.add(ring.row, ring.radius, ring.power * this.intro, S.speed, RING_TINT, RING_TINT, 0, 1);

    // a chosen program shows its own countries
    const orb = selected && this.orbs.map.get(selected), want = new Set(orb && !orb.leaving ? this.countriesOf.get(selected) : []);
    for (const cc of want) {
      const r = this.road(`sel:${cc}`, `${selected}${this.slowTick}`, () => this.arc(cc, orb.group.position.clone()));
      if (r) P.add(r.row, 0.06, 0.9, 6, orb.color, BODY[orb.app.kindId] ?? BODY.app, 1);
    }
    for (const k of this.routes.rows.keys()) if (k.startsWith('sel:') && !want.has(k.slice(4))) this.routes.close(k, this.clock);
    P.end();
  }
  shade(r, to, dt) {
    if (Math.abs(r.dim - to) < 0.004) return;
    r.dim += (to - r.dim) * Math.min(1, dt * 6);
    this.routes.meta(r);
  }

  // ------------------------------------------------------------------ camera
  fly(pos, at, dur = 1.3) { this.flight = { t: 0, dur, p0: this.camera.position.clone(), a0: this.controls.target.clone(), p1: pos.clone(), a1: at.clone() }; }
  home() { this.free = false; this.sway = 0; this.fly(HOME.pos.clone().multiplyScalar(Math.max(1, 1.72 / this.camera.aspect)), HOME.at); }

  // Fly up to a thing; after that, dragging circles around it.
  focus(sel) {
    if (!sel) return;
    let at, dir, dist;
    if (sel.type === 'app') {
      const o = this.orbs.map.get(sel.id);
      if (!o) return;
      at = o.pos.clone(); dist = 4.2 + o.r * 3;
      dir = V(Math.sign(at.x) * 0.45, 0.32, Math.max(0.5, at.z * 0.15) + 0.5);
    } else if (sel.type === 'globe') { at = GLOBE_POS.clone(); dist = GLOBE_R * 3.1; dir = V(0.12, 0.30, 1); }
    else if (sel.id === 'router') { at = ROUTER.clone().setY(0.7); dist = 6.5; dir = V(0.35, 0.45, 1); }
    else if (sel.id === 'cable') { at = V(4.9, 0.3, -1.1); dist = 10.5; dir = V(1, 0.55, 0.3); } // from outside, so no figure stands in front
    else { at = PARTS[sel.id].clone(); dist = sel.id === 'net' ? 6 : 5; dir = V(at.x * 0.12, 0.85, 1); }
    this.free = true;
    this.fly(at.clone().addScaledVector(dir.normalize(), dist), at);
  }

  steer(dt) {
    const c = this.controls, cam = this.camera;
    if (this.flight) {
      const f = this.flight;
      f.t = Math.min(1, f.t + dt / f.dur);
      const e = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2;
      cam.position.lerpVectors(f.p0, f.p1, e);
      c.target.lerpVectors(f.a0, f.a1, e);
      if (f.t === 1) this.flight = null;
    } else if (!this.free && !c.autoRotate) { // at the home view the camera breathes a little
      const was = this.sway ?? 0, angle = t => 0.13 * Math.sin(t * 0.11);
      this.sway = was + dt;
      cam.position.sub(c.target).applyAxisAngle(UP, angle(this.sway) - angle(was)).add(c.target);
    }
    if (this.keys.size) {
      const k = n => (this.keys.has(n) ? 1 : 0), speed = dt * Math.max(2.5, cam.position.distanceTo(c.target) * 0.7);
      const f = this.side.copy(c.target).sub(cam.position).setY(0).normalize(), r = this.tmp.copy(f).cross(UP);
      const move = V(0, 0, 0).addScaledVector(f, k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown')).addScaledVector(r, k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft')).addScaledVector(UP, k('KeyE') - k('KeyQ'));
      if (move.lengthSq()) { move.multiplyScalar(speed); cam.position.add(move); c.target.add(move); this.flight = null; this.free = true; }
    }
    c.target.clampLength(0, 45);
    c.update(dt);
    if (cam.position.y < 0.25) cam.position.y = 0.25; // never below the floor
    cam.updateMatrixWorld();
  }

  // ------------------------------------------------------------------ frame
  frame(dt, selected) {
    this.clock += dt;
    const t = this.clock, load = this.laptop.v.cpu;
    this.phase += dt * (0.62 + load * 1.25);
    if (t - this.pEpoch > 900) { this.flow.rebase(t - this.pEpoch); this.pEpoch = t; this.fires.life.array.fill(-1e6); this.fires.life.needsUpdate = true; }
    const pt = t - this.pEpoch;
    this.intro = Math.min(1, this.intro + dt / 2.4);
    this.grade.uniforms.uIn.value = Math.min(1, this.intro * 1.6);
    this.grade.uniforms.uTime.value = t % 10;
    this.reframe(false);
    this.steer(dt);

    const b = this.back.u;
    b.uTime.value = t; b.uBeat.value = this.phase % 1; b.uLoad.value = load;
    this.laptop.update(t, dt, this.phase);
    this.globe.update(t, dt);
    this.net.update(t, dt);
    this.stars.update(t, dt, this.px);
    this.orbs.update(t, dt, this.camera, selected);

    // the look of the scene slides from one animation to the other
    this.morph = Math.min(1, this.morph + dt / 1.5);
    this.bend = this.morph * this.morph * (3 - 2 * this.morph);
    this.look.lerp(STYLE[this.mode].look, Math.min(1, dt * 3.2));
    this.pipes.u.uLook.value.copy(this.look);
    b.uLook.value.copy(this.look);
    this.disc.u.uIn.value = this.look.y;
    this.disc.points.visible = this.look.y > 0.01;
    this.orbs.beam.value = this.look.z;
    this.flow.u.uWall.value = this.look.z;
    this.stars.spinner.visible = this.look.y < 0.9;

    this.slowTick = Math.floor(t * 8); // the Earth turns slowly: its roads are measured again eight times a second
    for (const o of this.orbs.map.values()) {
      const p = o.place ??= { p: V(0, -99, 0), r: 0, orb: true };
      if (p.p.distanceToSquared(o.pos) > 0.0006 || Math.abs(p.r - o.r) > 0.03) { p.p.copy(o.pos); p.r = o.r; o.moved = (o.moved ?? 0) + 1; }
    }
    this.drawPipes(dt, selected);
    for (const st of this.streams.values()) {
      const orb = st.app ? this.orbs.map.get(st.app) : null;
      if (st.app && (!orb || orb.leaving)) continue;
      const r = this.roadOf(st, orb), dim = selected && selected !== st.app ? 0.22 : 1;
      if (!r) continue;
      this.shade(r, dim, dt);
      if (st.app) this.routes.at(r, st.dir > 0 ? 1 - 1.5 / r.len : 1.5 / r.len, st.mid);
      this.emit(st, r, pt, dt, dim);
    }
    this.pipes.u.uTime.value = this.disc.u.uTime.value = t;
    this.flow.u.uTime.value = this.fires.u.uTime.value = pt;
    this.flow.flush();
    this.composer.render(dt);
  }

  // ------------------------------------------------------------------ pointing and labels
  pick(x, y) {
    this.ray.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.camera);
    const balls = [...this.orbs.map.values()].filter(o => !o.leaving).map(o => o.ball);
    const hit = this.ray.intersectObjects([...balls, ...this.hit, this.laptop.panel, this.net.routerHit, this.globe.body], false)[0];
    if (hit) return hit.object.userData.pick;
    const star = this.stars.pick(x, y, this.camera, this.w, this.h);
    return star ? { type: 'star', ...star } : null;
  }

  // screen position, or null when the point is behind the viewer, off screen, or hidden by the lid or the Earth
  screen(p, onGlobe) {
    const v = (this.sv ??= V(0, 0, 0)).copy(p).project(this.camera);
    if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) return null;
    const x = (v.x * 0.5 + 0.5) * this.w, y = (0.5 - v.y * 0.5) * this.h;
    const cam = this.camera.position, ray = this.lr ??= new THREE.Ray(), d = cam.distanceTo(p);
    ray.origin.copy(cam); ray.direction.copy(p).sub(cam).normalize();
    this.sph ??= new THREE.Sphere(GLOBE_POS, GLOBE_R * 0.99);
    const g = ray.intersectSphere(this.sph, this.tmp);
    if (g && g.distanceTo(cam) < d - (onGlobe ? 0.25 : 0.05)) return null;
    this.inv ??= new THREE.Matrix4();
    this.inv.copy(this.laptop.lid.matrixWorld).invert();
    ray.applyMatrix4(this.inv);
    const l = ray.intersectBox(this.laptop.lidBox, this.tmp);
    if (l && l.distanceTo(ray.origin) < d - 0.15) return null;
    return [x, y, d];
  }

  labelPoint(id) { // where the name of a part floats
    const at = { cpu: [0, 0.05, 1.12], ram: [0, 0.05, 1.08], gpu: [0, 0.05, 1.05], disk: [0, 0.05, 0.6], net: [0, 0.05, 0.78] }[id];
    this.lp ??= V(0, 0, 0);
    if (at) return this.lp.copy(PARTS[id]).add(this.tmp.set(...at));
    if (id === 'router') return this.lp.copy(ROUTER).setY(0.15).add(this.tmp.set(0.35, 0, 1.0));
    if (id === 'wifi') return this.lp.lerpVectors(ANTENNA, CARD, 0.36).add(this.tmp.set(0.2, 0.9, 0));
    return this.lp.set(6.05, 0.1, 0.4);
  }
  pixels(r, at) { return r * this.camera.projectionMatrix.elements[5] * this.h * 0.5 / this.camera.position.distanceTo(at); }
}

// What a program is doing right now, strongest first. Each entry: [kind, 0..1]
export function activity(a) {
  return [
    ['down', lg(a.down, 3000, 3)], ['up', lg(a.up, 3000, 3)], ['read', lg(a.read, 100000, 2.6)], ['write', lg(a.write, 100000, 2.6)],
    ['cpu', Math.min(1, a.cpu / 20)], ['gpu', Math.min(1, a.gpu / 40)], ['ram', lg(Math.abs(a.ramDelta), 2e6, 2.4)],
  ].sort((x, y) => y[1] - x[1]);
}
export { NIC };
