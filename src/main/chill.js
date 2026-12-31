'use strict';
// The chill mode, chosen by hand and by the battery. What the user chose is kept apart and is never changed by the battery:
// away from the charger the app goes easy by itself, and on the charger everything is again as it was chosen. Who wants the
// full picture on battery all the same can ask for it, and that holds until the charger comes or goes.
class Chill {
  constructor(chosen = false) { this.chosen = !!chosen; this.battery = false; this.wish = null; }
  get on() { return this.battery ? this.wish ?? true : this.chosen; }
  get auto() { return this.battery && this.on && !this.chosen; } // it is on only because of the battery

  // battery: { ac } as measured, or null when there is none. Returns whether something changed.
  plug(battery) {
    const now = !!battery && battery.ac === false;
    if (now === this.battery) return false;
    this.battery = now; this.wish = null;
    return true;
  }
  // The button. Returns the choice to keep, or null when it is only for this time.
  toggle() {
    if (this.battery) { this.wish = !this.on; return null; }
    this.chosen = !this.chosen;
    return this.chosen;
  }
}
module.exports = { Chill };
