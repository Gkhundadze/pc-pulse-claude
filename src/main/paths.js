'use strict';
const net = require('node:net');
const { cityOf, exchangeOf } = require('./cities');

// The way from the provider to a server: which networks the data passes, where, and what each of them is for.
const HOLD = 30 * 60e3, RETRY = 8 * 60e3, PATIENCE = 90e3, AT_ONCE = 2;
const CDN = /^(cloudflare|akamai|fastly|bunnyway|gcore|g-core|edgio|edgecast|cdn77|datacamp|stackpath|limelight)/i;
const CLOUD = /^(amazon|google|microsoft|oracle|digitalocean|hetzner|ovh|meta|apple|alibaba|tencent|ibm|linode|vultr|contabo|scaleway|leaseweb|yandex|valve|netflix)/i;
const SLUG = { amazon: 'amazon|aws|amzn', meta: 'facebook|fb|meta', microsoft: 'microsoft|msft|ms', akamai: 'akamai|as20940', google: 'google|goog', twitch: 'twitch|justintv' };

const rad = Math.PI / 180;
const distance = (a, b) => { // kilometres along the ground
  const h = Math.sin((b[0] - a[0]) * rad / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin((b[1] - a[1]) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
};
// Light in glass covers 200 km in a millisecond, and an answer has to go both ways. 300 km are allowed for not knowing where the computer stands.
const reachable = (home, at, ms) => ms === null || distance(home, at) - 300 <= (ms + 1) * 100;
const usual = (home, at, ms) => ms <= distance(home, at) / 100 * 3 + 35; // slower answers come from the far end of a tunnel and say nothing about this place

const AMERICA = new Set('US CA MX BR AR CL CO PE VE EC BO PY UY PA CR GT HN SV NI CU DO'.split(' ')), ISLANDS = new Set('GB IE IS JP TW PH ID AU NZ CY MT LK MG'.split(' '));
const land = cc => (AMERICA.has(cc) ? 'america' : ISLANDS.has(cc) ? cc : 'old world');
const bySea = (a, b) => !!(a && b) && land(a) !== land(b);

const slug = org => { const w = /[a-z0-9]+/.exec(org.toLowerCase())?.[0] ?? '?'; return SLUG[w] ?? w; };
const block = ip => (net.isIPv6(ip) ? ip.split(':').slice(0, 3).join(':') : ip.split('.').slice(0, 3).join('.')); // neighbours in the address book share their way

// Pure: the answers of the routers -> stations with a purpose. `home` is { at, cc, org } of the provider.
function build(trace, geo, home, learned = new Map()) {
  const own = geo.lookup(trace.ip), org = own.org ?? trace.ip, mine = new RegExp(`(^|[.-])(${slug(org)})[-.\\d]`);
  const hops = trace.hops.map(([, ip, ms, name]) => ({ ip, ms, name: name ?? null })).filter(h => !geo.lookup(h.ip).local);
  for (let i = hops.length - 1, low = trace.end ?? Infinity; i >= 0; i--) hops[i].ms = low = Math.min(low, hops[i].ms); // a busy router answers late, so a later quick answer corrects it
  const from = { at: home.at, cc: home.cc, ms: hops[0]?.ms ?? 0, city: null }, nodes = [];
  let last = from; // the last place known for sure
  const place = n => { if (n.at) last = n; };
  for (const h of hops) {
    const g = geo.lookup(h.ip), ix = exchangeOf(h.ip), gate = g.org === org || (!!h.name && org !== home.org && mine.test(h.name.split('.').slice(0, -2).join('.') + '.'));
    const who = gate ? org : ix ? ix.name : g.org;
    if (!who) continue;
    let city = ix?.city ?? cityOf(h.name) ?? learned.get(h.ip) ?? null;
    if (city && !reachable(home.at, city.at, h.ms)) city = null;
    const twin = !city && !gate && !ix && g.cc && learned.get(`${who}|${g.cc}`); // the same company in the same country, equally far away: the same station
    const same = twin && Math.abs(twin.ms - h.ms) < 5 && !g.wide;
    if (same) city = twin.city;
    if (who === home.org && org !== home.org && (!city || distance(city.at, home.at) < 500)) continue; // still at the provider's own station
    if (who === home.org && org === home.org) continue;
    const role = gate ? 'gate' : ix ? 'ix' : who === home.org ? 'core' : 'transit', prev = nodes.at(-1);
    let at = city?.at ?? null, cc = city?.cc ?? null, sure = !!city && !same;
    if (prev && prev.org === who && prev.role === role && (!city || prev.city === city || !prev.city)) {
      prev.n++;
      if (!prev.city && city) { if (h.ms - prev.ms < 4) learned.set(prev.ip, city); Object.assign(prev, { city, at, cc, sure }); place(prev); } // a nameless router next to one with a name: remembered for other ways
      continue;
    }
    if (!at && h.ms - last.ms < 4 && (gate || ix)) { at = last.at; cc = last.cc; city = last.city; } // the handover happens under one roof
    else if (!at && !g.wide && g.cc && geo.centers[g.cc] && reachable(home.at, geo.centers[g.cc], h.ms)) { at = geo.centers[g.cc]; cc = g.cc; }
    const n = { role, org: who, city, cc, at, sure, ms: h.ms, n: 1, ip: h.ip };
    nodes.push(n);
    place(n);
  }
  for (const n of nodes) if (n.sure && n.ms !== null) learned.set(`${n.org}|${n.cc}`, { city: n.city, ms: n.ms });

  // where the server itself stands
  const said = cityOf(trace.name), home1 = own.cc && geo.centers[own.cc], ms = trace.end, cdn = CDN.test(org);
  const end = { role: /^lb[-\d]|[.-]lb[-\d.]|loadbalanc/i.test(trace.name ?? '') ? 'balancer' : cdn ? 'cdn' : CLOUD.test(org) ? 'cloud' : 'server', org, ms, n: 1, end: true, sure: false, further: false, city: null, registered: own.cc };
  if (said && reachable(home.at, said.at, ms)) Object.assign(end, { city: said, at: said.at, cc: said.cc, sure: true });
  else if (ms !== null && ms - last.ms < 4 && (last !== from || org !== home.org)) Object.assign(end, { city: last.city, at: last.at, cc: last.cc });
  else if (home1 && !cdn && reachable(home.at, home1, ms)) Object.assign(end, { at: home1, cc: own.cc });
  else Object.assign(end, { city: last.city, at: last.at, cc: last.cc, further: true });
  end.near = end.cc !== own.cc; // the address belongs to another country, but the answer comes too quickly for it

  if (nodes.at(-1)?.role === 'gate' && !end.further && distance(last.at, end.at) < 80 && nodes.at(-1).at === last.at) nodes.pop(); // the door and the house are the same building

  // a router that does not say where it stands is drawn between its neighbours
  const all = [from, ...nodes, end];
  for (let i = 1; i < all.length - 1; i++) if (!all[i].at) {
    let j = i; while (!all[j].at) j++;
    const a = all[i - 1].at, b = all[j].at, k = 1 / (j - i + 1), turn = ((b[1] - a[1] + 540) % 360) - 180;
    all[i].at = [a[0] + (b[0] - a[0]) * k, a[1] + turn * k];
  }
  for (const [i, n] of all.entries()) if (i) {
    if (n.ms !== null && !n.end && !usual(home.at, n.at, n.ms)) n.ms = null;
    const before = all.slice(0, i).findLast(x => x.cc);
    n.sea = bySea(before?.cc, n.cc);
    const where = n.city?.id ?? n.cc ?? `?${all[i - 1].id ?? ''}`;
    n.id = n.end ? `e|${org}|${where}${n.further ? '+' : ''}` : `${n.role}|${n.org}|${where}`;
  }
  return { nodes, end };
}

// The way as far as the address book knows it, before it has been measured.
function guess(ip, geo, home) {
  const g = geo.lookup(ip), at = g.cc && geo.centers[g.cc];
  if (g.local || !at) return null;
  const org = g.org ?? ip;
  return { nodes: [], end: { id: `e|${org}|${g.cc}`, role: CDN.test(org) ? 'cdn' : CLOUD.test(org) ? 'cloud' : 'server', org, ms: null, n: 1, end: true, sure: false, further: false, near: false, city: null, registered: g.cc, at, cc: g.cc, sea: bySea(home.cc, g.cc), guess: true } };
}

class Paths {
  constructor({ geo, ask, resolve, now = Date.now }) {
    Object.assign(this, { geo, ask, resolve, now, enabled: true });
    this.names = new Map();
    this.clear();
  }
  clear() { this.map = new Map(); this.spots = new Map(); this.learned = new Map(); this.home = null; }

  // addresses worth knowing, the most important first
  want(ips) {
    if (!this.enabled) return;
    const t = this.now();
    let busy = 0;
    for (const r of this.map.values()) if (r.asked && t - r.asked < PATIENCE) busy++;
    for (const ip of ips) {
      if (busy >= AT_ONCE) return;
      const k = block(ip), r = this.map.get(k);
      if (r?.asked && t - r.asked < PATIENCE) continue;
      if (r && t - r.at < (r.trace?.hops.length ? HOLD : RETRY)) continue;
      this.map.set(k, { ...r, ip, asked: t, at: t });
      this.ask(ip);
      busy++;
    }
    if (this.map.size > 400) for (const [k, r] of this.map) if (t - r.at > HOLD) this.map.delete(k);
  }

  async ingest(m) {
    const k = block(m.ip), r = this.map.get(k);
    if (!r || !this.enabled) return;
    const names = await Promise.all([m.ip, ...m.hops.map(h => h[1])].map(ip => this.nameOf(ip)));
    if (this.map.get(k) !== r) return; // the network has changed meanwhile
    const trace = { ip: m.ip, end: m.end, name: names[0], hops: m.hops.map((h, i) => [...h, names[i + 1]]) };
    this.map.set(k, { ip: m.ip, at: this.now(), trace });
  }
  async nameOf(ip) {
    if (this.geo.lookup(ip).local) return null;
    if (!this.names.has(ip)) {
      if (this.names.size > 2000) this.names.clear();
      this.names.set(ip, this.resolve(ip).then(n => n?.[0] ?? null, () => null));
    }
    return this.names.get(ip);
  }

  of(ip, home) {
    const key = `${home.org}|${home.at}`;
    if (key !== this.home) { this.home = key; this.spots.clear(); for (const r of this.map.values()) r.path = null; }
    const r = this.enabled ? this.map.get(block(ip)) : null;
    if (!r?.trace) return guess(ip, this.geo, home);
    if (!r.path) {
      const n = this.learned.size;
      r.path = build(r.trace, this.geo, home, this.learned);
      if (this.learned.size > n) for (const o of this.map.values()) if (o !== r) o.path = null;
    }
    return r.path;
  }

  // Several stations can stand in one city. On the globe each gets a free spot next to it, and keeps it.
  spot(n, home) {
    const t = this.now();
    let s = this.spots.get(n.id);
    if (!s) {
      for (const [id, o] of this.spots) if (t - o.used > 60e3) this.spots.delete(id);
      const free = at => distance(at, home.at) > 420 && [...this.spots.values()].every(o => distance(at, o.at) > 200);
      let at = n.at;
      for (let k = 1; k < 60 && !free(at); k++) {
        const a = k * 2.4 + 0.6, d = 1.9 * Math.sqrt(k);
        at = [Math.max(-80, Math.min(80, n.at[0] + Math.sin(a) * d)), n.at[1] + Math.cos(a) * d / Math.max(0.3, Math.cos(n.at[0] * rad))];
      }
      this.spots.set(n.id, s = { at });
    }
    s.used = t;
    return s.at;
  }
}

module.exports = { Paths, build, distance };
