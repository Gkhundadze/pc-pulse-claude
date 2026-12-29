import * as THREE from 'three';
import { MAC } from '../i18n.js';
import { MacPicture, Picture } from './picture.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLOW, RGB } from '../palette.js';
import { Backdrop } from './backdrop.js';
import { Fireworks, FlowField, LANE, Pipes } from './flow.js';
import { Globe, GLOBE_POS, GLOBE_R, isSatelliteOrg } from './globe.js';
import { GpuStress } from '../stressGpu.js';
import { LID } from './air.js';
import { BEHIND, Disc, Mirror } from './ground.js';
import { Glide } from '../glide.js';
import { fit, LOW, Orbit } from './orbit.js';
import { BITS, Laptop, LINES, NIC, PARTS } from './laptop.js';
import { HITS, MacBook, NAMES, useMac } from './m3.js';
import { D, Pcb, SPOTS, W, Y } from './pcb.js';
import { CARD } from './lines.js';
import { Network, ROUTER } from './network.js';
import { Orbs } from './orbs.js';
import { bezier, branch, loop, MODES, Routes, trip } from './routes.js';
import { Stars } from './stars.js';
import { Threads } from './threads.js';

const lg = (v, base, span) => Math.min(1, Math.log10(1 + v / base) / span);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0), DARK = new THREE.Color(0, 0, 0);
const HOME = { pos: V(0, 8.6, 23.2), at: V(0, 2.0, -1.2) };
const STEEP = 0.21; // radians
const FRAME = [[-6.4, 3.8, -4.4, 1.5], [6.4, 4.3, -4.6, 1.5], [-6.4, 2.2, -1.2, 1.7], [6.5, 2.5, -1.2, 1.7], [-5.7, 1.1, 1.9, 1.7], [5.7, 1.1, 1.9, 1.7], [-3.4, 0.6, 4.3, 1.7], [3.4, 0.6, 4.3, 1.7], [0, 0.6, 5.1, 1.7], [...GLOBE_POS.toArray(), GLOBE_R]]; // what the home view shows: all seats with their names, and the Earth
const HELD = { turn: [0, 3], slide: [2] }; // states of the camera controls: mouse and one finger, right button
const PAD = V(0.15, 0.34, 1.6);
const PLACE = Object.fromEntries([...Object.entries(PARTS), ['pad', PAD]].map(([id, p]) => [id, { p: id === 'net' ? CARD.at : p, r: 0 }]));
const PART_TINT = { cpu: RGB.cpu, ram: RGB.ram, gpu: RGB.gpu, disk: RGB.read, net: RGB.down };
const RING_TINT = new THREE.Color(0.22, 0.52, 0.80);

// The three animations. room: figures per second the ring can hold before it becomes a blur, shine: brightness of tails, figs: share of solid figures, dust: grains per figure, tail: length of the light behind a figure.
const STYLE = {
  road: { look: V(1, 0, 0), figs: 1, room: 48, shine: 0.55, dust: 0, tail: 1.5, speed: 5.6, ring: 0.32, arm: 0.10, gain: 0.08, grow: 0.95 },
  galaxy: { look: V(0, 1, 0), figs: 0.22, room: 95, shine: 0.6, dust: 46, tail: 2.6, speed: 3.6, ring: 0.5, arm: 0.16, gain: 0.22, grow: 0.85 },
  circuit: { look: V(0, 0, 1), figs: 1, room: 34, shine: 0.30, dust: 0, tail: 2.2, speed: 6.4, ring: 0.44, arm: 0.17, gain: 0.05, grow: 0.8 },
};

// Particles per second for a byte rate: ten times the data is visibly more, but never a wall of light.
const flowRate = b => (b < 60 ? 0 : 2.2 * Math.pow(Math.log2(1 + b / 1200), 1.3) + 0.5);
const SIZE = { read: 0.075, write: 0.08, cpu: 0.16, gpu: 0.095, ram: 0.085, input: 0.075 };

// How thick the thread of energy is: it grows with the watts, and one watt is seen well next to the five of a resting MacBook.
export const thick = w => 0.010 + 0.034 * Math.sqrt(Math.min(20, Math.max(0, w)));
const REST = '~'; // the part of the energy that no program explains: the screen and everything else

export class Stage {
  constructor(canvas, surface, mac) {
    if (MAC) {
      useMac(PAD, mac);
      if (SPOTS.battery) PLACE.battery = { p: V(SPOTS.fan ? -1.68 : -2.12, 0.36, SPOTS.battery[1]), r: 0 };
      for (const id of ['mains', 'magsafe', 'usb1', 'usb2']) if (SPOTS[id]) PLACE[id] = { p: V(SPOTS[id][0], 0.36, SPOTS[id][1]), r: 0 };
    }
    this.energy = new Map();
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
    const c = this.controls = new Orbit(this.camera, surface);
    Object.assign(c, { enableDamping: false, rotateSpeed: 0.55, panSpeed: 1, zoomSpeed: 0.9, zoomToCursor: true, minDistance: 0.9, maxDistance: 80, autoRotateSpeed: 0.55 });
    c.target.copy(HOME.at);
    c.addEventListener('start', () => { this.flight = null; this.free = true; this.glide.stop(); });
    // The scene goes exactly with the hand and stops with it; only a release in the middle of a movement runs on for a moment.
    this.glide = new Glide();
    let at = null;
    surface.addEventListener('pointerdown', e => { if (e.isPrimary) at = [e.clientX, e.clientY]; });
    surface.addEventListener('pointermove', e => {
      if (!at || !e.isPrimary) return;
      if (HELD.turn.includes(c.state) || HELD.slide.includes(c.state)) this.glide.move(e.clientX - at[0], e.clientY - at[1], performance.now());
      at = [e.clientX, e.clientY];
    });
    c.addEventListener('end', () => { if (!at || c.state === -1) return; at = null; this.gliding = HELD.slide.includes(c.state); this.glide.release(performance.now()); });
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
    this.laptop = MAC ? new MacBook(env, mac) : new Laptop(env);
    this.globe = new Globe();
    this.gpuStress = new GpuStress();
    this.satTest = false;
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
    this.threads = new Threads(this);
    const hidden = (geo, id) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false })); m.userData.pick = { type: 'part', id }; this.hit.push(m); this.scene.add(m); return m; };
    if (MAC) for (const [id, [x, z, w, d], h] of HITS) hidden(new THREE.BoxGeometry(w, h, d), id).position.set(x, Y + h / 2, z);
    else for (const [id, w, d, h] of [['cpu', 1.8, 1.8, 0.9], ['ram', 2.1, 1.8, 0.4], ['gpu', 0.96, 1.6, 0.4], ['disk', 2.4, 1, 0.4], ['net', 1.9, 1.0, 0.7]]) hidden(new THREE.BoxGeometry(w, h, d), id).position.copy(PARTS[id]).setY(0.25 + h / 2);
    for (const [id, [h, of]] of Object.entries(BITS)) { const [x, z, w, d] = SPOTS[id], m = hidden(new THREE.BoxGeometry(w, h, d), id); m.position.set(x, Y + h / 2, z); m.userData.pick = { type: 'bit', id, of }; }
    this.cableHit = hidden(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(this.net.plugged, ...this.net.path.slice(1)), 40, 0.2, 6), 'cable');
    this.threads.hubs.isp.group.add(hidden(new THREE.BoxGeometry(2, 1.3, 1), 'provider'));

    this.picture = MAC ? new MacPicture(r, this.scene, this.camera, this.mirror) : new Picture(r, this.scene, this.camera);

    this.ray = new THREE.Raycaster();
    this.streams = new Map();
    this.tmp = V(0, 0, 0);
    this.tint = new THREE.Color();
    this.side = V(0, 0, 0);
    this.captions = [];
  }

  load(earth) { return this.globe.load(earth, Math.min(8, this.renderer.capabilities.getMaxAnisotropy())); }

  resize(w, h) {
    const same = w === this.w && h === this.h;
    this.w = w; this.h = h;
    const pr = Math.min(window.devicePixelRatio, MAC ? 1.3 : 1.5) * this.quality * (this.chill ? 0.75 : 1);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.picture.resize(w, h, pr);
    this.camera.aspect = w / h;
    this.flow.u.uAspect.value = w / h;
    this.px = h * pr;
    this.flow.u.uPx.value = this.disc.u.uPx.value = this.px * this.camera.projectionMatrix.elements[5] * 0.5;
    this.mirror.resize(w * pr, h * pr);
    this.reframe(true);
    if (!same) this.settle();
  }

  // Keep the middle of the scene in the middle of the space the panels leave free.
  setInsets(l, r, b) {
    const i = this.inset, same = Math.abs(l - i.l) + Math.abs(r - i.r) + Math.abs(b - i.b) < 1;
    Object.assign(i, { l, r, b });
    if (!same) this.settle();
  }
  // The home view depends on the free space. When that changes, the camera that stands at home goes to the new one.
  settle() {
    if (!this.w) return;
    const i = this.inset, w = Math.max(240, this.w - i.l - i.r - 72), h = Math.max(200, this.h - i.b - 40);
    const dir = V(0, 0, 0).copy(HOME.pos).sub(HOME.at);
    if (MAC) { const s = new THREE.Spherical().setFromVector3(dir); s.phi -= STEEP * THREE.MathUtils.clamp((1.9 - w / h) / 0.8, 0, 1); dir.setFromSpherical(s); } // in a narrow space a look from higher up keeps the figures apart
    this.controls.home = fit(FRAME, HOME.at, dir, w, h, this.h / 2 / Math.tan(this.camera.fov * Math.PI / 360));
    if (!this.free && !this.controls.autoRotate) this.home(this.clock < 2 ? 2.8 : 1.25);
  }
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
    this.laptop.drawScreen(s.cpu.total, screenText, s);
    this.globe.setPlaces(s.places, s.provider.at);
    const satLive = this.satTest || isSatelliteOrg(s.provider?.name) || s.apps.some(a => a.hosts?.some(h => isSatelliteOrg(h.org)));
    this.globe.setSatelliteTraffic(satLive);
    if (this.laptop.adapter) this.net.plugged.z = SPOTS[this.laptop.adapter][1];
    this.net.set(s.net);
    this.back.u.uWarm.value += (Math.max(0, s.cpu.total / 100 - 0.5) * 2 - this.back.u.uWarm.value) * 0.3;
    this.stars.sync(s.stars);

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
    for (const a of s.apps) {
      const app = { app: a.id };
      add(`${a.id}|r`, { ...app, part: 'disk', kind: 'read', rate: a.read > 1500 ? flowRate(a.read / 6) : 0, power: lg(a.read, 50000, 3), dir: 1, v: a.read });
      add(`${a.id}|w`, { ...app, part: 'disk', kind: 'write', rate: a.write > 1500 ? flowRate(a.write / 6) : 0, power: lg(a.write, 50000, 3), dir: -1, v: a.write });
      add(`${a.id}|c`, { ...app, part: 'cpu', kind: 'cpu', rate: a.cpu > 0.08 ? Math.min(42, 1 + a.cpu * 2.4) : 0, power: Math.min(1, a.cpu / 25), dir: 1, v: a.cpu });
      add(`${a.id}|g`, { ...app, part: 'gpu', kind: 'gpu', rate: a.gpu > 0.4 ? Math.min(24, 0.9 + a.gpu * 0.6) : 0, power: Math.min(1, a.gpu / 50), dir: 1, v: a.gpu });
      const m = a.ramDelta;
      add(`${a.id}|m`, { ...app, part: 'ram', kind: 'ram', rate: Math.abs(m) > 200000 ? Math.min(9, flowRate(Math.abs(m) / 60)) : 0, power: lg(Math.abs(m), 400000, 2.6), dir: m > 0 ? 1 : -1, v: m });
      add(`${a.id}|i`, { ...app, part: 'pad', kind: 'input', rate: a.fg && s.input ? 7 : 0, power: 0.45, dir: 1, v: 1 });
    }
    for (const k of this.streams.keys()) if (!keep.has(k)) { this.streams.delete(k); this.routes.close(k, this.clock); }
    this.setEnergy(s);
    this.threads.set(s, flowRate); // everything that goes to the internet has its own lines
    this.measure();

    // the strongest streams get a caption that says what they are; one per program
    const used = new Map();
    this.captions = [...this.streams.values(), ...this.threads.captions].filter(st => st.power > 0.07).sort((x, y) => y.power - x.power)
      .filter(st => { const n = used.get(st.app) ?? 0; used.set(st.app, n + 1); return n < 1; }).slice(0, 6);
  }

  // Energy flows from the battery, or from the socket of the charger, to the programs. The rest goes to the screen.
  setEnergy(s) {
    const e = MAC ? s.energy : null, keep = new Set();
    this.source = e ? [e.source, 'mains', 'magsafe', 'usb1'].find(id => PLACE[id]) : null;
    if (e) {
      const of = new Map(e.apps.map(a => [a.id, a.watts]));
      for (const [id, watts, lane] of [...s.apps.map(a => [a.id, of.get(a.id) ?? 0, a.slot - 4]), [REST, e.rest, 0]]) {
        if (watts < 0.02) continue;
        const key = `${this.source}|e:${id}`, old = this.energy.get(key);
        keep.add(key);
        this.energy.set(key, { app: id, lane, watts, thick: old?.thick ?? 0, acc: old?.acc ?? Math.random() });
      }
    }
    for (const k of this.energy.keys()) if (!keep.has(k)) { this.energy.delete(k); this.routes.close(k, this.clock); }
  }

  drawEnergy(pt, dt, selected) {
    const S = STYLE[this.mode], m = this.mode, from = PLACE[this.source], y = m === 'circuit' ? 0.15 : -0.16, speed = S.speed * 0.6;
    for (const [key, e] of this.energy) {
      const rest = e.app === REST, orb = rest ? null : this.orbs.map.get(e.app);
      if (!rest && (!orb?.place || orb.leaving)) continue;
      const r = rest ? this.road(key, '', () => this.wayToScreen(from.p)) : this.road(key, `${m}${orb.moved}`, () => trip(m, from, orb.place));
      if (!r) continue;
      this.shade(r, selected && selected !== e.app ? 0.22 : 1, dt);
      e.thick += (thick(e.watts) - e.thick) * Math.min(1, dt * 3);
      const x = e.lane * 0.045;
      this.pipes.add(r.row, e.thick, 0.55 * this.intro, speed, GLOW.energy, GLOW.energy, 2, 0, x, rest ? 0 : y);
      e.acc += dt * this.intro * (this.chill ? 0.55 : 1) * Math.min(3, 0.35 + 0.8 * Math.sqrt(e.watts));
      for (; e.acc >= 1; e.acc--) this.flow.kinds.energy.spawn(r.row, GLOW.energy, pt, r.len / speed, 0.055 + e.thick * 0.9, Math.random(), x, rest ? 0 : y, 0, 0);
    }
  }
  wayToScreen(p) {
    const box = this.laptop.box, to = box ? box.position.clone().add(V(-0.5, 0.45, 0.3)) : V(-LID.w / 2 + 0.73, LID.y + 0.45, LID.z - 0.06); // a mini and a Studio do not feed their screen
    return bezier(p.clone(), V(-3.35, 1.05, p.z - 0.5), V(-3.35, 1.05, -1.5), to);
  }
  energyPoint(id) {
    if (id === 'battery') return SPOTS.battery ? this.tmp.set(0, Y + 0.05, SPOTS.battery[1] - 0.1) : null;
    if (id === 'system') return SPOTS.pmic ? this.tmp.set(SPOTS.pmic[0], Y + 0.2, SPOTS.pmic[1]) : null;
    const p = PLACE[this.source]?.p;
    if (!p) return null;
    if (id === 'charger') return this.source === 'battery' ? null : this.tmp.copy(p).add(V(0, 0.2, 0));
    const r = this.routes.rows.get(`${this.source}|e:${REST}`);
    return r ? this.routes.at(r, 0.62, this.tmp) : null;
  }

  // How busy every branch is: the strongest stream decides its colour.
  measure() {
    const busy = this.busy = new Map();
    this.total = 0;
    const note = (key, power, light) => { const b = busy.get(key); if (!b) busy.set(key, { power, light }); else { if (power > b.power) b.light = light; b.power = Math.min(1, Math.max(b.power, power) + 0.15 * Math.min(b.power, power)); } };
    for (const st of this.streams.values()) {
      const out = st.dir < 0, light = GLOW[st.kind];
      note(`${out ? 'of' : 'to'}:${st.app}`, st.power, light); note(`${out ? 'to' : 'of'}:${st.part === 'pad' ? 'cpu' : st.part}`, st.power, light); note('ring', st.power, light);
      this.total += st.rate;
    } // the internet is not counted here: it shines in the lines of the programs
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
  setFinish(id) { this.laptop.setFinish?.(id); }
  setName(text) { this.laptop.setName?.(text); } // on the back of the Mac
  setMode(mode) {
    if (!MODES.includes(mode) || mode === this.mode) return;
    this.mode = mode;
    const c = this.controls, y = (this.flight?.p1 ?? this.camera.position).y;
    c.floor = mode === 'galaxy' ? null : LOW; // among the stars there is no floor
    if (c.floor !== null && y < LOW) { // the floor comes back: the camera rises above it
      const at = c.target.clone().setY(Math.max(0.5, c.target.y)), s = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(c.target));
      s.phi = Math.min(s.phi, 1.3);
      this.fly(at.clone().add(V(0, 0, 0).setFromSpherical(s)), at);
    }
    for (const r of this.routes.rows.values()) this.routes.freeze(r);
    this.morph = 0;
  }

  // Finds the row of a road and draws its shape again when its ends have moved or the animation has changed.
  road(key, stamp, make, globe = false) {
    const r = this.routes.open(key, this.clock);
    if (!r) return null;
    r.globe = globe;
    if (r.stamp !== stamp) { const fresh = r.stamp === null; r.stamp = stamp; this.routes.shape(r, make(r)); if (fresh) r.from = null; this.routes.write(r, this.bend); }
    else if (this.morph < 1) this.routes.write(r, this.bend);
    return r;
  }
  roadOf(st, orb) {
    const m = this.mode, a = PLACE[st.part], b = orb.place;
    return this.road(st.key, `${m}${orb.moved}`, () => (st.dir > 0 ? trip(m, a, b) : trip(m, b, a)));
  }

  // Send figures and dust along a road.
  emit(st, r, pt, dt, dim) {
    const S = STYLE[this.mode], c = GLOW[st.kind], k = LANE[st.kind];
    const go = dt * this.intro * (dim < 1 ? 0.4 : 1) * (this.chill ? 0.55 : 1) * Math.min(1, S.room / this.total), speed = S.speed * (0.85 + st.power * 0.35);
    st.acc += st.rate * go * S.figs;
    while (st.acc >= 1) {
      st.acc--;
      const start = pt + Math.random() * dt, dur = Math.max(0.7, r.len / (speed * (0.93 + Math.random() * 0.14))), seed = Math.random();
      const size = SIZE[st.kind] * (0.8 + Math.random() * 0.4 + st.power * 0.3) * S.grow;
      let x = 0, y = 0, spread = 0;
      if (this.mode === 'road') { x = Math.cos(k * 0.7) * 0.07; y = Math.sin(k * 0.7) * 0.07; spread = 0.03; }
      else if (this.mode === 'galaxy') spread = 0.34;
      else { x = (k - 4) * 0.058; y = 0.075; }
      this.flow.kinds[st.kind].spawn(r.row, c, start, dur, size, seed, x, y, spread, 0);
      this.flow.tails.spawn(r.row, this.tint.copy(c).multiplyScalar(S.shine), start, dur, size * 0.8, seed, x, y, spread, S.tail * (0.7 + st.power * 0.6));
    }
    if (!S.dust) return;
    st.grains += st.rate * S.dust * go * (this.chill ? 0.5 : 1);
    for (; st.grains >= 1; st.grains--) {
      const a = Math.random() * 6.2832, d = Math.sqrt(-2 * Math.log(1 - Math.random() * 0.98)) * 0.5; // thick in the middle, thin at the edge
      this.flow.dust.spawn(r.row, c, pt + Math.random() * dt, r.len / (speed * (0.75 + Math.random() * 0.5)), 0.022 + 0.05 * Math.random() ** 5, Math.random(), Math.cos(a) * d, Math.sin(a) * d, 0.22 + st.power * 0.34, st.phase + Math.floor(Math.random() * 3) * 0.5);
    }
  }

  drawPipes(dt, selected) {
    const S = STYLE[this.mode], m = this.mode, P = this.pipes, ease = Math.min(1, dt * 3), size = STYLE[m];
    const pipe = (key, id, stamp, make, glass, mine) => {
      const r = this.road(key, stamp, make);
      if (!r) return;
      const b = this.busy?.get(id);
      r.power = (r.power ?? 0) + ((b?.power ?? 0) - (r.power ?? 0)) * ease;
      r.light ??= new THREE.Color(0.2, 0.4, 0.5);
      if (b) r.light.lerp(b.light, ease);
      r.radius = (r.radius ?? 0) + (size.arm + r.power * size.gain - (r.radius ?? 0)) * ease;
      this.shade(r, selected && !mine ? 0.3 : 1, dt);
      P.add(r.row, r.radius, r.power * this.intro, S.speed, glass, r.light);
    };
    P.begin();
    for (const [id, o] of this.orbs.map) {
      if (o.leaving) { for (const k of ['to:', 'of:']) if (this.routes.rows.has(k + id)) this.routes.close(k + id, this.clock); continue; }
      pipe(`to:${id}`, `to:${id}`, `${m}${o.moved}`, () => branch(m, o.place, false).pts, o.color, selected === id);
      pipe(`of:${id}`, `of:${id}`, `${m}${o.moved}`, () => branch(m, o.place, true).pts, o.color, selected === id);
    }
    for (const id in PARTS) {
      if (id === 'net') continue; // every line has its own port there
      pipe(`to:${id}`, `to:${id}`, m, () => branch(m, PLACE[id], false).pts, PART_TINT[id], true);
      pipe(`of:${id}`, `of:${id}`, m, () => branch(m, PLACE[id], true).pts, PART_TINT[id], true);
    }

    // the ring road carries everything
    const ring = this.road('ring', m, () => loop(m)), b = this.busy?.get('ring');
    ring.power = (ring.power ?? 0) + ((b ? 0.16 + b.power * 0.26 : 0.1) - (ring.power ?? 0)) * ease;
    ring.radius = (ring.radius ?? 0) + (size.ring - (ring.radius ?? 0)) * ease;
    P.add(ring.row, ring.radius, ring.power * this.intro, S.speed, RING_TINT, RING_TINT, 0, 1);

  }
  shade(r, to, dt) {
    if (Math.abs(r.dim - to) < 0.004) return;
    r.dim += (to - r.dim) * Math.min(1, dt * 6);
    this.routes.meta(r);
  }

  // ------------------------------------------------------------------ camera
  fly(pos, at, dur = 1.25) { this.glide.stop(); this.flight = { t: 0, dur, p0: this.camera.position.clone(), s0: new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target)), s1: new THREE.Spherical().setFromVector3(pos.clone().sub(at)), a0: this.controls.target.clone(), p1: pos.clone(), a1: at.clone() }; }
  home(dur) { const v = this.controls.home ?? HOME; this.globe.hold = false; this.free = false; this.sway = 0; this.fly(v.pos, v.at, dur); }

  // Fly up to a thing; after that, dragging circles around it.
  focus(sel) {
    if (!sel) return;
    let at, dir, dist;
    if (sel.type === 'node' || sel.type === 'way' || sel.type === 'globe') { this.approach(sel); return; }
    if (sel.type === 'space') {
      this.globe.hold = false;
      this.free = true;
      at = sel.id === 'sun' ? V(16, 8, -14) : GLOBE_POS.clone().add(V(1.2, 1.1, 1.5));
      dist = sel.id === 'sun' ? 22 : GLOBE_R * 3.7;
      dir = V(0.28, 0.25, 1);
      this.fly(at.clone().addScaledVector(dir.normalize(), dist), GLOBE_POS);
      return;
    }
    if (sel.type === 'bit') {
      const clean = sel.id.replace(/^line-/, '');
      const sp = SPOTS[clean] ?? (sel.of && SPOTS[sel.of]);
      at = sp ? V(sp[0], Y + 0.12, sp[1]) : (PARTS[sel.of] ? PARTS[sel.of].clone() : V(0, 0.35, 0));
      dist = 4.2;
      dir = V(at.x * 0.15, 0.88, 0.95);
      this.free = true;
      this.fly(at.clone().addScaledVector(dir.normalize(), dist), at);
      return;
    }
    if (sel.type === 'app') {
      const o = this.orbs.map.get(sel.id);
      if (!o) return;
      at = o.pos.clone(); dist = 4.2 + o.r * 3;
      dir = V(Math.sign(at.x) * 0.45, 0.32, Math.max(0.5, at.z * 0.15) + 0.5);
    } else if (sel.id === 'router') { at = ROUTER.clone().setY(1.3); dist = 6.5; dir = V(0.35, 0.40, 1); }
    else if (sel.id === 'provider') { at = this.threads.world.at.clone(); dist = 8; dir = this.threads.world.n.clone().multiplyScalar(0.8).add(V(0.15, 0.25, 0.9)); }
    else if (sel.id === 'cable') { at = MAC ? V(-4.4, 0.3, -3) : V(4.9, 0.3, -1.1); dist = 10.5; dir = V(MAC ? -1 : 1, 0.55, 0.3); } // from outside, so no figure stands in front
    else if (PARTS[sel.id]) { at = PARTS[sel.id].clone(); dist = sel.id === 'net' ? 6 : 5; dir = V(at.x * 0.12, 0.85, 1); }
    else return;
    this.free = true;
    this.fly(at.clone().addScaledVector(dir.normalize(), dist), at);
  }

  // The Earth stops turning and the camera comes close enough to see one station, one way, or everything that is connected.
  approach(sel) {
    const ways = this.threads.ways, spin = this.globe.spin.matrixWorld, one = sel.type === 'node' && ways.nodes.get(sel.id);
    const list = one ? [one] : (sel.type === 'way' ? (ways.paths.get(sel.id)?.nodes ?? []).map(id => ways.nodes.get(id)).filter(Boolean) : [...ways.nodes.values()].filter(o => o.want));
    const dirs = [...list.map(o => o.n), ...(one ? [] : [this.threads.home.n])].map(n => n.clone().transformDirection(spin));
    this.globe.hold = true;
    this.free = true;
    if (!list.length) { this.fly(GLOBE_POS.clone().addScaledVector(V(0.10, 0.28, 1).normalize(), GLOBE_R * 4), GLOBE_POS); return; }
    const mid = dirs.reduce((v, d) => v.add(d), V(0, 0, 0)).normalize(), wide = Math.max(...dirs.map(d => d.angleTo(mid)));
    const at = mid.clone().multiplyScalar(GLOBE_R * Math.cos(Math.min(1.35, wide)) * 0.96).add(GLOBE_POS), free = 1 - Math.min(0.55, (this.inset.l + this.inset.r) / this.w);
    const dist = one ? 4.4 : Math.max(3.4, GLOBE_R * Math.sin(Math.min(1.45, wide + 0.12)) * 4.2 / Math.min(1, this.camera.aspect * free) + 0.8);
    const axis = V(0, 1, 0).transformDirection(spin), south = axis.addScaledVector(mid, -axis.dot(mid)).normalize().negate(), lean = one ? 0.85 : Math.max(0, 0.7 - wide * 0.8); // from the south and from the side: the figures stand upright
    const pos = at.clone().addScaledVector(mid.clone().multiplyScalar(Math.cos(lean)).addScaledVector(south, Math.sin(lean)), dist);
    pos.y = Math.max(0.6, pos.y);
    this.fly(pos, at, 1.8);
  }

  // The scene goes with a hand that moved by this many pixels.
  carry(dx, dy, slide) {
    const c = this.controls, k = 2 * Math.PI * c.rotateSpeed / this.h;
    if (slide) c._pan(dx, dy);
    else { c._rotateLeft(dx * k); c._rotateUp(dy * k); }
  }
  // Two fingers on a trackpad. A slide by fingers is a little slower than one by the mouse, which holds on to a point of the scene.
  swipe(dx, dy, slide) {
    this.controls.dispatchEvent({ type: 'start' });
    const k = slide ? -0.8 : -1;
    this.carry(dx * k, dy * k, slide);
  }

  steer(dt) {
    const c = this.controls, cam = this.camera;
    const low = () => { if (c.floor !== null && cam.position.y < LOW) cam.position.y = LOW; };
    if (this.keys.size) {
      const k = n => (this.keys.has(n) ? 1 : 0), speed = dt * Math.max(2.5, cam.position.distanceTo(c.target) * 0.7);
      const f = this.side.copy(c.target).sub(cam.position).setY(0).normalize(), r = this.tmp.copy(f).cross(UP);
      const move = V(0, 0, 0).addScaledVector(f, k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown')).addScaledVector(r, k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft')).addScaledVector(UP, k('KeyE') - k('KeyQ'));
      if (move.lengthSq()) { move.multiplyScalar(speed); move.y = -c.down(-move.y); cam.position.add(move); c.target.add(move); this.flight = null; this.free = true; c.update(); }
    }
    if (this.flight) {
      const f = this.flight;
      f.t = Math.min(1, f.t + dt / f.dur);
      const u = f.t, e = u * u * u * (u * (u * 6 - 15) + 10);
      const turn = (f.s1.theta - f.s0.theta) % (2 * Math.PI), mix = k => f.s0[k] + (f.s1[k] - f.s0[k]) * e; // around the scene, by the shorter way, and never through it
      c.target.lerpVectors(f.a0, f.a1, e).clampLength(0, 45);
      cam.position.setFromSphericalCoords(mix('radius'), mix('phi'), f.s0.theta + (Math.abs(turn) > Math.PI ? turn - Math.sign(turn) * 2 * Math.PI : turn) * e).add(c.target);
      if (f.p0.y >= LOW) low();
      cam.lookAt(c.target);
      if (f.t === 1) { this.flight = null; c.update(); }
      cam.updateMatrixWorld();
      return;
    }
    if (!this.free && !c.autoRotate) { // at the home view the camera breathes a little
      const was = this.sway ?? 0, angle = t => 0.13 * Math.sin(t * 0.11);
      this.sway = was + dt;
      cam.position.sub(c.target).applyAxisAngle(UP, angle(this.sway) - angle(was)).add(c.target);
    }
    const on = this.glide.step(dt);
    if (on) this.carry(on[0], on[1], this.gliding);
    c.target.clampLength(0, 45);
    c.update(dt);
    low();
    cam.updateMatrixWorld();
  }

  // ------------------------------------------------------------------ frame
  frame(dt, selected) {
    this.clock += dt;
    const t = this.clock, load = this.laptop.v.cpu;
    this.phase += dt * (0.62 + load * 1.25);
    if (t - this.pEpoch > 900) { this.flow.rebase(t - this.pEpoch); this.threads.rebase(t - this.pEpoch); this.pEpoch = t; this.fires.life.array.fill(-1e6); this.fires.life.needsUpdate = true; }
    const pt = t - this.pEpoch;
    this.intro = Math.min(1, this.intro + dt / 2.4);
    this.picture.u.uIn.value = Math.min(1, this.intro * 1.6);
    this.picture.u.uTime.value = t % 10;
    this.reframe(false);
    this.steer(dt);

    const b = this.back.u;
    b.uTime.value = t; b.uBeat.value = this.phase % 1; b.uLoad.value = load;
    this.laptop.update(t, dt, this.phase);
    this.laptop.see?.(this.camera.position);
    this.globe.update(t, dt, this.threads.ways.zoom, this.camera);
    this.gpuStress.run(this.renderer, dt);
    this.routes.globe.copy(this.globe.spin.matrixWorld);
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
    this.threads.frame(t, pt, dt, STYLE[this.mode], selected);
    if (this.source) this.drawEnergy(pt, dt, selected);
    this.pipes.end();
    for (const st of this.streams.values()) {
      const orb = this.orbs.map.get(st.app);
      if (!orb || orb.leaving) continue;
      const r = this.roadOf(st, orb), dim = selected && selected !== st.app ? 0.22 : 1;
      if (!r) continue;
      this.shade(r, dim, dt);
      this.routes.at(r, st.dir > 0 ? 1 - 1.5 / r.len : 1.5 / r.len, st.mid);
      this.emit(st, r, pt, dt, dim);
    }
    this.pipes.u.uTime.value = this.disc.u.uTime.value = t;
    this.flow.u.uTime.value = this.fires.u.uTime.value = pt;
    this.flow.flush(pt);
    this.picture.render(dt);
  }

  // ------------------------------------------------------------------ pointing and labels
  // How far away the bottom of the laptop is for a look from below. It hides everything inside.
  bottom(o, d) {
    const far = o.y < 0 && d.y > 0 ? (0.05 - o.y) / d.y : Infinity;
    return Math.abs(o.x + d.x * far) < W / 2 + 0.1 && Math.abs(o.z + d.z * far) < D / 2 + 0.1 ? far : Infinity;
  }
  pick(x, y) {
    this.ray.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.camera);
    const balls = [...this.orbs.map.values()].filter(o => !o.leaving).map(o => o.ball);
    const hit = this.ray.intersectObjects([...balls, ...(this.globe.pickables ?? []), ...(MAC && this.net.cable.present < 0.5 ? this.hit.filter(m => m !== this.cableHit) : this.hit), this.laptop.panel, this.net.routerHit, this.globe.body], false)[0];
    const what = hit?.object.userData.pick, { origin: o, direction: d } = this.ray.ray, far = (Y - o.y) / d.y; // where the look meets the board
    if (this.bottom(o, d) < (hit?.distance ?? 1e9)) return null;
    if (MAC && (!what || what.type === 'bit' || what.type === 'part')) { // the lines to the shared memory run on the chip, a little higher
      const top = far - 0.086 / -d.y, line = top > 0 && top < (hit?.distance ?? 1e9) + 0.6 && Pcb.near(o.x + d.x * top, o.z + d.z * top, 0.012, true);
      if (line) return { type: 'bit', id: `line-${line}`, of: LINES[line] };
    }
    if (far > 0 && far < (hit?.distance ?? Infinity)) {
      const bx = o.x + d.x * far, bz = o.z + d.z * far, line = Math.abs(bx) < W / 2 && Math.abs(bz) < D / 2 && Pcb.near(bx, bz);
      if (line) return { type: 'bit', id: `line-${line}`, of: LINES[line] };
    }
    if (!what || what.type === 'globe' || what.id === 'provider') { const id = this.threads.ways.pick(x, y); if (id) return { type: 'node', id }; }
    if (what) return what;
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
    if (this.bottom(cam, ray.direction) < d) return null;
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

  labelPoint(id, k = 0) { // where the name of a part floats; the long cable has several places for it
    const at = { cpu: [0, 0.05, 0.97], ram: [0, 0.05, 0.86], gpu: [0, 0.05, 0.84], disk: [0, 0.05, 0.42], net: [0, 0.05, 0.78], ...(MAC ? NAMES : {}) }[id];
    this.lp ??= V(0, 0, 0);
    if (at) return this.lp.copy(PARTS[id]).add(this.tmp.set(...at));
    if (id === 'router') return this.lp.copy(ROUTER).setY(0.15).add(this.tmp.set(0.35, 0, 1.0));
    if (id === 'provider') return this.lp.copy(this.threads.world.at);
    return new THREE.CubicBezierCurve3(...this.net.path).getPoint([0.42, 0.25, 0.62, 0.8, 0.12][k], this.lp);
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
