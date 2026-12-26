import * as THREE from 'three';
import { RGB } from '../palette.js';

const MAX = 900;
const hash = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

// One star per running process. Most of them sleep; a working one flares up.
export class Stars {
  constructor() {
    this.pos = new Float32Array(MAX * 3);
    this.glow = new Float32Array(MAX);
    this.target = new Float32Array(MAX);
    this.names = [];
    this.slotOf = new Map();
    this.free = Array.from({ length: MAX }, (_, i) => MAX - 1 - i);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.attr = new THREE.BufferAttribute(this.glow, 1);
    this.attr.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aGlow', this.attr);
    this.u = { uTime: { value: 0 }, uScale: { value: 1 }, uHot: { value: RGB.cpu } };
    this.glow.fill(-1);
    this.target.fill(-1);
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        attribute float aGlow; uniform float uTime, uScale; varying float vG;
        void main(){ vG = aGlow; if (aGlow < -.5) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
          vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = (2.6 + 12. * sqrt(max(0., aGlow))) * uScale * 17. / -p.z; }`,
      fragmentShader: /* glsl */`
        uniform vec3 uHot; varying float vG;
        void main(){ float d = length(gl_PointCoord - .5) * 2., g = clamp(vG, 0., 1.);
          float a = smoothstep(1., .2, d) * .5 + exp(-d * d * 14.) * (.35 + g * 2.);
          gl_FragColor = vec4(mix(vec3(.26, .52, .66), uHot, smoothstep(0., .22, g)) * a * smoothstep(-.5, 0., vG), 1.); }`,
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 2;
    this.spinner = new THREE.Group();
    this.spinner.scale.set(1.3, 1, 1); // the ring follows the oval of the seats
    this.wheel = new THREE.Group();
    this.wheel.add(this.points);
    this.spinner.add(this.wheel);
  }

  sync(list) {
    const seen = new Set();
    for (const [pid, name, cpu] of list) {
      let i = this.slotOf.get(pid);
      if (i === undefined) {
        if (!this.free.length) continue;
        i = this.free.pop();
        this.slotOf.set(pid, i);
        const a = hash(pid) * Math.PI * 2, r = 4.35 + Math.pow(hash(pid + 0.5), 0.8) * 1.0;
        this.pos.set([Math.cos(a) * r, 0.18 + (hash(pid + 0.25) - 0.5) * 0.35, Math.sin(a) * r], i * 3);
        this.points.geometry.attributes.position.needsUpdate = true;
        this.glow[i] = -0.45;
      }
      this.names[i] = name;
      this.target[i] = Math.min(1, cpu / 12);
      seen.add(pid);
    }
    for (const [pid, i] of this.slotOf) if (!seen.has(pid)) { this.slotOf.delete(pid); this.target[i] = -1; this.glow[i] = -1; this.free.push(i); }
  }

  update(t, dt, height) {
    this.u.uTime.value = t;
    this.u.uScale.value = height / 1080;
    this.wheel.rotation.y = t * 0.018;
    const k = Math.min(1, dt * 3);
    for (const i of this.slotOf.values()) this.glow[i] += (this.target[i] - this.glow[i]) * k;
    this.attr.needsUpdate = true;
  }

  // nearest star to the pointer, in pixels
  pick(x, y, camera, w, h) {
    const v = new THREE.Vector3();
    let best = null, bd = 12;
    for (const [pid, i] of this.slotOf) {
      v.fromArray(this.pos, i * 3).applyMatrix4(this.points.matrixWorld).project(camera);
      const d = Math.hypot((v.x * 0.5 + 0.5) * w - x, (0.5 - v.y * 0.5) * h - y);
      if (d < bd) { bd = d; best = { pid, name: this.names[i] }; }
    }
    return best;
  }
}
