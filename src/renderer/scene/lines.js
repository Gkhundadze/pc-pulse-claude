import * as THREE from 'three';
import { bezier } from './routes.js';

// Every program has its own line to the internet: program -> network card -> router -> provider -> stations on the way -> server.
// Lines run side by side in fixed lanes, one lane per seat, and every station has one port per lane.
export const LANES = 10, OTHERS = 9; // nine programs and one lane for everything that is not on the screen
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const mid = lane => lane - (LANES - 1) / 2;
const mix = THREE.MathUtils.lerp, soft = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);

export const CARD = { at: V(1.95, 1.06, 1.28), axis: V(1, 0, 0), step: 0.135 };
export const ROUTER = { at: V(4.98, 1.92, -3.75), axis: V(0.94, 0, 0.34).normalize(), step: 0.165 };
export const port = (hub, lane, out = V()) => out.copy(hub.at).addScaledVector(hub.axis, mid(lane) * hub.step);

// where the line of a program lies on the ring road: across, up
export const ringLane = (mode, lane) => {
  if (mode === 'galaxy') return [mid(lane) * 0.12, 0.05 * (lane % 2 ? 1 : -1)];
  if (mode === 'circuit') return [mid(lane) * 0.092, 0.03];
  const a = lane / LANES * Math.PI * 2;
  return [Math.cos(a) * 0.25, Math.sin(a) * 0.25]; // fibres in a glass cable
};

// network card -> router, through the air
export function airLine(lane) {
  const a = port(CARD, lane), b = port(ROUTER, lane), w = mid(lane) * 0.075;
  return bezier(a, a.clone().lerp(b, 0.25).addScaledVector(UP, 1.25).addScaledVector(CARD.axis, w), a.clone().lerp(b, 0.72).addScaledVector(UP, 0.95).addScaledVector(ROUTER.axis, w), b, 40);
}
// network card -> router, wound around the Ethernet cable
export function cableLine(lane, path) {
  const base = bezier(...path, 60), a = port(CARD, lane), b = port(ROUTER, lane), out = [];
  base.forEach((p, i) => {
    const dir = base[Math.min(60, i + 1)].clone().sub(base[Math.max(0, i - 1)]).normalize(), side = dir.clone().cross(UP).normalize(), up = side.clone().cross(dir);
    const t = lane / LANES * Math.PI * 2 + i * 0.09;
    out.push(p.clone().addScaledVector(side, Math.cos(t) * 0.15).addScaledVector(up, Math.sin(t) * 0.15 + 0.06));
  });
  const s = out[4], e = out[56];
  return [...bezier(a, a.clone().add(V(0.9, 0.35, 0.1)), s.clone().add(V(-0.1, 0.9, 0)), s, 16), ...out.slice(5, 56), ...bezier(e, e.clone().add(V(0.1, 0.8, 0)), b.clone().add(V(0, -0.6, 0.5)), b, 16)];
}

// ------------------------------------------------------------------ on the globe, in its own turning frame
export const toVec = (lat, lon, r = 1) => {
  const a = lat * Math.PI / 180, b = lon * Math.PI / 180;
  return V(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)).multiplyScalar(r);
};
export const MAST = 0.72; // height of the provider's station above the ground
export function station(at, radius, step = 0.165) {
  const n = toVec(at[0], at[1]);
  return { n, at: n.clone().multiplyScalar(radius + MAST), axis: UP.clone().cross(n).normalize(), step };
}
// router -> provider; `hub` is the station in world space
export function trunkLine(lane, hub) {
  const a = port(ROUTER, lane), b = port(hub, lane), w = mid(lane), d = a.distanceTo(b);
  return bezier(a, a.clone().add(V(0.35 + w * 0.1, 1.2 + d * 0.12, -d * 0.16)), b.clone().addScaledVector(hub.n, 1 + d * 0.13).addScaledVector(hub.axis, w * 0.1), b, 48);
}
const slerp = (a, b, ang, s, out) => (ang < 0.02 ? out.copy(a).lerp(b, s).normalize() : out.copy(a).multiplyScalar(Math.sin((1 - s) * ang) / Math.sin(ang)).addScaledVector(b, Math.sin(s * ang) / Math.sin(ang)).normalize());

// One leg between two stations along the curve of the Earth. Over land it is an arc; a cable in the sea keeps to the surface.
// from: height at its start; shift(s, side, dir): what to add sideways
export function legLine(n0, n1, sea, radius, height, steps, from = height, shift = null) {
  const ang = n0.angleTo(n1), pts = [], dir = V(), next = V(), side = V();
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    slerp(n0, n1, ang, Math.min(s, 0.985), dir); slerp(n0, n1, ang, Math.min(s, 0.985) + 0.015, next);
    side.copy(dir).cross(next.sub(dir));
    if (side.lengthSq() < 1e-14) side.copy(dir).cross(UP); // both ends stand on the same spot
    side.normalize();
    slerp(n0, n1, ang, s, dir);
    const base = mix(from, height, sea ? soft(s, 0, 0.2) : s), h = sea ? mix(base, 0.024, soft(s, 0.02, 0.16) * (1 - soft(s, 0.84, 0.98))) : base + Math.sin(Math.PI * s) * Math.min(0.75, 0.02 + ang * 0.24);
    const p = dir.clone().multiplyScalar(radius + h);
    if (shift) { shift(s, side, p); if (p.length() < radius + h) p.setLength(radius + h); } // aside, but never into the ground
    pts.push(p);
  }
  return pts;
}

// provider -> station -> station -> server. stops: [{ n: direction from the middle of the Earth }], off: how far aside this program runs on each leg.
// Returns the points, the index of every stop among them, and the leg each point belongs to.
export function wayLine(lane, hub, stops, off, sea, radius, height) {
  const pts = [], marks = [], leg = [];
  let from = hub.n;
  stops.forEach((stop, k) => {
    const first = k === 0, steps = Math.max(10, Math.min(56, Math.round(from.angleTo(stop.n) * 46) + 10));
    let flip = 0;
    const line = legLine(from, stop.n, sea[k], radius, height, steps, first ? MAST : height, (s, side, p) => {
      flip ||= side.dot(hub.axis) < 0 ? -1 : 1; // the lanes keep their order when they leave the provider
      const out = off[k] * (0.3 + 0.7 * soft(s, 0, 0.22) * (1 - soft(s, 0.78, 1)));
      if (first) p.addScaledVector(hub.axis, mid(lane) * hub.step * (1 - soft(s, 0, 0.35))).addScaledVector(side, flip * out * soft(s, 0, 0.35));
      else p.addScaledVector(side, out);
    });
    for (const p of first ? line : line.slice(1)) { pts.push(p); leg.push(k); }
    marks.push(pts.length - 1);
    from = stop.n;
  });
  return { pts, marks, leg };
}
