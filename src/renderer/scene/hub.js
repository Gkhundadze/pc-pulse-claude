import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LANES } from './lines.js';

const RIPPLES = 10, OFF = new THREE.Color(0.05, 0.09, 0.12);
const bead = new THREE.SphereGeometry(0.052, 14, 10);

// A station on the way: network card, router or provider. One port per program; a port flashes when a packet passes.
export class Hub {
  constructor({ step, tint, below = 0, tower = false }) {
    this.step = step;
    this.group = new THREE.Group();
    const w = step * LANES + 0.12;
    this.u = { uTime: { value: 0 }, uTint: { value: new THREE.Color(tint) }, uWork: { value: 0 }, uAt: { value: Array.from({ length: RIPPLES }, () => new THREE.Vector4(-1e6, 0, 0, 0)) }, uColor: { value: Array.from({ length: RIPPLES }, () => new THREE.Color()) } };

    const glass = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vN, vV, vP; void main(){ vP = position; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: /* glsl */`
        uniform vec3 uTint; uniform float uTime, uWork; varying vec3 vN, vV, vP;
        void main(){ vec3 n = normalize(vN), v = normalize(vV); float f = pow(clamp(1. - abs(dot(n, v)), 0., 1.), 1.8), s = pow(max(0., dot(n, normalize(v + normalize(vec3(-.5, .9, .55))))), 60.);
          float scan = exp(-pow((fract(uTime * .35) * 2.4 - 1.2 - vP.x) * 5., 2.));             // light sweeping through it: the station is at work
          gl_FragColor = vec4(uTint * (.14 + f * 1.0 + uWork * .08 + scan * (.10 + uWork * .16)) + vec3(.8, .95, 1.) * s * .8, .62 + f * .35); }`,
    });
    const bar = new THREE.Mesh(new RoundedBoxGeometry(w, 0.13, 0.26, 3, 0.05), glass);
    bar.renderOrder = 7;
    this.bar = bar;
    this.group.add(bar);

    this.beads = new THREE.InstancedMesh(bead, new THREE.MeshBasicMaterial({ transparent: true }), LANES);
    this.beads.frustumCulled = false;
    this.beads.renderOrder = 11;
    this.m = new THREE.Matrix4();
    this.c = new THREE.Color();
    this.flash = new Float32Array(LANES);
    this.color = Array(LANES).fill(null);
    for (let i = 0; i < LANES; i++) this.beads.setColorAt(i, OFF);
    this.group.add(this.beads);

    // circles that spread from a port when something passes
    const size = w * 0.5 + 0.9;
    const pond = new THREE.Mesh(new THREE.PlaneGeometry(size * 2, size * 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime; uniform vec4 uAt[${RIPPLES}]; uniform vec3 uColor[${RIPPLES}]; varying vec2 vP;
        void main(){ vec3 c = vec3(0.);
          for (int i = 0; i < ${RIPPLES}; i++) { float t = (uTime - uAt[i].x) / .95; if (t < 0. || t > 1.) continue;
            float r = length(vP - vec2(uAt[i].y, 0.)), e = 1. - (1. - t) * (1. - t); c += uColor[i] * exp(-pow((r - e * .85) * 26., 2.)) * (1. - t) * (1. - t); }
          gl_FragColor = vec4(c * .42, 1.); }`,
    }));
    pond.renderOrder = 9;
    this.group.add(pond);
    this.next = 0;

    if (below) { // a beam that ties the station to the device under it
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.26, below, 4, 1, true).rotateY(Math.PI / 4).scale(1, 1, 0.3).translate(0, -below / 2, 0), new THREE.ShaderMaterial({
        uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        vertexShader: `varying float vY; void main(){ vY = -position.y / ${below.toFixed(3)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
        fragmentShader: 'uniform vec3 uTint; uniform float uTime, uWork; varying float vY; void main(){ gl_FragColor = vec4(uTint * (.05 + .10 * vY) * (.75 + .25 * sin(vY * 40. + uTime * 6.)) * (.6 + uWork), 1.); }',
      }));
      beam.renderOrder = 6;
      this.group.add(beam);
    }
    if (tower) for (const [r, y, h] of [[0.20, -0.60, 0.22], [0.15, -0.38, 0.20], [0.10, -0.18, 0.18]]) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r, h, 6), glass);
      m.position.y = y; m.renderOrder = 7;
      this.group.add(m);
    }
    this.queue = [];
  }

  hit(lane, at) { if (this.queue.length < 900) this.queue.push([at, lane]); }
  rebase(shift) { for (const q of this.queue) q[0] -= shift; for (const v of this.u.uAt.value) v.x = -1e6; }
  paint(lane, color) { this.color[lane] = color; }

  update(t, pt, dt) {
    const q = this.queue, u = this.u;
    let kept = 0, hits = 0;
    for (const e of q) {
      if (e[0] > pt) { q[kept++] = e; continue; }
      const lane = e[1];
      hits++;
      if (this.flash[lane] < 0.45 && this.color[lane]) {
        u.uAt.value[this.next].set(pt, (lane - (LANES - 1) / 2) * this.step, 0, 0);
        u.uColor.value[this.next].copy(this.color[lane]);
        this.next = (this.next + 1) % RIPPLES;
      }
      this.flash[lane] = 1;
    }
    q.length = kept;
    u.uTime.value = pt;
    u.uWork.value += (Math.min(1, hits * 0.6) - u.uWork.value) * Math.min(1, dt * (hits ? 14 : 2));
    for (let i = 0; i < LANES; i++) {
      this.flash[i] *= Math.exp(-dt * 5);
      const f = this.flash[i], s = this.color[i] ? 1 + f * 0.9 : 0.55;
      this.m.makeScale(s, s, s).setPosition((i - (LANES - 1) / 2) * this.step, 0.03, 0);
      this.beads.setMatrixAt(i, this.m);
      this.beads.setColorAt(i, this.color[i] ? this.c.copy(this.color[i]).multiplyScalar(0.6 + f * 1.3) : OFF);
    }
    this.beads.instanceMatrix.needsUpdate = this.beads.instanceColor.needsUpdate = true;
  }
}
