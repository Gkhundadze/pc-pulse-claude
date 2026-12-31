'use strict';
// Who uses the energy of a Mac.
// Measured: watts from the charger, into or out of the battery, of the whole computer, of the processor, of the graphics and of the memory, and the energy the processor spent on each process of the user.
// Worked out (≈): the graphics are divided between programs by the time they kept them busy, the memory by what they used of both.
// What no program explains (the screen, disk, Wi-Fi, other parts of the chip, losses) is the rest, so programs and rest together are always exactly the whole.
const CALM = 4;            // seconds over which the shown watts are averaged
const STEP = 5, KEEP = 60; // the last five minutes, in pieces of five seconds
const STAYS = new Set(['com.apple.finder', 'finder']); // macOS opens it again at once

class Energy {
  constructor() { this.now = new Map(); this.clear(); }
  clear() { this.past = []; this.piece = null; }

  // apps: [{ id, title, kindId, watts, gpu }]. Returns null when there is nothing to divide.
  add(t, apps) {
    const p = t.power, n = v => typeof v === 'number' && Number.isFinite(v);
    if (!p || !n(p.system) || p.system <= 0 || !n(p.cpu)) { this.clear(); this.now.clear(); this.sys = this.charger = this.cell = undefined; return null; }
    const dt = Math.min(5, t.dt), k = this.sys === undefined ? 1 : 1 - Math.exp(-dt / CALM), ease = (old, v) => (old ?? 0) + (v - (old ?? 0)) * k;
    this.sys = ease(this.sys, p.system); this.cpu = ease(this.cpu, p.cpu); this.gpu = ease(this.gpu, p.gpu ?? 0); this.ram = ease(this.ram, p.dram ?? 0);
    this.charger = n(p.charger) ? ease(this.charger, p.charger) : undefined; this.cell = n(p.cell) ? ease(this.cell, p.cell) : undefined;
    const here = new Set(apps.map(a => a.id));
    for (const id of this.now.keys()) if (!here.has(id)) this.now.delete(id);
    for (const a of apps) { const o = this.now.get(a.id); this.now.set(a.id, { cpu: ease(o?.cpu, a.watts), gpu: ease(o?.gpu, a.gpu) }); }

    // the sensors do not look at the same instant: a part is never larger than the whole it belongs to
    const sum = f => [...this.now.values()].reduce((v, o) => v + f(o), 0), cpus = sum(o => o.cpu), busy = sum(o => o.gpu);
    const fit = cpus > this.cpu && cpus > 0 ? this.cpu / cpus : 1, draw = busy > 0.5 ? this.gpu / Math.max(busy, 1) : 0;
    const chip = this.cpu + this.gpu, mem = chip > 0 ? 1 + this.ram / chip : 1;
    const watts = new Map([...this.now].map(([id, o]) => [id, (o.cpu * fit + o.gpu * draw) * mem])), all = [...watts.values()].reduce((a, b) => a + b, 0);
    if (all > this.sys) for (const [id, w] of watts) watts.set(id, w * this.sys / all);
    const used = Math.min(all, this.sys);

    const b = t.battery, on = !!b && !b.ac, source = this.source(b, t.ports);
    if (source !== this.was || (this.at && Date.now() - this.at > 60000)) this.clear(); // another source, or the computer slept
    if (this.was !== undefined && on !== (this.was === 'battery')) { this.charger = n(p.charger) ? p.charger : undefined; this.cell = n(p.cell) ? p.cell : undefined; } // the plug: at once, not slowly
    this.was = source; this.at = Date.now();
    this.keep(dt, watts);
    const mean = this.mean();
    const list = apps.map(a => ({ id: a.id, title: a.title, watts: watts.get(a.id), mean: mean.apps.get(a.id) ?? 0, closes: a.kindId !== 'system' && !STAYS.has(a.id) })).sort((x, y) => y.watts - x.watts);
    const left = on && n(b.left) && mean.secs >= 20 ? b.left / mean.system * 60 : null; // minutes
    return { system: this.sys, charger: b?.ac ? this.charger ?? null : null, cell: b ? this.cell ?? null : null, source, on, rest: this.sys - used, apps: list, left, full: mean.full, tip: on && mean.full && n(b.left) ? advise(b.left, mean.system, list) : null };
  }

  source(b, ports) {
    if (!b) return 'mains';
    if (!b.ac) return 'battery';
    const usb = ports?.usbc?.findIndex(Boolean) ?? -1;
    return ports?.magsafe || usb < 0 ? 'magsafe' : `usb${Math.min(usb, 1) + 1}`;
  }

  keep(dt, watts) {
    const o = this.piece ??= { secs: 0, system: 0, apps: new Map() };
    o.secs += dt; o.system += this.sys * dt;
    for (const [id, w] of watts) o.apps.set(id, (o.apps.get(id) ?? 0) + w * dt);
    if (o.secs >= STEP) { this.past.push(o); this.piece = null; if (this.past.length > KEEP) this.past.shift(); }
  }
  mean() {
    const list = this.piece ? [...this.past, this.piece] : this.past, secs = list.reduce((v, o) => v + o.secs, 0), apps = new Map();
    for (const o of list) for (const [id, j] of o.apps) apps.set(id, (apps.get(id) ?? 0) + j / secs);
    return { secs, full: this.past.length >= KEEP, system: list.reduce((v, o) => v + o.system, 0) / secs, apps };
  }
}

// How much longer the battery would last without the hungriest program that can be closed: only when it is more than ten minutes, in steps of five.
function advise(left, system, apps) {
  const top = apps.filter(a => a.closes && a.mean < system).sort((a, b) => b.mean - a.mean)[0];
  if (!top || !(system > 0)) return null;
  const more = (left / (system - top.mean) - left / system) * 60;
  return more > 10 ? { id: top.id, title: top.title, minutes: Math.round(more / 5) * 5 } : null;
}

module.exports = { Energy, advise };
