// Runs the frames of the scene, and none while nobody can see the window: hidden, in the Dock, on another desktop, fully
// covered by other windows, or with the screen off. What arrives meanwhile is kept and shown on return.
const KEPT = 240; // as many as the charts show

export class Frames {
  constructor(doc, draw, { request = f => requestAnimationFrame(f), cancel = id => cancelAnimationFrame(id), back = () => {} } = {}) {
    Object.assign(this, { doc, draw, request, cancel, back, id: null, missed: [] });
    doc.addEventListener('visibilitychange', () => this.sync());
    this.sync();
  }
  get asleep() { return this.doc.hidden; }
  sync() {
    if (this.asleep) { if (this.id !== null) this.cancel(this.id); this.id = null; return; }
    if (this.id !== null) return;
    this.next();
    const list = this.missed;
    this.missed = [];
    if (list.length) this.back(list);
  }
  next() { this.id = this.request(now => { this.next(); this.draw(now); }); }
  // Returns true when the message has to wait.
  keep(s) {
    if (!this.asleep) return false;
    this.missed.push(s);
    if (this.missed.length > KEPT) this.missed.shift();
    return true;
  }
}
