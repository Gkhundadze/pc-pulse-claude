// Two fingers on a trackpad and the wheel of a mouse arrive as the same event, and nothing in it says which one it was.
// They differ in their steps: a trackpad gives whole pixels, small at first and sideways too; a wheel gives notches, 40 pixels
// each or a fraction of that with a long tail (4.000244140625). The first event of a movement decides, a clear sign corrects it.
const PAUSE = 180; // ms without events: a new movement
const whole = v => Math.abs(v - Math.round(v)) < 1e-6;

// When the fingers leave the trackpad macOS goes on sending steps for another second or two, each a little smaller than the one before.
// The page is not told that the fingers are gone, but a hand never slows down so evenly: such a run is faded out and then ignored.
const EVEN = 150, GONE = 450; // ms an even fall may last at full strength, and until it counts for nothing
const STEADY = 900;          // ms in which the steps would fall to a third if the fall were too slow to be one

export class Gestures {
  constructor() { this.at = -Infinity; this.wheel = false; this.run = null; this.share = 1; }

  // How much of this step came from the fingers: 1 all of it, 0 nothing, they are gone.
  fingers(e, now) {
    const len = Math.hypot(e.deltaX, e.deltaY), r = this.run, x = e.deltaX, y = e.deltaY;
    const goesOn = r && now - r.at < PAUSE && x * r.x + y * r.y > 0.8 * len * Math.hypot(r.x, r.y), up = goesOn && len > r.len + 0.01;
    // a bigger step means fingers; after they were thought to be gone, one clearly bigger or a few slightly bigger ones do
    if (!goesOn || (up && !(r.gone && len <= r.len * 1.2 + 1 && ++r.ups < 3))) { this.run = { at: now, since: now, top: len, len, x, y, ups: 0, gone: false }; return 1; }
    Object.assign(r, { at: now, len, x, y });
    if (r.gone) return 0;
    const age = now - r.since, slow = r.top * Math.exp(-age / STEADY);
    if (len > slow + 0.5 || (len === r.top && age > GONE)) { Object.assign(r, { top: len, since: now }); return 1; } // the fall is too slow to be one
    if (len === r.top) return 1;
    const share = Math.max(0, Math.min(1, 1 - (age - EVEN) / (GONE - EVEN)));
    r.gone = share === 0;
    return share;
  }

  // What the movement wants from the camera: turn, slide or zoom.
  of(e, now) {
    if (e.ctrlKey) return 'zoom'; // a pinch: the browser marks it with ctrl
    const fresh = now - this.at > PAUSE, long = Math.abs(e.deltaY) || Math.abs(e.deltaX); // with Shift macOS turns a wheel sideways
    this.at = now;
    if (e.deltaMode !== 0 || !whole(e.deltaX) || !whole(e.deltaY)) this.wheel = true;
    else if ((e.deltaX && e.deltaY) || long % 40) this.wheel = false;
    else if (fresh) this.wheel = long > 0; // whole notches from the very start
    this.share = this.wheel ? 1 : this.fingers(e, now);
    return this.wheel ? 'zoom' : e.shiftKey ? 'slide' : 'turn';
  }
}
