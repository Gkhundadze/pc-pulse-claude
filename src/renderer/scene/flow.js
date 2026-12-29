import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAC } from '../i18n.js';
import { FLOWS, RGB } from '../palette.js';
import { N } from './routes.js';

// Reads a road out of the shared texture (see routes.js).
const ROAD = /* glsl */`
uniform sampler2D uRoute; uniform mat4 uGlobe;
vec3 road(float row, float s){ float x = clamp(s, 0., 1.) * ${(N - 1).toFixed(1)}, i = min(floor(x), ${(N - 2).toFixed(1)}); int r = int(row + .5);
  vec4 p = mix(texelFetch(uRoute, ivec2(int(i), r), 0), texelFetch(uRoute, ivec2(int(i) + 1, r), 0), x - i);
  return p.w > .5 ? (uGlobe * vec4(p.xyz, 1.)).xyz : p.xyz; }
float roadLight(float row, float s){ float w = texelFetch(uRoute, ivec2(int(clamp(s, 0., 1.) * ${(N - 1).toFixed(1)} + .5), int(row + .5)), 0).w; return w > .5 ? w - 1. : 1.; } // several ways of one program over the same leg share its light
vec4 roadMeta(float row){ return texelFetch(uRoute, ivec2(${N}, int(row + .5)), 0); }   // x: brightness, y: length
vec3 heading(float row, float s, float d){ return normalize(road(row, s + d) - road(row, s - d) + vec3(1e-5)); }
void frame(vec3 dir, out vec3 side, out vec3 up){ side = normalize(cross(dir, vec3(.013, 1., .021))); up = cross(side, dir); }
`;
const HEAD = /* glsl */`
attribute vec4 aLife, aTint, aLane; // birth, duration, size, seed | colour, row | sideways, up, spread, tail
uniform float uTime, uAspect;
${ROAD}
// position on the road, with a personal spiral so that a stream looks like a braided rope
vec3 fly(float e, out vec3 dir){
  float row = aTint.w, s = aLife.w; vec4 m = roadMeta(row);
  vec3 side, up, p = road(row, e); dir = heading(row, e, .01); frame(dir, side, up);
  float near = smoothstep(0., .04, e) * (1. - smoothstep(.96, 1., e)), a = s * 6.2831 + e * m.y * (.35 + s * .5);
  return p + ((side * aLane.x + up * aLane.y) + (side * cos(a) + up * sin(a)) * aLane.z * (.25 + .75 * fract(s * 7.31))) * near;
}
`;
const GONE = 'gl_Position = vec4(2., 2., 2., 1.); return;';
const STRIDE = 12;

// The particles of one kind. The CPU writes one line at birth; the GPU flies the particle from there.
export class Emitter {
  constructor(base, material, max, uniforms, points) {
    this.max = max;
    this.n = this.next = 0;
    this.from = Infinity; this.to = 0; // what has changed since the last frame
    this.data = new Float32Array(max * STRIDE);
    const g = points ? new THREE.BufferGeometry() : new THREE.InstancedBufferGeometry();
    this.ib = points ? new THREE.InterleavedBuffer(this.data, STRIDE) : new THREE.InstancedInterleavedBuffer(this.data, STRIDE);
    this.ib.setUsage(THREE.DynamicDrawUsage);
    const a = (n, off) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.ib, 4, off));
    a('aLife', 0); a('aTint', 4); a('aLane', 8);
    if (!points) {
      g.index = base.index;
      g.setAttribute('position', base.attributes.position);
      if (base.attributes.normal) g.setAttribute('normal', base.attributes.normal);
      g.instanceCount = 0;
    }
    material.uniforms = uniforms;
    this.mesh = points ? new THREE.Points(g, material) : new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
  }

  spawn(row, color, start, dur, size, seed, x, y, spread, tail) {
    if (this.n === this.max) this.next = (this.next + 1) % this.max; // no room: the places are used again in turn
    const at = this.n < this.max ? this.n++ : this.next, o = at * STRIDE, d = this.data;
    d[o] = start; d[o + 1] = dur; d[o + 2] = size; d[o + 3] = seed;
    d[o + 4] = color.r; d[o + 5] = color.g; d[o + 6] = color.b; d[o + 7] = row;
    d[o + 8] = x; d[o + 9] = y; d[o + 10] = spread; d[o + 11] = tail;
    this.touch(at);
  }
  touch(at) { this.from = Math.min(this.from, at); this.to = Math.max(this.to, at + 1); }

  // The living stand together at the front and only they are drawn: the last one takes the place of every one that has arrived.
  flush(now) {
    const d = this.data;
    for (let i = 0; i < this.n;) {
      if (d[i * STRIDE] + d[i * STRIDE + 1] > now) { i++; continue; }
      if (--this.n > i) { d.copyWithin(i * STRIDE, this.n * STRIDE, (this.n + 1) * STRIDE); this.touch(i); }
    }
    const g = this.mesh.geometry, to = Math.min(this.to, this.n);
    if (this.mesh.isPoints) g.setDrawRange(0, this.n); else g.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    if (to > this.from) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(this.from * STRIDE, (to - this.from) * STRIDE); this.ib.needsUpdate = true; }
    this.from = Infinity; this.to = 0;
  }

  rebase(shift) {
    for (let i = 0; i < this.n; i++) this.data[i * STRIDE] -= shift;
    this.from = 0; this.to = this.n;
  }
}

const quad = () => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
};

// Pure light: comet heads and sparks, always facing the viewer.
const sprite = body => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`${HEAD}
    varying vec2 vUv; varying vec3 vColor; varying float vAlpha, vSpin;
    void main(){
      float t = (uTime - aLife.x) / aLife.y;
      if (t <= 0. || t >= 1.) { ${GONE} }
      vec3 dir, p = fly(t, dir);
      vec4 a = projectionMatrix * viewMatrix * vec4(p, 1.);
      if (a.w < .06) { ${GONE} }
      float size = aLife.z * projectionMatrix[1][1] / a.w * clamp(a.w / 13., .35, 1.);
      a.xy += position.xy * size * vec2(1. / uAspect, 1.) * a.w;
      gl_Position = a;
      vUv = position.xy; vColor = aTint.rgb * roadMeta(aTint.w).x; vSpin = aLife.w * 20. + uTime * (1. + aLife.w) * .5;
      vAlpha = smoothstep(0., .04, t) * (1. - smoothstep(.96, 1., t));
    }`,
  fragmentShader: /* glsl */`
    varying vec2 vUv; varying vec3 vColor; varying float vAlpha, vSpin;
    void main(){ float a = 0., core = 0.; ${body}
      gl_FragColor = vec4((vColor * (a + core) + vec3(core * core * .55) * min(1., vColor.r + vColor.g + vColor.b)) * vAlpha, 1.); }`,
});

// Little solid figures: lit, spinning or pointing along their way.
const solid = orient => new THREE.ShaderMaterial({
  vertexShader: /* glsl */`${HEAD}
    varying vec3 vN, vV, vColor;
    void main(){
      float t = (uTime - aLife.x) / aLife.y, s = aLife.w;
      if (t <= 0. || t >= 1.) { ${GONE} }
      vec3 dir, p = fly(t, dir);
      mat3 R;
      ${orient ? 'vec3 sd = normalize(cross(dir, vec3(.01, 1., .02))); R = mat3(sd, dir, cross(sd, dir));'
    : `vec3 k = normalize(vec3(sin(s * 91.), .35 + abs(cos(s * 57.)), sin(s * 23.))); float a = uTime * (1. + s * 1.4) + s * 20., c = cos(a), z = sin(a), m = 1. - c;
      R = mat3(c + k.x*k.x*m, k.y*k.x*m + k.z*z, k.z*k.x*m - k.y*z, k.x*k.y*m - k.z*z, c + k.y*k.y*m, k.z*k.y*m + k.x*z, k.x*k.z*m + k.y*z, k.y*k.z*m - k.x*z, c + k.z*k.z*m);`}
      float dim = roadMeta(aTint.w).x, grow = smoothstep(0., .04, t) * (1. - smoothstep(.96, 1., t)) * mix(.55, 1., dim);
      grow *= clamp(distance(p, cameraPosition) / 13., .22, 1.); // close to the camera a figure must not cover the view
      vec3 w = p + R * position * aLife.z * grow;
      vN = R * normal; vV = cameraPosition - w; vColor = aTint.rgb * dim;
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
    }`,
  fragmentShader: /* glsl */`
    varying vec3 vN, vV, vColor;
    void main(){ vec3 n = normalize(vN), v = normalize(vV);
      float l = max(0., dot(n, normalize(vec3(-.4, .8, .45)))), f = pow(clamp(1. - max(0., dot(n, v)), 0., 1.), 2.);
      float s = pow(max(0., dot(n, normalize(v + normalize(vec3(-.4, .8, .45))))), 40.);
      gl_FragColor = vec4(vColor * (.42 + .55 * l + .9 * f) + vec3(.35) * s, 1.); }`,
});

// A tail of light that bends with the road. In the circuit animation it stands up like a wall of light.
const TAIL = 22;
function strip() {
  const pos = [], idx = [];
  for (let i = 0; i <= TAIL; i++) pos.push(i / TAIL, -1, 0, i / TAIL, 1, 0);
  for (let i = 0; i < TAIL; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}
const tail = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: /* glsl */`${HEAD}
    uniform float uWall; varying vec3 vColor; varying float vX, vY, vStand;
    void main(){
      float t = (uTime - aLife.x) / aLife.y, len = aLane.w / max(.5, roadMeta(aTint.w).y);
      if (t <= 0. || t >= 1. + len) { ${GONE} }
      float s = t - position.x * len;
      vec3 dir, p = fly(clamp(s, 0., 1.), dir), side, up; frame(dir, side, up);
      vec4 a = projectionMatrix * viewMatrix * vec4(p, 1.), b = projectionMatrix * viewMatrix * vec4(p + dir * .06, 1.);
      if (a.w < .06 || b.w < .06) { ${GONE} }
      vec2 d = (b.xy / b.w - a.xy / a.w) * vec2(uAspect, 1.); d /= max(length(d), 1e-6);
      float w = abs(aLife.z) * clamp(a.w / 13., .3, 1.), stand = uWall * step(0., aLife.z); // negative size: in the air, never a wall
      a.xy += vec2(-d.y / uAspect, d.x) * position.y * w * .62 * (1. - position.x * .7) * projectionMatrix[1][1];
      vec4 wall = projectionMatrix * viewMatrix * vec4(p + up * (position.y * .5 + .5) * w * 3.4, 1.);
      gl_Position = mix(a, wall, stand); vStand = stand;
      vColor = aTint.rgb * roadMeta(aTint.w).x * step(0., s) * step(s, 1.); vX = position.x; vY = position.y;
    }`,
  fragmentShader: /* glsl */`
    varying vec3 vColor; varying float vX, vY, vStand;
    void main(){ float fade = pow(max(0., 1. - vX), 1.7), h = vY * .5 + .5;
      float soft = exp(-vY * vY * 4.5) * .75, wall = .10 + .42 * exp(-h * h * 14.) + 1.1 * exp(-(1. - h) * (1. - h) * 260.);
      gl_FragColor = vec4(vColor * fade * mix(soft, wall, vStand), 1.); }`,
});

// Star dust: tens of thousands of grains carried along by a slow turbulence.
const dust = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`${HEAD}
    uniform float uPx; varying vec3 vColor;
    void main(){
      float t = (uTime - aLife.x) / aLife.y, s = aLife.w;
      if (t <= 0. || t >= 1.) { gl_PointSize = 0.; ${GONE} }
      vec3 side, up, p = road(aTint.w, t); vec4 m = roadMeta(aTint.w);
      frame(heading(aTint.w, t, .012), side, up);
      float open = smoothstep(0., .16, t) * (1. - smoothstep(.86, 1., t)), x = t * m.y;
      vec2 o = aLane.xy * aLane.z * mix(.18, 1., open);
      // strands: grains of one stream twist around each other like silk
      float a = aLane.w < -.5 ? 0. : x * .55 + aLane.w; o = mat2(cos(a), -sin(a), sin(a), cos(a)) * o;
      p += side * o.x + up * o.y * .55;
      p += vec3(sin(p.z * 1.7 + uTime * .5 + s * 3.), sin(p.x * 1.3 + uTime * .4 + s * 5.) * .6, sin(p.x * 1.6 - uTime * .45 + s * 4.)) * .10 * open;
      vec4 q = viewMatrix * vec4(p, 1.);
      gl_Position = projectionMatrix * q;
      float size = aLife.z * uPx / max(.4, -q.z);
      gl_PointSize = clamp(size, 1.2, 14.);
      float twinkle = .55 + .45 * sin(uTime * (3. + s * 5.) + s * 70.);
      vColor = aTint.rgb * m.x * twinkle * min(1., size / 1.2) * smoothstep(0., .05, t) * (1. - smoothstep(.93, 1., t));
    }`,
  fragmentShader: 'varying vec3 vColor; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vColor * (exp(-d * d * 5.) * .7 + exp(-d * d * 40.) * .6) * smoothstep(1., .7, d), 1.); }',
});

const flat = g => { const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f; };
const bolt = () => { // a flash of lightning
  const s = new THREE.Shape([[0.25, 1.3], [-0.75, -0.2], [-0.05, -0.2], [-0.3, -1.3], [0.75, 0.35], [0.05, 0.35]].map(p => new THREE.Vector2(...p)));
  return flat(new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelEnabled: false }).translate(0, 0, -0.18));
};
const arrow = () => mergeGeometries([new THREE.ConeGeometry(0.85, 1.3, 20).translate(0, 0.65, 0), new THREE.CylinderGeometry(0.32, 0.32, 1.1, 14).translate(0, -0.5, 0)]);

export class FlowField {
  constructor(routes) {
    this.group = new THREE.Group();
    this.u = { uTime: { value: 0 }, uAspect: { value: 1 }, uPx: { value: 1000 }, uWall: { value: 0 }, uRoute: { value: routes.tex }, uGlobe: { value: routes.globe } };
    const add = (g, m, max, points) => { const e = new Emitter(g, m, max, this.u, points); this.group.add(e.mesh); return e; };
    this.kinds = {
      down: add(quad(), sprite('vec2 q = vUv; float r2 = dot(q, q); core = exp(-r2 * 16.); a = exp(-r2 * 4.) * .55 * smoothstep(1., .6, sqrt(r2));'), 1600),
      cpu: add(quad(), sprite(/* glsl */`
        float c = cos(vSpin), s = sin(vSpin); vec2 q = abs(mat2(c, -s, s, c) * vUv); float r = length(q);
        core = exp(-r * r * 26.); a = exp(-q.x * q.y * 90.) * (1. - smoothstep(.05, 1., r)) * .8;`), 1800),
      up: add(arrow(), solid(true), 1100),
      read: add(new RoundedBoxGeometry(1.35, 1.35, 1.35, 2, 0.2), solid(false), 900),
      write: add(new RoundedBoxGeometry(1.25, 1.7, 0.2, 2, 0.08), solid(false), 900),
      gpu: add(flat(new THREE.TetrahedronGeometry(1.25)), solid(false), 900),
      ram: add(flat(new THREE.CylinderGeometry(1, 1, 0.55, 6)), solid(false), 600),
      live: add(new THREE.TorusGeometry(0.8, 0.26, 10, 28), solid(false), 700),
      input: add(new THREE.SphereGeometry(0.85, 16, 12), solid(false), 400),
      ...(MAC ? { energy: add(bolt(), solid(false), 300) } : {}),
    };
    this.tails = add(strip(), tail(), 3600);
    this.dust = add(null, dust(), 110000, true);
    for (const e of [this.kinds.down, this.kinds.cpu, this.tails, this.dust]) e.mesh.renderOrder = 10;
  }
  all() { return [...Object.values(this.kinds), this.tails, this.dust]; }
  flush(now) { for (const e of this.all()) e.flush(now); }
  rebase(shift) { for (const e of this.all()) e.rebase(shift); }
}

// A small firework when a program opens or closes.
export class Fireworks {
  constructor(max = 600) {
    const base = flat(new THREE.OctahedronGeometry(1)), g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal);
    g.instanceCount = this.max = max;
    this.next = 0;
    const a = (n, size) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(max * size), size); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; };
    this.at = a('aAt', 3); this.go = a('aGo', 3); this.tint = a('aTint', 3); this.life = a('aLife', 4);
    this.life.array.fill(-1e6);
    this.u = { uTime: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: /* glsl */`
        attribute vec3 aAt, aGo, aTint; attribute vec4 aLife; uniform float uTime; varying vec3 vN, vColor;
        void main(){ float t = (uTime - aLife.x) / aLife.y; if (t <= 0. || t >= 1.) { ${GONE} }
          float e = aLife.w > 0. ? 1. - pow(1. - t, 3.) : pow(1. - t, 2.), a = uTime * 3. + aLife.x * 40., c = cos(a), s = sin(a);
          mat3 R = mat3(c, 0., s, 0., 1., 0., -s, 0., c) * mat3(1., 0., 0., 0., c, s, 0., -s, c);
          vec3 p = aAt + aGo * e + vec3(0., -.5 * t * t, 0.) + R * position * aLife.z * smoothstep(0., .1, t) * (1. - t);
          vN = R * normal; vColor = aTint; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: 'varying vec3 vN, vColor; void main(){ gl_FragColor = vec4(vColor * (.6 + 1.1 * max(0., dot(normalize(vN), normalize(vec3(-.4, .8, .45))))), 1.); }',
    }));
    this.mesh.frustumCulled = false;
  }
  burst(p, color, now, out) {
    const d = new THREE.Vector3();
    for (let i = 0; i < 46; i++) {
      const k = this.next;
      this.next = (k + 1) % this.max;
      d.randomDirection().multiplyScalar(1.4 + Math.random() * 1.7);
      this.at.setXYZ(k, p.x, p.y, p.z); this.go.setXYZ(k, d.x, d.y + 0.3, d.z);
      const w = i % 3 ? 1.2 : 1.9;
      this.tint.setXYZ(k, color.r * w, color.g * w, color.b * w);
      this.life.setXYZW(k, now + Math.random() * 0.12, 1.1 + Math.random() * 0.9, 0.05 + Math.random() * 0.05, out ? 1 : -1);
    }
    for (const b of [this.at, this.go, this.tint, this.life]) b.needsUpdate = true;
  }
}

// ------------------------------------------------------------------ the roads themselves
const SEG = 120, SIDES = 12, TS = 16;
// One mesh, three looks: glass pipe, beam of light, printed trace. uLook holds the share of each.
export class Pipes {
  constructor(routes, max = 320) {
    this.max = max;
    const pos = [], idx = [];
    for (let i = 0; i <= SEG; i++) for (let j = 0; j <= SIDES; j++) pos.push(i / SEG, j / SIDES * Math.PI * 2, 0);
    for (let i = 0; i < SEG; i++) for (let j = 0; j < SIDES; j++) { const a = i * (SIDES + 1) + j, b = a + SIDES + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = this.geo = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    this.data = new Float32Array(max * TS);
    this.ib = new THREE.InstancedInterleavedBuffer(this.data, TS);
    this.ib.setUsage(THREE.DynamicDrawUsage);
    ['aA', 'aGlass', 'aLight', 'aB'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.ib, 4, i * 4)));
    g.instanceCount = 0;
    this.u = { uTime: { value: 0 }, uLook: { value: new THREE.Vector3(1, 0, 0) }, uRoute: { value: routes.tex }, uGlobe: { value: routes.globe } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`${ROAD}
        attribute vec4 aA, aGlass, aLight, aB; // row, radius, power, speed | glass colour, 1: in the air, 2: fibre | light colour, closed | sideways, up
        uniform vec3 uLook; varying vec3 vN, vV, vGlass, vLight, vLook; varying float vX, vA, vPower, vEnds, vSpeed, vFibre;
        void main(){
          vec4 m = roadMeta(aA.x); float s = position.x, a = position.y;
          vFibre = step(1.5, aGlass.w);
          vec3 look = vFibre > .5 ? vec3(1., 0., 0.) : mix(uLook, vec3(.0, 1., .0), aGlass.w * uLook.z), side, up; // nothing is printed in the air: a beam instead
          frame(heading(aA.x, s, .008), side, up);
          vec3 r = side * cos(a) * mix(1., 1.25, look.z) + up * sin(a) * mix(1., .05, look.z);
          vec3 o = road(aA.x, s); float thin = mix(1., clamp(distance(o, cameraPosition) / 14., .10, 1.), vFibre); // close to the viewer a line of light must not become a wall
          vec3 p = o + r * aA.y * thin * mix(1., 1.35, look.y) + (side * aB.x + up * aB.y) * smoothstep(0., .04, s) * (1. - smoothstep(.96, 1., s));
          vN = normalize(mix(side * cos(a) + up * sin(a), up, look.z)); vV = cameraPosition - p;
          m.x *= roadLight(aA.x, s); vGlass = aGlass.rgb * m.x; vLight = aLight.rgb * m.x; vLook = look; vX = s * m.y; vA = a; vPower = aA.z; vSpeed = aA.w;
          vEnds = aLight.w > .5 ? 1. : smoothstep(0., .03, s) * (1. - smoothstep(.97, 1., s));
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: /* glsl */`
        uniform float uTime; varying vec3 vN, vV, vGlass, vLight, vLook; varying float vX, vA, vPower, vEnds, vSpeed, vFibre;
        void main(){
          vec3 n = normalize(vN), v = normalize(vV); float c = abs(dot(n, v)), f = pow(clamp(1. - c, 0., 1.), 2.2);
          float run = pow(clamp(.5 + .5 * sin(vX * 1.9 - uTime * vSpeed * 1.9), 0., 1.), 10.);
          float spec = pow(max(0., dot(n, normalize(v + normalize(vec3(-.35, 1., .3))))), 70.);
          vec3 glass = vGlass * (.035 + f * (.42 + vPower * .35)) + vec3(.75, .92, 1.) * spec * .42 * min(1., vGlass.g * 3.) + vLight * (.05 + .30 * run) * vPower * (.35 + c);
          vec3 beam = mix(vGlass * .5, vLight, .75) * pow(c, 2.6) * (.05 + vPower * (.16 + .22 * run));
          float l = cos(vA), lines = exp(-pow(l * 12., 2.)) + exp(-pow((abs(l) - .62) * 14., 2.)) * .8, edge = exp(-pow((abs(l) - .97) * 30., 2.)) * .35;
          vec3 trace = mix(vGlass, vLight, .55) * (lines * (.13 + vPower * .22) + edge * .5 + .02) + vLight * run * vPower * (lines + .12) * .32;
          trace *= step(0., sin(vA));                                                    // the lower half of a flat trace would double it
          if (vFibre > .5) { // the line of one program: light inside a thin glass thread
            float go = pow(clamp(.5 + .5 * sin(vX * 1.25 - uTime * vSpeed * 1.25), 0., 1.), 14.);
            gl_FragColor = vec4(vGlass * (f * .35 + (.20 + c * .55) * vPower + go * vPower * (.3 + c)) + vec3(.7, .9, 1.) * spec * .15 * min(1., vPower * 3.), 1.); return; }
          gl_FragColor = vec4((glass * vLook.x + beam * vLook.y + trace * vLook.z) * vEnds, 1.);
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 8;
    this.n = 0;
  }
  begin() { this.n = 0; }
  add(row, radius, power, speed, glass, light, air = 0, closed = 0, x = 0, y = 0) {
    if (this.n >= this.max) return;
    const o = this.n++ * TS, d = this.data;
    d[o] = row; d[o + 1] = radius; d[o + 2] = power; d[o + 3] = speed;
    d[o + 4] = glass.r; d[o + 5] = glass.g; d[o + 6] = glass.b; d[o + 7] = air;
    d[o + 8] = light.r; d[o + 9] = light.g; d[o + 10] = light.b; d[o + 11] = closed;
    d[o + 12] = x; d[o + 13] = y;
  }
  end() { this.geo.instanceCount = this.n; this.ib.needsUpdate = true; }
}

// Every kind keeps its own lane, so figures of different kinds do not run into each other.
export const LANE = Object.fromEntries(FLOWS.map((k, i) => [k, i]));
export { RGB };
