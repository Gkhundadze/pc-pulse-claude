import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export const LOW = 0.3; // the camera stays this high above the floor, where there is one
const TILT = 0.2, NEAR = 0.6; // where the soft stop begins: radians before the end of a turn, units above the floor
const POLE = 0.03;
const offset = new THREE.Vector3();

// A way towards a wall that is `room` away: exact until the last `zone`, then slower and slower. It never arrives and never hits.
// Many small steps lead to the same place as one big step, so it does not depend on the frame rate.
export function ease(room, way, zone) {
  if (room <= 0) return 0;
  const open = Math.max(0, room - zone);
  return way <= open ? way : open + (room - open) * (1 - Math.exp(-(way - open) / zone));
}

// The place from which all these balls [x, y, z, radius] are seen in a free space of w × h pixels. `f` is the focal length in
// pixels, `dir` leads from the scene to the camera.
export function fit(balls, at, dir, w, h, f) {
  const back = dir.clone().normalize(), right = new THREE.Vector3(0, 1, 0).cross(back).normalize(), up = back.clone().cross(right);
  const seen = balls.map(([x, y, z, r]) => { offset.set(x, y, z).sub(at); return { x: Math.abs(offset.dot(right)) + r, y: offset.dot(up), z: offset.dot(back), r }; });
  const need = s => Math.max(...seen.map(p => p.z + Math.max(p.x * f / (w / 2), (Math.abs(p.y - s) + p.r) * f / (h / 2))));
  let a = -6, b = 6;
  for (let i = 0; i < 40; i++) { const l = a + (b - a) / 3, r = b - (b - a) / 3; if (need(l) <= need(r)) b = r; else a = l; }
  const target = at.clone().addScaledVector(up, (a + b) / 2);
  return { at: target, pos: target.clone().addScaledVector(back, need((a + b) / 2)) };
}

// The camera controls of three.js with softer manners: no wall at the floor, and going away brings the scene back to the middle.
export class Orbit extends OrbitControls {
  floor = LOW;  // null: no floor, the scene can be seen from below as well
  home = null;  // { at, pos }: the view of the whole scene

  angle() { offset.copy(this.object.position).sub(this.target); return Math.acos(THREE.MathUtils.clamp(offset.y / offset.length(), -1, 1)); }
  lowest() { return this.floor === null ? Math.PI - POLE : Math.acos(THREE.MathUtils.clamp((this.floor - this.target.y) / this.getDistance(), -1, 1)); }
  // how far down the camera really goes when it is asked to go down by `way`
  down(way, from = this.object.position.y) { return this.floor === null || way <= 0 ? way : ease(from - this.floor, way, NEAR); }

  _rotateUp(angle) {
    const phi = this.angle() + this._sphericalDelta.phi;
    super._rotateUp(angle < 0 ? -ease(this.lowest() - phi, -angle, TILT) : ease(phi - POLE, angle, TILT));
  }

  _pan(dx, dy) {
    const was = this._panOffset.y;
    super._pan(dx, dy);
    this._panOffset.y = was - this.down(was - this._panOffset.y, this.object.position.y + was);
  }

  _dollyIn(k) {
    if (k > 1) { this._dollyOut(1 / k); return; }
    const r = this.getDistance(), way = r - this._clampDistance(r * this._scale * k);
    const slope = this._performCursorZoom ? -this._dollyDirection.y : (this.object.position.y - this.target.y) / r, drop = slope * way;
    super._dollyIn(drop > 0 ? (r - way * this.down(drop) / drop) / (r * this._scale) : k);
  }

  _dollyOut(k) {
    if (k > 1) { this._dollyIn(1 / k); return; }
    this._performCursorZoom = false; // coming closer goes to the pointer, going away does not start from it
    super._dollyOut(k);
    if (!this.home || k === 1) return;
    const left = Math.log(this.home.pos.distanceTo(this.home.at) / this.getDistance());
    offset.copy(this.home.at).sub(this.target).multiplyScalar(1 - Math.exp(Math.log(k) / Math.max(left, 0.3)));
    this.target.add(offset);
    this.object.position.add(offset);
  }
}
