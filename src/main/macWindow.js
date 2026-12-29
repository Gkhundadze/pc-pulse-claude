'use strict';
// Full screen on a Mac is an animation of its own, and a window that is told something else meanwhile gets lost: it stays
// black or in the wrong place. So the app says only where the window should end up, and this takes it there step by step.
class MacWindow {
  constructor(win, display, onChange = () => {}, wait = 4000) {
    Object.assign(this, { win, display, onChange, wait });
    this.goal = null;      // full | window | hidden | min
    this.shown = 'full';   // how it looked before it was hidden
    this.busy = false;
    for (const e of ['enter-full-screen', 'leave-full-screen']) win.on(e, () => this.settled(e === 'enter-full-screen'));
    win.on('restore', () => { if (this.goal === 'min') this.back(); });
  }

  get away() { return this.goal === 'hidden' || this.goal === 'min'; }

  go(goal) {
    if (goal === 'full' || goal === 'window') this.shown = goal;
    this.goal = goal;
    this.step();
  }
  back() { this.go(this.shown); }

  settled(full) {
    const mine = this.busy;
    clearTimeout(this.timer);
    this.busy = false;
    if (!mine) this.goal = this.shown = full ? 'full' : 'window'; // macOS or the user did it
    else this.step();
    this.onChange();
  }

  turn(full) {
    this.busy = true;
    this.timer = setTimeout(() => { this.busy = false; this.onChange(); }, this.wait); // macOS refused and says nothing
    this.win.setFullScreen(full);
  }

  step() {
    const { win } = this;
    if (this.busy || win.isDestroyed()) return;
    const d = this.display(), full = win.isFullScreen();
    if (this.goal === 'full') {
      const b = win.getBounds(), here = b.x + b.width / 2 >= d.bounds.x && b.x + b.width / 2 < d.bounds.x + d.bounds.width && b.y + b.height / 2 >= d.bounds.y && b.y + b.height / 2 < d.bounds.y + d.bounds.height;
      if (full && !here) { this.turn(false); return; } // it has to leave before it can move to another screen
      if (!full) win.setBounds(d.workArea);
      win.show();
      win.focus();
      if (!full) this.turn(true);
      return;
    }
    if (full) { this.turn(false); return; }
    if (this.goal === 'window') {
      const a = d.workArea;
      win.setBounds({ x: a.x + Math.round(a.width * 0.12), y: a.y + Math.round(a.height * 0.1), width: Math.round(a.width * 0.76), height: Math.round(a.height * 0.8) });
      win.show();
      win.focus();
    } else if (this.goal === 'hidden') win.hide();
    else if (this.goal === 'min') win.minimize();
    this.onChange();
  }
}

module.exports = { MacWindow };
