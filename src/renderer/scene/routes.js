import * as THREE from 'three';

// Data never flies straight from a part to a program: with nine programs and five parts those lines cross everywhere.
// Instead there is one ring road around the laptop. Everything joins it, travels the same way round and leaves at its own exit,
// so branches cannot cross each other. Each animation draws the same road map in its own manner.
export const N = 128, ROWS = 512;
const LINGER = 26; // seconds: the slowest grain on the longest road needs 15, and it may set off 9 seconds after its road was closed
export const MODES = ['road', 'galaxy', 'circuit'];

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const mod1 = x => x - Math.floor(x);
const smooth = x => x * x * (3 - 2 * x);

// ------------------------------------------------------------------ the ring, measured by length
class Ring {
  constructor(corners, y) {
    this.y = y;
    const pts = [];
    const total = corners.reduce((s, p, i) => s + Math.hypot(corners[(i + 1) % corners.length][0] - p[0], corners[(i + 1) % corners.length][1] - p[1]), 0);
    corners.forEach((p, i) => {
      const q = corners[(i + 1) % corners.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / total * 720));
      for (let k = 0; k < n; k++) pts.push(V(p[0] + (q[0] - p[0]) * k / n, y, p[1] + (q[1] - p[1]) * k / n));
    });
    this.pts = pts;
    this.acc = [0];
    pts.forEach((p, i) => this.acc.push(this.acc[i] + p.distanceTo(pts[(i + 1) % pts.length])));
    this.len = this.acc.at(-1);
  }
  at(u, out = V()) {
    const d = mod1(u) * this.len, n = this.pts.length;
    let lo = 0, hi = n;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.acc[m] <= d) lo = m; else hi = m; }
    return out.lerpVectors(this.pts[lo], this.pts[(lo + 1) % n], (d - this.acc[lo]) / Math.max(1e-6, this.acc[lo + 1] - this.acc[lo]));
  }
  tangent(u) { return this.at(u + 0.004).sub(this.at(u - 0.004)).normalize(); }
  nearest(x, z) {
    let best = 0, bd = 1e9;
    this.pts.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = i; } });
    return this.acc[best] / this.len;
  }
  arc(from, to) { // always forward
    const d = mod1(to - from), n = Math.max(2, Math.ceil(d * 150)), out = [];
    for (let i = 0; i <= n; i++) out.push(this.at(from + d * i / n));
    return out;
  }
}
const ellipse = (a, b) => Array.from({ length: 180 }, (_, i) => { const t = -i / 180 * Math.PI * 2; return [Math.cos(t) * a, Math.sin(t) * b]; }); // the front runs left to right
const chamfered = (x, z, c) => [[-x, z - c], [-x + c, z], [x - c, z], [x, z - c], [x, -z + c], [x - c, -z], [-x + c, -z], [-x, -z + c]];
export const RINGS = { road: new Ring(ellipse(4.72, 3.5), 0.62), galaxy: new Ring(ellipse(4.85, 3.6), 0.85), circuit: new Ring(chamfered(4.35, 3.2, 0.95), 0.05) };

const bezier = (a, b, c, d, n = 30) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n, u = 1 - t;
  return V().addScaledVector(a, u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t);
});
const round = pts => { // soften the corners of a circuit trace a little
  for (let k = 0; k < 2; k++) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], l = a.distanceTo(b), c = Math.min(0.25, 0.09 / Math.max(l, 1e-4));
      if (i) out.push(a.clone().lerp(b, c));
      if (i < pts.length - 2) out.push(a.clone().lerp(b, 1 - c));
    }
    out.push(pts.at(-1));
    pts = out;
  }
  return pts;
};

// A place is { p: position, r: how far from it the road stops, orb: true for programs, port: true for the sockets of the network card }.
// leave(place) = ring -> place, join(place) = place -> ring. Both return { u, pts }.
const WAYS = {
  // Motorway junctions: the exit is just before a place, the entrance just after it.
  road(place, out) {
    const ring = RINGS.road, u0 = ring.nearest(place.p.x, place.p.z), gap = place.orb ? 0.95 : 0.6, u = u0 + (out ? 1 : -1) * gap / ring.len;
    const a = ring.at(u), t = ring.tangent(u).multiplyScalar(out ? -1 : 1), near = ring.at(u0), end = place.p.clone();
    const side = ring.tangent(u0).multiplyScalar(out ? 1 : -1);
    let c2;
    if (place.orb) {
      const to = near.clone().sub(end).normalize();
      end.addScaledVector(to, place.r * 0.86).addScaledVector(side, place.r * 0.3);
      c2 = end.clone().addScaledVector(to, end.distanceTo(a) * 0.42).addScaledVector(side, 0.15);
    } else {
      if (!place.port) end.addScaledVector(side, 0.16);
      c2 = end.clone().addScaledVector(UP, 1.05).addScaledVector(near.clone().sub(end).setY(0).normalize(), 0.35);
    }
    const pts = bezier(a, a.clone().addScaledVector(t, gap * 0.92), c2, end); // the bend stays on its own side of the place
    return { u, pts: out ? pts.reverse() : pts };
  },
  // Spiral arms: every branch winds the same way, one way in and the other way out along the same arm.
  galaxy(place, out) {
    const ring = RINGS.galaxy, polar = p => [Math.atan2(p.z / 3.6, p.x / 4.85), Math.hypot(p.z / 3.6, p.x / 4.85)];
    const [a0, r0] = polar(place.p), sweep = place.orb ? 0.72 : 0.5, sign = place.orb ? 1 : -1, pts = [];
    for (let i = 0; i <= 40; i++) {
      const k = i / 40, e = smooth(k), a = a0 + sign * sweep * (1 - k) ** 1.4, r = 1 + (r0 - 1) * (0.35 * k + 0.65 * e);
      pts.push(V(Math.cos(a) * r * 4.85, ring.y + (place.p.y - ring.y) * e + (place.orb ? 0.25 : 1.1) * Math.sin(Math.PI * k), Math.sin(a) * r * 3.6));
    }
    if (place.orb) while (pts.length > 2 && pts.at(-2).distanceTo(place.p) < place.r * 0.8) pts.pop(); // stop just inside the figure
    const u = ring.nearest(pts[0].x, pts[0].z);
    pts[0].copy(ring.at(u));
    return { u, pts: out ? pts.reverse() : pts };
  },
  // Printed traces: straight lines and 45 degree bends on the floor, then straight up into the figure.
  circuit(place, out) {
    const ring = RINGS.circuit, s = out ? 1 : -1, y = ring.y, p = place.p;
    let mid;
    if (place.orb) {
      const back = p.z < -3, u0 = ring.nearest(p.x, back ? -1.95 : p.z), t = ring.tangent(u0), pad = V(p.x, y, p.z).addScaledVector(t, s * 0.13);
      if (back) pad.set(p.x + Math.sign(p.x) * s * 0.13 * (p.x > 0 ? 1 : -1), y, p.z);
      const u = u0 + s * 0.34 / ring.len, a = ring.at(u);
      if (back) { const z = a.z - 0.05, c = 0.45, sx = Math.sign(p.x); mid = [a, V(a.x + sx * 0.25, y, z), V(pad.x - sx * c, y, z), V(pad.x, y, z - c), pad]; }
      else mid = [a, ...diagonal(a, pad, y), pad];
      const pts = [...mid, V(pad.x, Math.max(y + 0.1, p.y - place.r * 0.8), pad.z)];
      return { u, pts: out ? round(pts).reverse() : round(pts) };
    }
    const side = Math.abs(p.x) > 1.5 && p.z < 0, edge = side ? V(Math.sign(p.x) * 3.42, 0, p.z) : V(p.x, 0, 2.36);
    const u0 = ring.nearest(edge.x * 1.01, side ? p.z : 9), t = ring.tangent(u0), u = u0 + s * 0.42 / ring.len, a = ring.at(u);
    const lane = t.clone().multiplyScalar(s * 0.14), e = edge.clone().add(lane), foot = e.clone().setY(y);
    const top = place.port ? [e.clone().setY(0.42), e.clone().setY(p.y - 0.12).setZ(p.z + 0.62), p.clone()] : [e.clone().setY(0.37), p.clone().add(lane).setY(0.37), p.clone().add(lane.multiplyScalar(0.4)).setY(p.y + 0.1)]; // to a socket: over the chips
    const pts = [a, ...diagonal(a, foot, y), foot, ...top];
    return { u, pts: out ? round(pts).reverse() : round(pts) };
  },
};
function diagonal(a, b, y) { // leave the ring at 45 degrees, then go straight
  const dx = b.x - a.x, dz = b.z - a.z, m = Math.min(Math.abs(dx), Math.abs(dz));
  return m < 0.02 ? [] : [V(a.x + Math.sign(dx) * m, y, a.z + Math.sign(dz) * m)];
}

export const branch = (mode, place, out) => WAYS[mode](place, out);

// Whole trip from one place to another over the ring.
export function trip(mode, from, to) {
  if (mode === 'galaxy' && from.orb) return trip(mode, to, from).reverse(); // both ways along the same arm
  const a = branch(mode, from, mode !== 'galaxy' || !from.orb), b = branch(mode, to, false);
  return [...a.pts, ...RINGS[mode].arc(a.u, b.u).slice(1, -1), ...b.pts];
}
export const loop = mode => RINGS[mode].arc(0, 0.99999);

// The same number of points for every road, evenly spaced, so that everything on it moves at a steady speed.
export function resample(pts, out = new Float32Array(N * 3)) {
  let total = 0;
  const acc = pts.map((p, i) => (total += i ? p.distanceTo(pts[i - 1]) : 0));
  let j = 0;
  for (let i = 0; i < N; i++) {
    const d = total * i / (N - 1);
    while (j < pts.length - 2 && acc[j + 1] < d) j++;
    const f = Math.min(1, Math.max(0, (d - acc[j]) / Math.max(1e-6, acc[j + 1] - acc[j]))), a = pts[j], b = pts[j + 1];
    out[i * 3] = a.x + (b.x - a.x) * f; out[i * 3 + 1] = a.y + (b.y - a.y) * f; out[i * 3 + 2] = a.z + (b.z - a.z) * f;
  }
  return { points: out, length: total };
}
export { bezier };

// ------------------------------------------------------------------ all roads in one texture that every shader reads
export class Routes {
  constructor() {
    this.data = new Float32Array((N + 1) * ROWS * 4);
    this.tex = new THREE.DataTexture(this.data, N + 1, ROWS, THREE.RGBAFormat, THREE.FloatType);
    this.tex.needsUpdate = true;
    this.globe = new THREE.Matrix4(); // where the Earth is now
    this.free = Array.from({ length: ROWS }, (_, i) => ROWS - 1 - i);
    this.old = []; // rows with particles still on them
    this.rows = new Map();
  }
  open(key, now) {
    let r = this.rows.get(key);
    if (r) return r;
    while (this.old.length && this.old[0][1] < now) this.free.push(this.old.shift()[0]);
    if (!this.free.length) return null;
    r = { row: this.free.pop(), to: new Float32Array(N * 3), from: null, len: 1, dim: 1, stamp: null };
    this.rows.set(key, r);
    return r;
  }
  close(key, now) {
    const r = this.rows.get(key);
    if (r) { this.rows.delete(key); this.old.push([r.row, now + LINGER]); }
  }
  shape(r, pts) { r.len = resample(pts, r.to).length; }
  // k < 1 while the roads are changing from one animation to another
  write(r, k) {
    const o = r.row * (N + 1) * 4, d = this.data, a = r.from, b = r.to;
    for (let i = 0; i < N; i++) d[o + i * 4 + 3] = r.globe ? 1 + (r.w ? r.w[i] : 1) : 0; // more than nothing: drawn in the turning frame of the Earth; the rest is its brightness there
    for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) { const v = b[i * 3 + c]; d[o + i * 4 + c] = a && k < 1 ? a[i * 3 + c] + (v - a[i * 3 + c]) * k : v; }
    this.meta(r);
  }
  meta(r) { const o = (r.row * (N + 1) + N) * 4; this.data[o] = r.dim; this.data[o + 1] = r.len; this.tex.needsUpdate = true; }
  freeze(r) { // remember where the road is now, to bend it from there
    const o = r.row * (N + 1) * 4;
    r.from ??= new Float32Array(N * 3);
    for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) r.from[i * 3 + c] = this.data[o + i * 4 + c];
  }
  at(r, s, out) {
    const x = Math.min(1, Math.max(0, s)) * (N - 1), i = Math.min(N - 2, Math.floor(x)), f = x - i, o = (r.row * (N + 1) + i) * 4, d = this.data;
    return out.set(d[o] + (d[o + 4] - d[o]) * f, d[o + 1] + (d[o + 5] - d[o + 1]) * f, d[o + 2] + (d[o + 6] - d[o + 2]) * f);
  }
}
