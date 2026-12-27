import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLOBE_POS, GLOBE_R } from './globe.js';
import { legLine, toVec, wayLine } from './lines.js';
import { N } from './routes.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mix = THREE.MathUtils.lerp, smooth = THREE.MathUtils.smoothstep;
const MAX = 20, STAND = 1.32; // stations of one kind, height of the mast in sizes of the figure
const UP = V(0, 1, 0);

// What a station is for, told by its shape. `lit` parts glow, the rest is dark metal.
export const ROLE_TINT = { core: '#ffd28a', transit: '#ffe9c4', ix: '#8fe4ff', gate: '#f4f8ff', cdn: '#8df0c4', cloud: '#b3bfff', balancer: '#ffbfdc', server: '#cfe0ec' };
const part = (g, lit = 0) => { const f = g.index ? g.toNonIndexed() : g; f.deleteAttribute('uv'); f.setAttribute('aLit', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count).fill(lit), 1)); return f; };
const torus = (r, t, lit, arc = Math.PI * 2) => part(new THREE.TorusGeometry(r, t, 10, 40, arc), lit);
const box = (w, h, d, x, y, z, lit = 0) => part(lit ? new THREE.BoxGeometry(w, h, d).translate(x, y, z) : new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.18).translate(x, y, z), lit);
const ball = (r, x, y, z, lit) => part(new THREE.SphereGeometry(r, 16, 12).translate(x, y, z), lit);
const rack = (x, z, h, w = 0.5) => [box(w, h, 0.62, x, h / 2 - 0.62, z), ...Array.from({ length: Math.round(h / 0.22) - 1 }, (_, i) => box(w * 0.72, 0.055, 0.02, x, -0.62 + 0.2 + i * 0.22, z + 0.315, 0.9)), box(w * 0.7, 0.03, 0.5, x, h - 0.605, z, 0.6)];
const FIGURES = {
  // a big carrier: a crystal with orbits, open to all sides
  transit: () => [part(new THREE.OctahedronGeometry(0.62), 0.35), torus(0.92, 0.055, 1).rotateX(Math.PI / 2), torus(0.92, 0.035, 0.5).rotateX(Math.PI / 2 - 0.9)],
  // the provider's own station abroad: a small copy of its tower
  core: () => [part(new THREE.CylinderGeometry(0.42, 0.62, 0.5, 6).translate(0, -0.42, 0)), part(new THREE.CylinderGeometry(0.26, 0.4, 0.5, 6).translate(0, 0.08, 0), 0.25), part(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8).translate(0, 0.6, 0)), ball(0.13, 0, 0.92, 0, 1), torus(0.36, 0.035, 1).rotateX(Math.PI / 2).translate(0, 0.72, 0)],
  // an exchange: many networks tied to one ring
  ix: () => [torus(0.82, 0.1, 0.25).rotateX(Math.PI / 2), torus(0.82, 0.035, 1).rotateX(Math.PI / 2).translate(0, 0.1, 0), ball(0.24, 0, 0, 0, 1), ...Array.from({ length: 8 }, (_, i) => part(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6).rotateZ(Math.PI / 2).translate(0.42, 0, 0).rotateY(i * Math.PI / 4), 0.5)), ...Array.from({ length: 8 }, (_, i) => ball(0.13, 0.82 * Math.cos(i * Math.PI / 4), 0.04, 0.82 * Math.sin(i * Math.PI / 4), 0.8))],
  // the entrance to a company's network
  gate: () => [torus(0.72, 0.13, 0.1, Math.PI).translate(0, -0.12, 0), torus(0.58, 0.04, 1, Math.PI).translate(0, -0.12, 0), box(0.28, 0.5, 0.34, -0.72, -0.37, 0), box(0.28, 0.5, 0.34, 0.72, -0.37, 0), box(1.9, 0.12, 0.56, 0, -0.66, 0), box(1.0, 0.02, 0.3, 0, -0.585, 0, 0.8)],
  // copies: the same disc several times
  cdn: () => [-0.42, 0, 0.42].flatMap(y => [part(new THREE.CylinderGeometry(0.7, 0.7, 0.24, 32).translate(0, y, 0)), torus(0.7, 0.045, 1).rotateX(Math.PI / 2).translate(0, y, 0), part(new THREE.CircleGeometry(0.42, 28).rotateX(-Math.PI / 2).translate(0, y + 0.125, 0), 0.35)]),
  // a data centre: rows of racks
  cloud: () => [box(2.0, 0.1, 1.0, 0, -0.67, 0), ...rack(-0.6, 0, 1.1), ...rack(0, 0, 1.45), ...rack(0.6, 0, 0.9)],
  // one entrance, three servers behind it
  balancer: () => [ball(0.26, 0, 0.66, 0, 1), part(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 8).translate(0, 0.32, 0), 0.5), box(1.4, 0.09, 0.12, 0, 0.08, 0, 0.4), ...[-0.64, 0, 0.64].flatMap(x => [part(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 8).translate(x, -0.08, 0), 0.5), box(0.44, 0.5, 0.5, x, -0.44, 0), box(0.3, 0.05, 0.02, x, -0.36, 0.255, 1), box(0.3, 0.05, 0.02, x, -0.5, 0.255, 0.7)])],
  server: () => [...rack(0, 0, 1.35, 0.8), box(1.05, 0.1, 0.9, 0, -0.67, 0)],
};

// The stations between the provider and the servers, and the cables at the bottom of the sea.
export class Ways {
  constructor(stage) {
    this.stage = stage;
    this.group = new THREE.Group();
    stage.globe.spin.add(this.group);
    this.u = { uTime: { value: 0 } };
    this.nodes = new Map();
    this.paths = new Map();
    this.off = new Map(); // place of a program on a leg: leg|program -> { x, to }
    this.queue = [];
    this.zoom = 1;        // 1: the whole scene, 0: close to the Earth
    this.tick = 1;
    this.figures = {};
    for (const role in FIGURES) {
      const foot = [part(new THREE.CylinderGeometry(0.035, 0.05, STAND - 0.6, 8).translate(0, -(STAND + 0.6) / 2, 0), 0.25), part(new THREE.RingGeometry(0.34, 0.46, 32).rotateX(-Math.PI / 2).translate(0, -STAND + 0.06, 0), 0.7)];
      const geo = mergeGeometries([...FIGURES[role](), ...foot]);
      geo.setAttribute('aGlow', this.dyn(MAX, 4)); geo.setAttribute('aSeed', this.dyn(MAX, 2));
      const m = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({
        uniforms: { ...this.u, uTint: { value: new THREE.Color(ROLE_TINT[role]) } }, transparent: true, side: THREE.DoubleSide,
        vertexShader: /* glsl */`
          attribute float aLit; attribute vec4 aGlow; attribute vec2 aSeed; varying vec3 vN, vV; varying float vLit; varying vec4 vGlow; varying vec2 vSeed;
          void main(){ mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.); vN = mat3(m) * normal; vV = cameraPosition - w.xyz; vLit = aLit; vGlow = aGlow; vSeed = aSeed; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: /* glsl */`
          uniform vec3 uTint; uniform float uTime; varying vec3 vN, vV; varying float vLit; varying vec4 vGlow; varying vec2 vSeed;
          void main(){ vec3 n = normalize(vN), v = normalize(vV); if (dot(n, v) < 0.) n = -n;
            vec3 l = normalize(vec3(-.4, .8, .45)), h = normalize(v + l);
            float d = max(0., dot(n, l)), f = pow(1. - max(0., dot(n, v)), 2.4), s = pow(max(0., dot(n, h)), 50.);
            vec3 metal = mix(vec3(.10, .14, .19), uTint * .34, .45) * (.35 + d) + uTint * f * .42 + vec3(.9) * s * .5;
            float pulse = .72 + .28 * sin(uTime * 2.2 + vSeed.x * 40.);
            vec3 c = mix(metal, uTint * (.55 + .35 * pulse), vLit) + vGlow.rgb * (.15 + vLit * 1.1 + f * .8);
            gl_FragColor = vec4(c * vGlow.a, vSeed.y); }`,
      }), MAX);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false; m.renderOrder = 6; m.count = 0;
      this.group.add(m);
      this.figures[role] = m;
    }
    this.cable = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: 'varying vec3 vN, vV; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vN = mat3(modelMatrix) * normal; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */`
        uniform float uTime; varying vec3 vN, vV; varying vec2 vUv; // uv.x: length along the cable
        void main(){ vec3 n = normalize(vN), v = normalize(vV); float d = max(0., dot(n, normalize(vec3(-.4, .8, .45)))), f = pow(1. - max(0., dot(n, v)), 2.);
          float k = abs(fract(vUv.x / .42) - .5), lamp = smoothstep(.10, .05, k);                       // the repeaters that make the light strong again
          vec3 c = vec3(.020, .045, .075) * (.5 + d) + vec3(.10, .30, .42) * f; c = mix(c, vec3(.10, .42, .55) * (.5 + .3 * sin(uTime * 1.6 - floor(vUv.x / .42) * .9)), lamp);
          gl_FragColor = vec4(c, 1.); }`,
    }));
    this.cable.frustumCulled = false;
    this.cable.renderOrder = 5;
    this.group.add(this.cable);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.t = V(); this.s = V();
  }
  dyn(n, size) { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size); b.setUsage(THREE.DynamicDrawUsage); return b; }

  set(s) {
    this.paths = new Map(s.paths.map(p => [p.id, p]));
    const seen = new Set();
    for (const n of s.nodes) {
      seen.add(n.id);
      let o = this.nodes.get(n.id);
      if (!o) this.nodes.set(n.id, o = { id: n.id, size: 0, dim: 1, glow: new THREE.Color(0, 0, 0), seed: Math.random(), turn: Math.random() * 6.28, key: '' });
      const key = n.at.join();
      if (o.key !== key) { o.key = key; o.n = toVec(n.at[0], n.at[1]); }
      o.at = n.at; o.data = n;
    }
    for (const o of this.nodes.values()) o.want = seen.has(o.id) ? 1 : 0;
  }

  legs(p) { return p.nodes.map((n, i) => `${i ? p.nodes[i - 1] : ''}>${n}`); }

  // Programs that share a leg lie next to each other, in the order of their lanes.
  layout(threads) {
    const users = new Map();
    this.shared = new Map();
    for (const t of threads) for (const id of t.to.keys()) {
      const p = this.paths.get(id);
      if (!p) continue;
      for (const leg of this.legs(p)) {
        if (!users.has(leg)) users.set(leg, new Map());
        users.get(leg).set(t.id, t.lane);
        const k = `${leg}|${t.id}`;
        this.shared.set(k, (this.shared.get(k) ?? 0) + 1);
      }
    }
    const keep = new Set();
    for (const [leg, who] of users) [...who].sort((a, b) => a[1] - b[1]).forEach(([id], i, all) => {
      const k = `${leg}|${id}`, to = i - (all.length - 1) / 2, o = this.off.get(k);
      keep.add(k);
      if (o) o.to = to; else this.off.set(k, { x: to, to });
    });
    for (const k of this.off.keys()) if (!keep.has(k)) this.off.delete(k);
  }

  // the line of one program to one server, with the moments when it passes a station
  row(t, id, out, key, home, where) {
    const p = this.paths.get(id), stops = p?.nodes.map(n => this.nodes.get(n));
    if (!stops || stops.some(n => !n?.n)) return this.stage.routes.rows.get(key) ?? null; // still fading out
    const legs = this.legs(p), off = legs.map(l => this.off.get(`${l}|${t.id}`)?.x ?? 0), light = legs.map(l => 1 / (this.shared?.get(`${l}|${t.id}`) ?? 1)), z = this.tick;
    const stamp = `${where}|${t.lane}|${z}|${off.map(x => x.toFixed(2))}|${light}|${stops.map(n => n.key)}`;
    return this.stage.road(key, stamp, r => {
      const { pts, marks, leg } = wayLine(t.lane, home, stops, off.map(x => x * mix(0.022, 0.05, z)), p.sea, GLOBE_R, this.height(z)), w = r.w ??= new Float32Array(N);
      let total = 0;
      const acc = pts.map((q, i) => (total += i ? q.distanceTo(pts[i - 1]) : 0));
      for (let i = 0, j = 0; i < N; i++) { while (j < pts.length - 1 && acc[j] < total * i / (N - 1) - 1e-6) j++; w[out ? i : N - 1 - i] = light[leg[j]]; }
      r.marks = marks.map((i, k) => [p.nodes[k], out ? acc[i] / total : 1 - acc[i] / total]);
      r.path = id;
      return out ? pts : pts.reverse();
    }, true);
  }
  size(z) { return mix(0.072, 0.125, z); }
  height(z) { return this.size(z) * STAND; }

  hit(id, at, color) { if (this.queue.length < 1500) this.queue.push([at, id, color]); }
  rebase(shift) { for (const q of this.queue) q[0] -= shift; }

  // before the lines are drawn
  begin(dt) {
    const d = this.stage.camera.position.distanceTo(GLOBE_POS) - GLOBE_R;
    this.zoom = smooth(d, 5, 30);
    const step = Math.round(this.zoom * 8) / 8;
    if (this.stage.slowTick !== this.last) {
      this.last = this.stage.slowTick;
      this.tick = step;
      for (const o of this.off.values()) o.x = Math.abs(o.to - o.x) < 0.02 ? o.to : o.x + (o.to - o.x) * 0.35;
    }
    this.used = new Set();
  }

  update(t, pt, dt, bright) {
    this.u.uTime.value = t;
    let kept = 0;
    for (const e of this.queue) { if (e[0] > pt) { this.queue[kept++] = e; continue; } this.nodes.get(e[1])?.glow.copy(e[2]).multiplyScalar(0.8); }
    this.queue.length = kept;
    const count = {}, size = this.size(this.zoom), sea = [];
    for (const o of this.nodes.values()) {
      o.size += (o.want - o.size) * Math.min(1, dt * 3);
      if (!o.want && o.size < 0.02) { this.nodes.delete(o.id); continue; }
      o.glow.multiplyScalar(Math.exp(-dt * 5));
      o.dim += ((!bright || bright.has(o.id) ? 1 : 0.25) - o.dim) * Math.min(1, dt * 6);
      const role = FIGURES[o.data.role] ? o.data.role : 'server', mesh = this.figures[role], i = count[role] = (count[role] ?? -1) + 1;
      if (i >= MAX) continue;
      if (!'gate cloud server balancer'.includes(role)) o.turn += dt * 0.5; // racks and gates look at the viewer
      else o.turn = 0;
      const k = size * o.size * (o.data.end ? 1.08 : 0.92);
      this.q.setFromUnitVectors(UP, o.n);
      this.face(o, role);
      this.m.compose(this.t.copy(o.n).multiplyScalar(GLOBE_R + size * STAND), this.q, this.s.setScalar(k));
      mesh.setMatrixAt(i, this.m);
      mesh.geometry.attributes.aGlow.setXYZW(i, o.glow.r, o.glow.g, o.glow.b, o.dim);
      mesh.geometry.attributes.aSeed.setXY(i, o.seed, Math.min(1, o.size * 1.5) * (0.35 + 0.65 * o.dim));
    }
    for (const role in this.figures) {
      const m = this.figures[role];
      m.count = Math.min(MAX, (count[role] ?? -1) + 1);
      if (m.count) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aGlow.needsUpdate = m.geometry.attributes.aSeed.needsUpdate = true; }
    }
    for (const id of this.used) { const p = this.paths.get(id); p?.nodes.forEach((n, i) => { if (p.sea[i]) sea.push([i ? this.nodes.get(p.nodes[i - 1]) : null, this.nodes.get(n)]); }); }
    this.lay(sea);
  }

  // turn a figure around its mast: slowly, or with its front towards the viewer
  face(o, role) {
    const spin = this.stage.globe.spin, a = this.a ??= V(), b = this.b ??= V();
    let turn = o.turn;
    if ('gate cloud server balancer'.includes(role)) {
      this.inv ??= new THREE.Matrix4();
      a.copy(this.stage.camera.position).applyMatrix4(this.inv.copy(spin.matrixWorld).invert()).normalize(); // the viewer, seen from the Earth
      a.addScaledVector(o.n, -a.dot(o.n)).normalize();
      b.set(0, 0, 1).applyQuaternion(this.q);
      turn = Math.atan2(this.s.crossVectors(b, a).dot(o.n), b.dot(a));
    }
    this.q2 ??= new THREE.Quaternion();
    this.q.multiply(this.q2.setFromAxisAngle(UP, turn));
  }

  // cables on the bed of the sea; drawn again only when there are other ones
  lay(list) {
    const home = this.stage.threads.home, legs = new Map(list.filter(([, b]) => b?.n).map(([a, b]) => [`${a?.key ?? 'home'}>${b.key}`, [a, b]])), key = `${[...legs.keys()].sort()}|${this.tick}|${this.stage.threads.where}`;
    if (key === this.laid) return;
    this.laid = key;
    const pos = [], nor = [], uv = [], idx = [], SIDES = 7, r = mix(0.010, 0.020, this.tick);
    for (const [a, b] of legs.values()) {
      const pts = legLine(a?.n ?? home.n, b.n, true, GLOBE_R, this.height(this.tick), 40), from = pos.length / 3, side = V(), up = V(), dir = V();
      let len = 0;
      pts.forEach((p, i) => {
        dir.copy(pts[Math.min(pts.length - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
        up.copy(p).normalize(); side.crossVectors(dir, up).normalize(); up.crossVectors(side, dir);
        if (i) len += p.distanceTo(pts[i - 1]);
        for (let j = 0; j <= SIDES; j++) { const c = Math.cos(j / SIDES * 6.2832), s = Math.sin(j / SIDES * 6.2832), n = side.clone().multiplyScalar(c).addScaledVector(up, s); pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); nor.push(n.x, n.y, n.z); uv.push(len, j / SIDES); }
      });
      for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < SIDES; j++) { const k = from + i * (SIDES + 1) + j, l = k + SIDES + 1; idx.push(k, l, k + 1, l, l + 1, k + 1); }
    }
    this.cable.geometry.dispose();
    const g = this.cable.geometry = new THREE.BufferGeometry();
    for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    g.setIndex(idx);
    this.cable.visible = idx.length > 0;
  }

  // where a station is in the world now
  world(id, out = V(), lift = 0) {
    const o = this.nodes.get(id);
    return o?.n ? out.copy(o.n).multiplyScalar(GLOBE_R + this.size(this.zoom) * (STAND + lift)).applyMatrix4(this.stage.globe.spin.matrixWorld) : null;
  }
  pick(x, y) {
    let best = null, near = 1e9;
    for (const o of this.nodes.values()) {
      if (o.size < 0.5) continue;
      const p = this.stage.screen(this.world(o.id, this.t), true);
      if (!p) continue;
      const d = Math.hypot(p[0] - x, p[1] - y), r = Math.max(10, this.stage.pixels(this.size(this.zoom) * 1.15, this.t));
      if (d < r && d < near) { near = d; best = o.id; }
    }
    return best;
  }
}
