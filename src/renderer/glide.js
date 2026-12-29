// After the button is released the picture runs on for a moment, so that a throw does not end like a wall. It is short, and it is
// measured in time, not in frames: at 30 and at 60 frames per second it takes equally long and leads to the same place.
export const GLIDE = 0.15;  // seconds
const LOOK = 50;            // ms before the release that tell how fast the hand was
const STOOD = 34;           // ms without a movement: the hand had stopped, nothing runs on

export class Glide {
  constructor() { this.stop(); }
  stop() { this.trail = []; this.t = GLIDE; this.v = [0, 0]; }

  // the hand moved by this many pixels
  move(dx, dy, now) { this.trail.push([now, dx, dy]); if (this.trail.length > 64) this.trail.shift(); }

  release(now) {
    const last = this.trail.filter(p => now - p[0] < LOOK), stood = !last.length || now - last.at(-1)[0] > STOOD;
    this.v = stood ? [0, 0] : [1, 2].map(k => last.reduce((sum, p) => sum + p[k], 0) / LOOK * 1000);
    this.trail = [];
    this.t = stood ? GLIDE : 0;
  }

  // how many pixels the picture runs on in this frame, or null when it stands. The speed falls to nothing as (1 - t)², and this is the way between two moments.
  step(dt) {
    if (this.t >= GLIDE) return null;
    const way = t => GLIDE / 3 * (1 - (1 - t / GLIDE) ** 3), from = this.t;
    this.t = Math.min(GLIDE, from + dt);
    const s = way(this.t) - way(from);
    return [this.v[0] * s, this.v[1] * s];
  }
}
