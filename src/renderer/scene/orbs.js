import { MAC } from '../i18n.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RGB, tintOf } from '../palette.js';

// Seats around the laptop: 0-3 left (back to front), 4 front, 5-8 right (front to back).
const SEATS = [
  [-5.7, 3.8, -4.4], [-6.4, 2.2, -1.2], [-5.7, 1.3, 1.9], [-3.4, 1.0, 4.3], [0, 0.95, 5.1],
  [3.4, 1.0, 4.3], [5.7, 1.3, 1.9], [6.5, 2.5, -1.2], [6.2, 4.3, -4.6],
].map(p => new THREE.Vector3(...p));

const quad = new THREE.PlaneGeometry(2, 2);
const cone = new THREE.CylinderGeometry(0.85, 0.42, 1, 40, 1, true).translate(0, 0.5, 0);
const flat = g => { const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f; };
const extrude = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 3, curveSegments: 20 }).center();

// The figure tells what a program is for. All are about one unit in radius.
const FIGURES = {
  browser: () => new THREE.SphereGeometry(1, 48, 32),
  chat: () => {                                                     // speech bubble
    const s = new THREE.Shape(), w = 1.0, h = 0.78, r = 0.42;
    s.moveTo(-w + r, h); s.lineTo(w - r, h); s.quadraticCurveTo(w, h, w, h - r); s.lineTo(w, -h + r + 0.1); s.quadraticCurveTo(w, -h + 0.1, w - r, -h + 0.1);
    s.lineTo(-0.1, -h + 0.1); s.lineTo(-0.55, -h - 0.34); s.lineTo(-0.5, -h + 0.1); s.lineTo(-w + r, -h + 0.1); s.quadraticCurveTo(-w, -h + 0.1, -w, -h + r + 0.1); s.lineTo(-w, h - r); s.quadraticCurveTo(-w, h, -w + r, h);
    return extrude(s, 0.6);
  },
  game: () => flat(new THREE.OctahedronGeometry(1.22)),
  dev: () => new RoundedBoxGeometry(1.62, 1.62, 1.62, 4, 0.2),
  media: () => {                                                    // play button
    const s = new THREE.Shape();
    s.moveTo(-0.72, 1.0); s.quadraticCurveTo(-0.86, 1.06, -0.86, 0.86); s.lineTo(-0.86, -0.86); s.quadraticCurveTo(-0.86, -1.06, -0.72, -1.0); s.lineTo(1.0, -0.13); s.quadraticCurveTo(1.14, 0, 1.0, 0.13);
    return extrude(s, 0.6);
  },
  security: () => {                                                 // shield
    const s = new THREE.Shape();
    s.moveTo(0, 1.1); s.quadraticCurveTo(0.5, 0.86, 0.95, 0.82); s.quadraticCurveTo(1.0, -0.45, 0, -1.14); s.quadraticCurveTo(-1.0, -0.45, -0.95, 0.82); s.quadraticCurveTo(-0.5, 0.86, 0, 1.1);
    return extrude(s, 0.55);
  },
  system: () => flat(new THREE.CylinderGeometry(1.08, 1.08, 0.95, 6).rotateX(Math.PI / 2)),
  cloud: () => mergeGeometries([[0, 0.12, 0, 0.78], [-0.72, -0.18, 0, 0.5], [0.74, -0.16, 0, 0.54], [0.3, 0.32, 0.1, 0.55]].map(([x, y, z, r]) => new THREE.SphereGeometry(r, 32, 20).translate(x, y, z))),
  office: () => new RoundedBoxGeometry(1.45, 1.9, 0.5, 4, 0.12),
  driver: () => {                                                   // gear
    const s = new THREE.Shape(), n = 9;
    for (let i = 0; i < n * 4; i++) { const a = (i - 0.5) / (n * 4) * Math.PI * 2, r = i % 4 < 2 ? 1.08 : 0.84; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    return extrude(s, 0.5);
  },
  ai: () => flat(new THREE.IcosahedronGeometry(1.1)),
  app: () => flat(new THREE.DodecahedronGeometry(1.08)),
  self: () => {                                                     // heart
    const s = new THREE.Shape();
    s.moveTo(0, -1.0); s.bezierCurveTo(-1.7, 0.1, -0.95, 1.35, 0, 0.55); s.bezierCurveTo(0.95, 1.35, 1.7, 0.1, 0, -1.0);
    return extrude(s, 0.5);
  },
};
FIGURES.tool = FIGURES.driver;
const SPINS = new Set(['browser', 'game', 'ai', 'app', 'dev']); // the rest have a front side and only sway
const cache = new Map();
export function figure(kind) {
  if (!cache.has(kind)) { const body = (FIGURES[kind] ?? FIGURES.app)(); cache.set(kind, { body, edges: kind === 'browser' || kind === 'cloud' ? null : new THREE.EdgesGeometry(body, 28) }); }
  return cache.get(kind);
}

function glyph(app) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  if (app.kindId === 'system' && MAC) {
    x.fillStyle = '#a9d2ff'; x.font = '92px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('⌘', 64, 68);
  } else if (app.kindId === 'system') {
    x.fillStyle = '#a9d2ff'; // a plain window with four panes
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { x.beginPath(); x.roundRect(26 + i * 40, 26 + j * 40, 36, 36, 6); x.fill(); }
  } else if (app.id === 'self') {
    x.strokeStyle = '#ffd7e0'; x.lineWidth = 9; x.lineJoin = x.lineCap = 'round';
    x.beginPath(); x.moveTo(14, 70); x.lineTo(42, 70); x.lineTo(56, 26); x.lineTo(74, 104); x.lineTo(88, 70); x.lineTo(114, 70); x.stroke();
  } else {
    x.fillStyle = '#26394c'; x.beginPath(); x.roundRect(14, 14, 100, 100, 26); x.fill();
    x.fillStyle = '#dcebf5'; x.font = '600 62px FiraGO'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText([...app.title][0] ?? '?', 64, 68);
  }
  return tex(c);
}
function tex(src) {
  const t = src instanceof HTMLCanvasElement ? new THREE.CanvasTexture(src) : new THREE.Texture(src);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

class Orb {
  constructor(app, beam) {
    this.id = app.id;
    this.color = tintOf(app.id);
    this.spins = SPINS.has(app.kindId);
    this.group = new THREE.Group();
    this.scale = 0;
    this.targetR = this.r = this.radius = 0.5;
    this.leaving = false;
    this.pos = new THREE.Vector3();
    this.seed = Math.random() * 10;
    this.hover = 0;
    this.u = { uTint: { value: this.color }, uAct: { value: new THREE.Color(0, 0, 0) }, uPower: { value: 0 }, uHover: { value: 0 }, uTime: { value: 0 } };
    const { body, edges } = figure(app.kindId);
    this.ball = new THREE.Mesh(body, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vN, vV; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: /* glsl */`
        uniform vec3 uTint; uniform float uPower, uHover; varying vec3 vN, vV;
        void main(){
          vec3 n = normalize(vN), v = normalize(vV);
          float f = pow(clamp(1. - max(0., dot(n, v)), 0., 1.), 2.2);
          vec3 h = normalize(v + normalize(vec3(-.5, .9, .55)));
          float spec = pow(max(0., dot(n, h)), 80.) * 1.1, soft = pow(max(0., dot(n, h)), 8.) * .10;
          float under = pow(max(0., dot(n, normalize(vec3(.25, -.9, .35)))), 3.) * .35;   // light collected at the bottom of the glass
          vec3 c = uTint * (.10 + f * (.95 + uPower * .5 + uHover * .6) + under + soft) + vec3(.85, .95, 1.) * spec;
          gl_FragColor = vec4(c, .40 + f * .5);
        }`,
    }));
    this.ball.userData.pick = { type: 'app', id: app.id };
    this.ball.renderOrder = 4;
    this.shape = new THREE.Group();
    this.shape.add(this.ball);
    if (edges) {
      this.edge = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: this.color, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
      this.edge.renderOrder = 5;
      this.shape.add(this.edge);
    }

    this.icon = new THREE.Mesh(quad, new THREE.MeshBasicMaterial({ map: glyph(app), transparent: true, depthWrite: false }));
    this.icon.material.color.setScalar(0.95);
    this.icon.renderOrder = 6;

    // ring = share of the processor
    this.ringU = { uV: { value: 0 }, uFg: { value: 0 }, uC: { value: RGB.cpu }, uTime: this.u.uTime };
    this.ring = new THREE.Mesh(quad, new THREE.ShaderMaterial({
      uniforms: this.ringU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uV, uFg, uTime; uniform vec3 uC; varying vec2 vUv;
        void main(){
          float r = length(vUv), w = fwidth(r);
          float track = (1. - smoothstep(0., w * 1.6, abs(r - .84))) * .12;
          float a = fract(atan(vUv.x, vUv.y) / 6.28318 + 1.);
          float band = 1. - smoothstep(.020, .020 + w, abs(r - .84));
          float on = step(a, uV) * band, head = exp(-pow(length(vUv - .84 * vec2(sin(uV * 6.28318), cos(uV * 6.28318))) * 22., 2.)) * step(.004, uV);
          float focus = (1. - smoothstep(0., w * 1.8, abs(r - .95))) * uFg * (.5 + .2 * sin(uTime * 2.));
          gl_FragColor = vec4(vec3(.5, .75, .9) * track + uC * (on * 1.05 + head * 1.4) + vec3(.8, .95, 1.) * focus, 1.);
        }`,
    }));
    this.ring.renderOrder = 7;

    this.pool = new THREE.Mesh(quad, new THREE.ShaderMaterial({
      uniforms: { ...this.u, uBeam: beam }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 uTint, uAct; uniform float uPower, uBeam, uTime; varying vec2 vUv; void main(){ float r = length(vUv), w = fwidth(r);
        float ring = (1. - smoothstep(.008, .008 + w, abs(r - .30))) + (1. - smoothstep(.004, .004 + w, abs(r - .38))) * step(.25, fract(atan(vUv.x, vUv.y) * 1.2732 + uTime * .12));
        gl_FragColor = vec4((uTint * .07 + uAct * uPower * .22) * exp(-r * r * 7.) * (1. - smoothstep(.6, 1., r)) + uTint * ring * uBeam * .6, 1.); }`,
    }));
    this.pool.rotation.x = -Math.PI / 2;
    this.beam = new THREE.Mesh(cone, new THREE.ShaderMaterial({
      uniforms: { ...this.u, uBeam: beam }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying float vY; varying vec3 vN, vV; void main(){ vY = position.y; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform vec3 uTint; uniform float uBeam, uTime; varying float vY; varying vec3 vN, vV; void main(){ float c = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uTint * uBeam * pow(c, 1.5) * (.05 + .20 * pow(1. - vY, 2.)) * (.8 + .2 * sin(vY * 60. - uTime * 5.)), 1.); }',
    }));
    this.beam.renderOrder = 3;
    this.group.add(this.icon, this.shape, this.ring);
  }

  set(app, act, power) {
    this.app = app;
    this.targetR = THREE.MathUtils.clamp(0.42 + 0.32 * Math.sqrt(app.ram / 4e9), 0.44, 0.84);
    this.act = act;
    this.power = power;
  }

  setIcon(img) {
    this.icon.material.map.dispose();
    this.icon.material.map = tex(img);
    this.icon.material.needsUpdate = true;
  }

  dispose() {
    this.icon.material.map.dispose();
    for (const m of [this.ball, this.icon, this.ring, this.pool, this.beam, this.edge]) m?.material.dispose(); // figures are shared, so their geometry stays
  }
}

export class Orbs {
  constructor(scene) {
    this.scene = scene;
    this.map = new Map();
    this.images = new Map();
    this.hovered = null;
    this.beam = { value: 0 }; // strength of the hologram beams, 0..1
    this.v = new THREE.Vector3();
  }

  addImage(path, url) {
    const img = new Image();
    img.onload = () => { this.images.set(path, img); for (const o of this.map.values()) if (o.app?.path === path) o.setIcon(img); };
    img.src = url;
  }

  sync(apps, look) {
    const seen = new Set();
    for (const a of apps) {
      let o = this.map.get(a.id);
      if (!o) {
        o = new Orb(a, this.beam);
        o.pool.layers.set(1);
        o.pos.copy(SEATS[a.slot]);
        this.map.set(a.id, o);
        this.scene.add(o.group, o.pool, o.beam);
        if (this.images.has(a.path)) o.setIcon(this.images.get(a.path));
      }
      o.leaving = false;
      o.seat = SEATS[a.slot];
      const { act, power } = look(a);
      o.set(a, act, power);
      seen.add(a.id);
    }
    for (const [id, o] of this.map) if (!seen.has(id)) o.leaving = true;
  }

  update(t, dt, camera, selected) {
    for (const [id, o] of this.map) {
      o.scale += ((o.leaving ? 0 : 1) - o.scale) * Math.min(1, dt * (o.leaving ? 5 : 2.6));
      if (o.leaving && o.scale < 0.02) {
        this.scene.remove(o.group, o.pool, o.beam);
        o.dispose();
        this.map.delete(id);
        continue;
      }
      o.r += (o.targetR - o.r) * Math.min(1, dt * 2);
      o.hover += ((this.hovered === id || selected === id ? 1 : 0) - o.hover) * Math.min(1, dt * 9);
      o.pos.lerp(o.seat, Math.min(1, dt * 2.2));
      o.group.position.copy(o.pos);
      o.group.position.y += Math.sin(t * 0.7 + o.seed) * 0.09;
      const r = o.radius = o.r * o.scale * (1 + o.hover * 0.08);
      o.shape.scale.setScalar(r);
      this.v.copy(camera.position).sub(o.group.position);
      const face = Math.atan2(this.v.x, this.v.z);
      o.shape.rotation.set(o.spins ? 0.16 : 0, o.spins ? t * 0.25 + o.seed : face + Math.sin(t * 0.5 + o.seed) * 0.42, 0);
      o.icon.scale.setScalar(r * 0.52);
      o.ring.scale.setScalar(r * 1.72);
      o.icon.quaternion.copy(camera.quaternion);
      o.ring.quaternion.copy(camera.quaternion);
      o.pool.position.set(o.pos.x, 0.01, o.pos.z);
      o.pool.scale.setScalar(r * 3.4);
      o.beam.visible = this.beam.value > 0.01;
      o.beam.position.set(o.pos.x, 0.02, o.pos.z);
      o.beam.scale.set(r, Math.max(0.01, o.group.position.y - r * 0.5), r);
      const k = Math.min(1, dt * 3);
      o.u.uTime.value = t;
      o.u.uHover.value = o.hover;
      o.u.uPower.value += (o.power - o.u.uPower.value) * k;
      o.u.uAct.value.lerp(o.act, k);
      o.ringU.uV.value += (Math.min(1, o.app.cpu / 100) - o.ringU.uV.value) * k;
      o.ringU.uFg.value += ((o.app.fg ? 1 : 0) - o.ringU.uFg.value) * k;
    }
  }
}
