// Two fingers on a trackpad and the wheel of a mouse arrive as the same event, and nothing in it says which one it was.
// They differ in their steps: a trackpad gives whole pixels, small at first and sideways too; a wheel gives notches, 40 pixels
// each or a fraction of that with a long tail (4.000244140625). The first event of a movement decides, a clear sign corrects it.
const PAUSE = 180; // ms without events: a new movement
const whole = v => Math.abs(v - Math.round(v)) < 1e-6;

export class Gestures {
  constructor() { this.at = -Infinity; this.wheel = false; }

  // What the movement wants from the camera: turn, slide or zoom.
  of(e, now) {
    if (e.ctrlKey) return 'zoom'; // a pinch: the browser marks it with ctrl
    const fresh = now - this.at > PAUSE, long = Math.abs(e.deltaY) || Math.abs(e.deltaX); // with Shift macOS turns a wheel sideways
    this.at = now;
    if (e.deltaMode !== 0 || !whole(e.deltaX) || !whole(e.deltaY)) this.wheel = true;
    else if ((e.deltaX && e.deltaY) || long % 40) this.wheel = false;
    else if (fresh) this.wheel = long > 0; // whole notches from the very start
    return this.wheel ? 'zoom' : e.shiftKey ? 'slide' : 'turn';
  }
}
