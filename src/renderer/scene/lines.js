import * as THREE from 'three';
import { bezier } from './routes.js';

// Every program has its own line to the internet: program -> network card -> router -> provider -> country.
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
export function station(at, radius) {
  const n = toVec(at[0], at[1]);
  return { n, at: n.clone().multiplyScalar(radius + MAST), axis: UP.clone().cross(n).normalize(), step: 0.165 };
}
// router -> provider; `hub` is the station in world space
export function trunkLine(lane, hub) {
  const a = port(ROUTER, lane), b = port(hub, lane), w = mid(lane), d = a.distanceTo(b);
  return bezier(a, a.clone().add(V(0.35 + w * 0.1, 1.2 + d * 0.12, -d * 0.16)), b.clone().addScaledVector(hub.n, 1 + d * 0.13).addScaledVector(hub.axis, w * 0.1), b, 48);
}
// provider -> country, along the curve of the Earth
export function groundLine(lane, hub, to, radius) {
  const n1 = toVec(to[0], to[1]), ang = hub.n.angleTo(n1), w = mid(lane), pts = [], dir = V(), next = V();
  const slerp = (s, out) => (ang < 0.03 ? out.copy(hub.n).lerp(n1, s).normalize() : out.copy(hub.n).multiplyScalar(Math.sin((1 - s) * ang) / Math.sin(ang)).addScaledVector(n1, Math.sin(s * ang) / Math.sin(ang)).normalize());
  let flip = 0;
  for (let i = 0; i <= 56; i++) {
    const s = i / 56;
    slerp(s, dir); slerp(Math.min(1, s + 0.01), next);
    if (s > 0.98) slerp(1, next), slerp(0.98, dir);
    const side = ang < 0.12 ? hub.axis.clone() : dir.clone().cross(next.sub(dir)).normalize();
    flip ||= side.dot(hub.axis) < 0 ? -1 : 1;
    slerp(s, dir);
    const h = mix(radius + MAST, radius * 1.012, s) + Math.sin(Math.PI * s) * (0.05 + ang * 0.26);
    const away = hub.axis.clone().multiplyScalar(hub.step).lerp(side.multiplyScalar(flip * mix(0.12, 0.03, soft(s, 0.45, 1))), soft(s, 0, 0.3));
    pts.push(dir.clone().multiplyScalar(h).addScaledVector(away, w));
  }
  return pts;
}
