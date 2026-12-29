'use strict';
const { isPrivate } = require('./geo');
const { Energy } = require('./energy');
const { Paths } = require('./paths');
const { APPS, FOLLOW_PARENT, ALIAS, WINDOWS_GROUP, SELF_GROUP, MAC_ID, MAC_APPS, MAC_PARTS, MAC_GROUP, both, unknown } = require('./catalog');

const LOCAL = { ka: 'შენი სახლის ქსელი', en: 'Your home network' };

const SLOTS = 9;          // programs drawn as spheres at the same time
const HOSTS = 6;          // servers of one program that get a line on the map
const MIN_STAY = 10;      // ticks a sphere stays before it can be replaced
const KB = 1024, MB = KB * KB;
const CALL = 1 * KB, TALKS = 300, HANGS = 3; // bytes per second that start a call and that keep it, seconds of silence that end it
const CHATTER = new Set([53, 67, 68, 123, 137, 138, 443, 1900, 3702, 5353]); // local ports of devices looking for each other, not of calls
const WORKS = 4, RESTS = 15; // seconds of real work after which a closed program is shown again, and of rest after which it goes

// Turns raw collector ticks (hundreds of processes) into the handful of things a person can follow.
class Model {
  constructor({ geo, selfPid, mac = false, ask = () => {}, resolve = async () => [] }) {
    this.geo = geo;
    this.paths = new Paths({ geo, ask, resolve }); // the stations between the provider and the servers
    this.selfPid = selfPid;
    this.mac = mac;
    this.energy = mac ? new Energy() : null;
    this.system = mac ? MAC_GROUP : WINDOWS_GROUP; // its id is 'windows' on both, the screen knows it by that name
    this.info = new Map();      // pid -> {name, ppid, path, desc, company}
    this.services = new Map();  // pid -> [display names]
    this.dns = new Map();
    this.groups = new Map();    // group id -> long-lived state
    this.calls = new Map();     // group id -> seconds without voice, for the programs in a call
    this.stands = new Map();    // group id -> is the program open, and if not, does it work in the background (only on a Mac)
    this.slots = Array(SLOTS).fill(null);
    this.baseline = new Map();  // pid -> usual I/O operations/s while the network is quiet
    this.exact = null;          // what the elevated helper measured last
    this.fresh = [];            // its messages since the last tick
    this.past = new Map();      // pid -> { p, at }: programs that closed a moment ago, their last bytes are still on the way
    this.exactAt = 0;
    this.host = null;
    this.ticks = 0;
    this.lang = 'ka';
    this.route = [];            // first steps on the way out: [address, milliseconds]
    this.region = null;         // country set in Windows, used until the provider is known
  }

  ingest(m) {
    switch (m.type) {
      case 'static': this.host = m; break;
      case 'procinfo': for (const p of m.items) this.info.set(p.pid, p); break;
      case 'services':
        this.services.clear();
        for (const [pid, , display] of m.items) {
          if (!this.services.has(pid)) this.services.set(pid, []);
          this.services.get(pid).push(display);
        }
        break;
      case 'route': {
        const was = this.provider().name;
        this.route = m.hops;
        if (this.provider().name !== was) this.paths.clear(); // another network: other ways
        break;
      }
      case 'trace': return this.paths.ingest(m);
      case 'dns': for (const [ip, host] of Object.entries(m.map)) this.dns.set(ip, host); break;
      case 'exact': this.fresh.push(m); if (this.fresh.length > 5) this.fresh.shift(); this.exactAt = Date.now(); break;
    }
  }

  groupOf(pid, depth = 0) {
    const p = this.info.get(pid) ?? this.past.get(pid)?.p;
    if (!p) return { id: 'windows', def: this.system };
    if (this.mac) return this.macGroupOf(pid, p);
    if (pid === this.selfPid || p.ppid === this.selfPid) return { id: 'self', def: SELF_GROUP };
    let base = p.name.toLowerCase().replace(/\.exe$/, '');
    if (FOLLOW_PARENT.has(base) && depth < 3 && p.ppid > 4 && this.info.has(p.ppid) && p.ppid !== pid) return this.groupOf(p.ppid, depth + 1);
    base = ALIAS[base] ?? base;
    if (APPS[base]) return { id: base, def: APPS[base] };
    if (!p.path || /^[a-z]:\\windows\\/i.test(p.path)) return { id: 'windows', def: WINDOWS_GROUP };
    const title = (p.desc || p.product || p.name.replace(/\.exe$/i, '')).trim().slice(0, 28);
    return { id: base, def: { title: both(title), kind: 'app', what: unknown(p.company?.trim()) } };
  }

  // On a Mac the collector already knows which program a process works for.
  macGroupOf(pid, p) {
    for (let q = p, id = pid, i = 0; q && i < 6; id = q.ppid, q = this.info.get(id), i++) if (id === this.selfPid || q.for === this.selfPid) return { id: 'self', def: SELF_GROUP };
    const mine = this.info.get(this.selfPid)?.appPath;
    if (mine && p.appPath === mine) return { id: 'self', def: SELF_GROUP }; // another copy of this app, one that a test started for example
    const base = p.name.toLowerCase(), own = !p.system && !(p.appPath && p.path?.startsWith(`${p.appPath}/`)) && APPS[ALIAS[base] ?? base];
    if (own) return { id: ALIAS[base] ?? base, def: own }; // a known tool stays itself, whichever window it was started from
    if (p.app || p.appPath) {
      const app = (p.app ?? p.appPath).toLowerCase(), id = MAC_ID[app] ?? app, title = (p.desc ?? p.name).replace(/[\u200e\u200f]/g, '').trim().slice(0, 28);
      return { id, def: MAC_APPS[id] ?? APPS[id] ?? { title: both(title), kind: 'app', what: unknown() } };
    }
    if (p.system || !p.path) return { id: 'windows', def: this.system };
    return { id: base, def: { title: both(p.name.slice(0, 28)), kind: 'app', what: unknown() } };
  }

  // On a Mac a program leaves processes behind: Books stays for half a minute after it was quit, the search part of Mail for weeks.
  // A program is open while macOS shows it in the Dock. A closed one keeps a figure only while it really does something for a while,
  // everything else that is left counts as macOS. Returns the groups of this tick's processes.
  stand(t, exact) {
    if (!this.mac || !t.open) return null;
    const open = new Set(t.open), of = new Map(), now = new Map();
    for (const [pid, cpu, , r, w, , gpu] of t.procs) {
      const g = this.groupOf(pid);
      of.set(pid, g);
      let o = now.get(g.id);
      if (!o) now.set(g.id, o = { open: g.id === 'windows' || g.id === 'self', cpu: 0, gpu: 0, io: 0, net: 0 });
      o.open ||= open.has(pid) || pid === t.fg;
      o.cpu += cpu; o.gpu += gpu; o.io += r + w;
    }
    for (const [pid, , , , down, up] of exact?.net ?? []) if (of.has(pid)) now.get(of.get(pid).id).net += down + up;
    for (const id of this.stands.keys()) if (!now.has(id)) this.stands.delete(id);
    for (const [id, o] of now) {
      let s = this.stands.get(id);
      if (!s) this.stands.set(id, s = { open: false, back: false, work: 0, rest: 0 });
      if (o.open || s.open) { Object.assign(s, { open: o.open, back: false, work: 0, rest: 0 }); continue; } // what it does while it closes is not work
      const busy = o.cpu > 1 || o.gpu > 2 || o.io > 200 * KB || o.net > 5 * KB;
      s.work = Math.max(0, Math.min(WORKS, s.work + (busy ? t.dt : -t.dt)));
      s.rest = busy ? 0 : s.rest + t.dt;
      if (!s.back && s.work >= WORKS) s.back = true;
      else if (s.back && s.rest >= RESTS) { s.back = false; s.work = 0; }
    }
    return of;
  }

  snapshot(t) {
    this.ticks++;
    if (this.fresh.length) this.exact = average(this.fresh.splice(0)); // the helper has its own clock: one tick can bring two messages or none
    const exact = this.exact && Date.now() - this.exactAt < 4000 ? this.exact : null;
    const live = new Set();
    const g = new Map();
    const pidGroup = new Map();
    const of = this.stand(t, exact), left = new Set();
    const whose = pid => {
      const w = of?.get(pid) ?? this.groupOf(pid), s = of && this.stands.get(w.id);
      if (!s || s.open || s.back) return w;
      left.add(w.id);
      return { id: 'windows', def: this.system };
    };
    const get = pid => {
      const { id, def } = whose(pid);
      let x = g.get(id);
      if (!x) g.set(id, x = { id, name: def.title, about: def.what, title: def.title[this.lang], what: def.what[this.lang], kindId: def.kind, pids: [], cpu: 0, ram: 0, gpu: 0, watts: 0, read: 0, write: 0, down: 0, up: 0, live: 0, ramDelta: 0, fg: false, call: false, back: !!of && !!this.stands.get(id)?.back, hosts: new Map() });
      pidGroup.set(pid, x);
      return x;
    };

    let ioR = 0, ioW = 0;
    const stars = [];
    for (const [pid, cpu, ws, r, w, , gpu, watts] of t.procs) {
      live.add(pid);
      const x = get(pid);
      x.pids.push(pid);
      x.cpu += cpu; x.ram += ws; x.gpu += gpu; x.watts += watts ?? 0;
      if (!exact?.disk && (this.mac || x.id !== 'self')) { // this app keeps no files; its counters are only pipes between its own parts
        x.read += r; x.write += w; ioR += r; ioW += w; }
      if (pid === t.fg) x.fg = true;
      stars.push([pid, this.info.get(pid)?.name ?? this.system.title.en, Math.round(cpu * 10) / 10]);
    }
    for (const pid of this.info.keys()) if (!live.has(pid)) { this.past.set(pid, { p: this.info.get(pid), at: this.ticks }); this.info.delete(pid); this.baseline.delete(pid); }
    for (const [pid, o] of this.past) if (live.has(pid) || this.ticks - o.at > 3) this.past.delete(pid);
    if (exact) for (const [pid] of [...exact.net, ...exact.disk ?? []]) if (!pidGroup.has(pid) && this.past.has(pid) && this.groups.has(whose(pid).id)) get(pid); // only while its figure is still here, or it would be told as opened again

    if (exact?.disk) {
      for (const [pid, r, w] of exact.disk) { const x = pidGroup.get(pid); if (x) { x.read += r; x.write += w; } }
    } else {
      // Process I/O counters include cached reads and pipes, so they are scaled down to what the disk really did.
      const fr = ioR > t.disk.read ? t.disk.read / ioR : 1, fw = ioW > t.disk.write ? t.disk.write / ioW : 1;
      for (const x of g.values()) { x.read *= fr; x.write *= fw; }
    }

    for (const x of g.values()) {
      const s = this.groups.get(x.id);
      if (s?.ram && s.count === x.pids.length) x.ramDelta = (x.ram - s.ram) / t.dt; // started or closed processes are not a "flow"
    }
    const home = this.home = this.provider();
    home.org = home.name;
    const conns = this.network(t, exact, pidGroup);
    this.talk(t, g, pidGroup);
    const energy = this.energy?.add(t, [...g.values()]) ?? null;
    const apps = this.choose([...g.values()]);
    return {
      exact: !!exact, host: this.host, cpu: t.cpu, mem: t.mem, disk: t.disk, net: t.net, gpu: pickGpu(t.gpu), temps: t.temps ?? null, battery: t.battery ?? null, power: t.power ?? null, ports: t.ports ?? null, energy, uptime: t.uptime, input: t.idle < 1500,
      apps, stars, conns, processCount: t.procs.length, groupCount: g.size, groups: g, left,
      ...this.ways(apps), provider: home, top: top(g),
    };
  }

  // A call: a program listens to the microphone and at the same time sends and receives live data. Who mutes himself is still in the call,
  // so it lasts as long as the data goes on. The microphone alone is a recording, and live data alone may be a game.
  talk(t, g, pidGroup) {
    const mic = new Set((t.mic ?? []).map(pid => pidGroup.get(pid)?.id));
    for (const id of this.calls.keys()) if (!g.has(id)) this.calls.delete(id);
    for (const x of g.values()) {
      if (x.id === 'windows' || x.id === 'self' || x.kindId === 'game') continue;
      if (this.calls.has(x.id)) { const quiet = x.live > TALKS ? 0 : this.calls.get(x.id) + t.dt; if (quiet < HANGS) this.calls.set(x.id, quiet); else this.calls.delete(x.id); }
      else if (mic.has(x.id) && x.live > CALL) this.calls.set(x.id, 0);
      x.call = this.calls.has(x.id);
    }
  }

  network(t, exact, pidGroup) {
    const conns = [];
    const push = (pid, ip, port, proto, down, up, pktIn, pktOut) => {
      const x = pidGroup.get(pid);
      if (!x) return;
      const geo = this.geo.lookup(ip);
      const host = this.dns.get(ip) ?? null;
      const way = this.paths.of(ip, this.home), cc = way ? way.end.cc : geo.cc;
      const org = geo.local ? LOCAL[this.lang] : geo.org ?? ip, country = cc ? this.geo.countryName(cc, this.lang) : null;
      const key = geo.local ? 'local' : way?.end.id ?? org;
      let h = x.hosts.get(key);
      if (!h) x.hosts.set(key, h = { org, cc, country, local: geo.local, known: !!way && !way.end.guess, host, down: 0, up: 0, n: 0, most: -1 });
      h.down += down; h.up += up; h.n++; h.host ??= host;
      if (down + up > h.most) { h.most = down + up; h.ip = ip; h.way = way; } // the busiest address shows the way
      conns.push({ app: x.title, id: x.id, ip, port, proto, org, country, cc, host, down, up, pktIn, pktOut });
    };

    if (exact) {
      const seen = new Set();
      for (const [pid, proto, ip, port, down, up, pi, po] of exact.net) {
        const x = pidGroup.get(pid);
        if (x) {
          x.down += down; x.up += up;
          if (proto === 'UDP' && port !== 443 && port !== 80 && port !== 53 && (ip === '*' ? !CHATTER.has(port) : !this.geo.lookup(ip).local)) x.live += down + up; // calls and games
        }
        if (ip === '*') continue; // counted, but there is no server to show
        push(pid, ip, port, proto, down, up, pi, po);
        seen.add(`${pid}|${ip}|${port}`);
      }
      for (const [pid, ip, port] of t.conns) if (!seen.has(`${pid}|${ip}|${port}`)) push(pid, ip, port, 'TCP', 0, 0, 0, 0);
    } else {
      const share = this.estimate(t);
      const perPid = new Map();
      for (const c of t.conns) perPid.set(c[0], (perPid.get(c[0]) ?? 0) + 1);
      for (const [pid, s] of share) {
        const x = pidGroup.get(pid);
        if (x) { x.down += t.net.down * s; x.up += t.net.up * s; }
      }
      for (const [pid, ip, port] of t.conns) {
        const s = (share.get(pid) ?? 0) / perPid.get(pid);
        push(pid, ip, port, 'TCP', t.net.down * s, t.net.up * s, null, null);
      }
    }
    return conns.sort((a, b) => b.down + b.up - a.down - a.up).slice(0, 60);
  }

  // Without administrator rights Windows does not say which program moved the bytes. What it does show is how many
  // I/O operations each program makes, and that rises with its traffic. Anything above the program's usual level
  // (measured while the network is quiet) becomes its share of the adapter's real total.
  estimate(t) {
    const total = t.net.down + t.net.up;
    const quiet = total < 20 * KB;
    const connected = new Set([...t.conns.map(c => c[0]), ...t.udp]);
    const weight = new Map();
    let sum = 0;
    for (const [pid, , , , , ops] of t.procs) {
      const seen = this.baseline.has(pid);
      const b = this.baseline.get(pid) ?? (this.ticks <= 1 ? ops : 0);
      if (quiet) this.baseline.set(pid, seen ? b * 0.7 + ops * 0.3 : ops);
      else this.baseline.set(pid, Math.min(b, ops));
      if (!connected.has(pid)) continue;
      const w = Math.max(0, ops - b * 1.15 - 2) + 0.01;
      weight.set(pid, w);
      sum += w;
    }
    for (const [pid, w] of weight) weight.set(pid, w / sum);
    return weight;
  }

  // Stable seats: a program keeps its place until another one is clearly more interesting.
  choose(all) {
    for (const x of all) {
      let s = this.groups.get(x.id);
      if (!s) this.groups.set(x.id, s = { score: 0, since: 0 });
      const now = x.cpu * 2 + 6 * Math.log10(1 + (x.down + x.up) / (2 * KB)) + 3 * Math.log10(1 + (x.read + x.write) / (50 * KB)) +
        x.gpu * 0.6 + x.ram / (1024 * MB) * 2 + (x.fg ? 12 : 0) + (x.kindId === 'system' ? 0 : 1.5);
      s.score = s.score === 0 ? now : s.score * 0.85 + now * 0.15;
      if (now > s.score * 2) s.score = now * 0.6; // sudden activity shows up at once
      x.score = s.score;
      s.ram = x.ram; s.count = x.pids.length;
    }
    const byId = new Map(all.map(x => [x.id, x]));
    for (const id of this.groups.keys()) if (!byId.has(id)) this.groups.delete(id);
    this.slots = this.slots.map(id => (id && byId.has(id) ? id : null));

    const waiting = all.filter(x => !this.slots.includes(x.id)).sort((a, b) => b.score - a.score);
    for (let i = 0; i < SLOTS && waiting.length; i++) {
      const at = SLOT_ORDER[i];
      if (this.slots[at] === null) this.seat(at, waiting.shift());
    }
    for (const cand of waiting.slice(0, 2)) {
      let worst = -1;
      this.slots.forEach((id, i) => {
        if (id && this.ticks - this.groups.get(id).since >= MIN_STAY && (worst < 0 || byId.get(id).score < byId.get(this.slots[worst]).score)) worst = i;
      });
      if (worst >= 0 && cand.score > byId.get(this.slots[worst]).score * 1.4 + 1) this.seat(worst, cand);
    }
    return this.slots.flatMap((id, slot) => {
      if (!id) return [];
      const x = byId.get(id);
      const hosts = [...x.hosts.values()].sort((a, b) => b.down + b.up - a.down - a.up);
      const parts = this.mac && x.id === 'windows' ? this.partsOf(x.pids) : null;
      const services = x.id === 'windows' && !this.mac ? [...new Set(x.pids.flatMap(p => this.services.get(p) ?? []))].slice(0, 60) : null;
      return [{ ...x, hosts, slot, services, parts, path: this.pathOf(x), count: x.pids.length, pids: undefined }];
    });
  }

  // What the best known parts of macOS do, those that are running now.
  partsOf(pids) {
    const here = new Set(pids.map(p => this.info.get(p)?.name));
    return Object.entries(MAC_PARTS).filter(([name]) => here.has(name)).map(([name, [ka, en]]) => [name, this.lang === 'ka' ? ka : en]);
  }

  seat(i, x) { this.slots[i] = x.id; this.groups.get(x.id).since = this.ticks; }

  pathOf(x) {
    if (x.id === 'windows' || x.id === 'self') return null;
    if (this.mac) for (const pid of x.pids) if (this.info.get(pid)?.appPath) return this.info.get(pid).appPath; // the bundle has the icon
    for (const pid of x.pids) {
      const p = this.info.get(pid);
      if (p?.path && p.name.toLowerCase().replace(/\.exe$/, '') === x.id) return p.path;
    }
    for (const pid of x.pids) if (this.info.get(pid)?.path) return this.info.get(pid).path;
    return null;
  }

  // The first public address on the way out belongs to the company that provides the connection.
  provider() {
    const step = this.route.find(([ip]) => !isPrivate(ip)), geo = step && this.geo.lookup(step[0]);
    const cc = [geo?.cc, this.region].find(c => c && this.geo.centers[c]) ?? null;
    return {
      name: geo?.org ?? null, cc, country: cc && this.geo.countryName(cc, this.lang), at: cc ? this.geo.centers[cc] : [46, 9],
      ms: step?.[1] ?? null, routerMs: this.route[0] && isPrivate(this.route[0][0]) ? this.route[0][1] : null,
    };
  }

  // Stations, ways and places on the map for the programs on the screen, in the language of the screen.
  ways(apps) {
    const nodes = new Map(), paths = new Map(), places = new Map(), ask = [];
    const name = cc => (cc ? this.geo.countryName(cc, this.lang) : null);
    const add = n => {
      const o = nodes.get(n.id);
      if (o) { if (n.ms !== null && (o.ms === null || n.ms < o.ms)) o.ms = n.ms; o.n = Math.max(o.n, n.n); return; }
      nodes.set(n.id, { id: n.id, role: n.role, org: n.org, city: n.city?.name[this.lang] ?? null, cc: n.cc, country: name(n.cc), at: this.paths.spot(n, this.home), ms: n.ms, n: n.n, sure: n.sure, end: !!n.end, further: !!n.further, near: !!n.near, guess: !!n.guess, registered: name(n.registered) });
    };
    for (const a of apps) a.hosts.forEach((h, i) => {
      const w = h.way;
      delete h.way; delete h.most;
      if (h.local) return;
      if (i < 5) ask.push([h.down + h.up, i, h.ip]);
      if (!w || i >= HOSTS) return;
      const chain = [...w.nodes, w.end];
      for (const n of chain) add(n);
      h.path = chain.map(n => n.id).join('>');
      if (!paths.has(h.path)) paths.set(h.path, { id: h.path, nodes: chain.map(n => n.id), sea: chain.map(n => !!n.sea) });
      const key = w.end.cc ?? w.end.id, rate = h.down + h.up + 0.001 * h.n;
      let c = places.get(key);
      if (!c) places.set(key, c = { id: key, name: name(w.end.cc), rate: 0, n: 0, orgs: new Map(), ends: new Map() });
      c.rate += h.down + h.up; c.n += h.n;
      c.orgs.set(h.org, (c.orgs.get(h.org) ?? 0) + rate);
      c.ends.set(w.end.id, (c.ends.get(w.end.id) ?? 0) + rate);
    });
    this.paths.want(ask.sort((a, b) => a[1] - b[1] || b[0] - a[0]).map(x => x[2]));
    const first = m => [...m].sort((a, b) => b[1] - a[1]).map(x => x[0]);
    return {
      nodes: [...nodes.values()], paths: [...paths.values()],
      places: [...places.values()].sort((a, b) => b.rate - a.rate || b.n - a.n).slice(0, 8).map(c => ({ ...c, at: nodes.get(first(c.ends)[0]).at, orgs: first(c.orgs).slice(0, 2), ends: first(c.ends) })),
    };
  }
}

// fill the most visible seats first
const SLOT_ORDER = [2, 6, 1, 7, 3, 5, 8, 0, 4];

// biggest users of each resource, across all programs
function top(groups) {
  const all = [...groups.values()];
  const by = f => all.map(x => ({ id: x.id, title: x.title, v: f(x) })).filter(x => x.v > 0.05).sort((a, b) => b.v - a.v).slice(0, 6);
  return { cpu: by(x => x.cpu), ram: by(x => x.ram), gpu: by(x => x.gpu), disk: by(x => x.read + x.write), net: by(x => x.down + x.up) };
}

function pickGpu(g) {
  if (!g) return null;
  const main = [...g.adapters].sort((a, b) => b.total - a.total)[0];
  if (!main && !g.nv) return null;
  const nv = main && /nvidia/i.test(main.name) ? g.nv : null;
  return { name: main?.name ?? 'NVIDIA', util: nv?.util ?? main?.util ?? 0, temp: nv?.temp ?? null, used: nv?.used ?? main?.used ?? 0, total: nv?.total ?? main?.total ?? 0 };
}

// Several messages of the exact helper as one: rates, weighted by the time each of them covers.
function average(list) {
  if (list.length === 1) return list[0];
  const all = list.reduce((v, m) => v + (m.dt ?? 1), 0), sum = (part, keys) => {
    const rows = new Map();
    for (const m of list) for (const row of m[part] ?? []) {
      const k = row.slice(0, keys).join('|'), share = (m.dt ?? 1) / all, o = rows.get(k);
      if (o) for (let i = keys; i < row.length; i++) o[i] += row[i] * share; else rows.set(k, row.map((v, i) => (i < keys ? v : v * share)));
    }
    return [...rows.values()];
  };
  return { type: 'exact', net: sum('net', 4), disk: list.some(m => m.disk) ? sum('disk', 1) : null };
}

module.exports = { Model, SLOTS };
