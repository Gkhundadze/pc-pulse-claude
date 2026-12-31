// When the graphics card has no strength left, the picture becomes lighter by itself, as in the chill mode. A lighter picture
// frees the card, so "it is free again" says nothing about the full picture: that has to be tried. It is tried rarely, and
// after every failure twice as rarely, or the picture would jump back and forth for ever.
const HOT = 92, FREE = 85, TICKS = 5, FIRST = 60e3, LONGEST = 16 * 60e3;

export class Relief {
  constructor() { this.on = false; this.hot = 0; this.wait = FIRST; this.since = -Infinity; }

  // util: load of the card in percent, now: ms, own: our own stress test loads the card on purpose. Returns whether to go easy.
  tick(util, now, own = false) {
    if (own) { this.hot = 0; if (!this.on) this.since = now; return false; }
    this.hot = util > HOT ? this.hot + 1 : 0;
    if (this.on) {
      if (now - this.since >= this.wait && util < FREE) { this.on = false; this.since = now; this.hot = 0; }
    } else if (this.hot >= TICKS) {
      this.wait = now - this.since < FIRST ? Math.min(LONGEST, this.wait * 2) : FIRST; // soon after a try: it failed
      this.on = true; this.since = now; this.hot = 0;
    }
    return this.on;
  }
}
