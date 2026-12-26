'use strict';
const { isPrivate } = require('./geo');
const { APPS, FOLLOW_PARENT, ALIAS, WINDOWS_GROUP, SELF_GROUP, both, unknown } = require('./catalog');

const LOCAL = { ka: 'შენი სახლის ქსელი', en: 'Your home network' };

const SLOTS = 9;          // programs drawn as spheres at the same time
const MIN_STAY = 10;      // ticks a sphere stays before it can be replaced
const KB = 1024, MB = KB * KB;

// Turns raw collector ticks (hundreds of processes) into the handful of things a person can follow.
class Model {
  constructor({ geo, selfPid }) {
    this.geo = geo;
    this.selfPid = selfPid;
    this.info = new Map();      // pid -> {name, ppid, path, desc, company}
    this.services = new Map();  // pid -> [display names]
    this.dns = new Map();
    this.groups = new Map();    // group id -> long-lived state
    this.slots = Array(SLOTS).fill(null);
    this.baseline = new Map();  // pid -> usual I/O operations/s while the network is quiet
    this.exact = null;          // last message from the elevated helper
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
      case 'route': this.route = m.hops; break;
      case 'dns': for (const [ip, host] of Object.entries(m.map)) this.dns.set(ip, host); break;
      case 'exact': this.exact = m; this.exactAt = Date.now(); break;
    }
  }

  groupOf(pid, depth = 0) {
    const p = this.info.get(pid);
    if (!p) return { id: 'windows', def: WINDOWS_GROUP };
    if (pid === this.selfPid || p.ppid === this.selfPid) return { id: 'self', def: SELF_GROUP };
    let base = p.name.toLowerCase().replace(/\.exe$/, '');
    if (FOLLOW_PARENT.has(base) && depth < 3 && p.ppid > 4 && this.info.has(p.ppid) && p.ppid !== pid) return this.groupOf(p.ppid, depth + 1);
    base = ALIAS[base] ?? base;
    if (APPS[base]) return { id: base, def: APPS[base] };
    if (!p.path || /^[a-z]:\\windows\\/i.test(p.path)) return { id: 'windows', def: WINDOWS_GROUP };
    const title = (p.desc || p.product || p.name.replace(/\.exe$/i, '')).trim().slice(0, 28);
    return { id: base, def: { title: both(title), kind: 'app', what: unknown(p.company?.trim()) } };
  }

  snapshot(t) {
    this.ticks++;
    const exact = this.exact && Date.now() - this.exactAt < 4000 ? this.exact : null;
    const live = new Set();
    const g = new Map();
    const pidGroup = new Map();
    const get = pid => {
      const { id, def } = this.groupOf(pid);
      let x = g.get(id);
      if (!x) g.set(id, x = { id, name: def.title, about: def.what, title: def.title[this.lang], what: def.what[this.lang], kindId: def.kind, pids: [], cpu: 0, ram: 0, gpu: 0, read: 0, write: 0, down: 0, up: 0, live: 0, ramDelta: 0, fg: false, hosts: new Map() });
      pidGroup.set(pid, x);
      return x;
    };

    let ioR = 0, ioW = 0;
    const stars = [];
    for (const [pid, cpu, ws, r, w, , gpu] of t.procs) {
      live.add(pid);
      const x = get(pid);
      x.pids.push(pid);
      x.cpu += cpu; x.ram += ws; x.gpu += gpu;
      if (!exact?.disk && x.id !== 'self') { // this app keeps no files; its counters are only pipes between its own parts
        x.read += r; x.write += w; ioR += r; ioW += w; }
      if (pid === t.fg) x.fg = true;
      stars.push([pid, this.info.get(pid)?.name ?? 'Windows', Math.round(cpu * 10) / 10]);
    }
    for (const pid of this.info.keys()) if (!live.has(pid)) { this.info.delete(pid); this.baseline.delete(pid); }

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
    const conns = this.network(t, exact, pidGroup);
    const apps = this.choose([...g.values()]);
    return {
      exact: !!exact, host: this.host, cpu: t.cpu, mem: t.mem, disk: t.disk, net: t.net, gpu: pickGpu(t.gpu), battery: t.battery ?? null, uptime: t.uptime, input: t.idle < 1500,
      apps, stars, conns, processCount: t.procs.length, groupCount: g.size, groups: g,
      countries: this.countries(apps), provider: this.provider(), top: top(g),
    };
  }

  network(t, exact, pidGroup) {
    const conns = [];
    const push = (pid, ip, port, proto, down, up, pktIn, pktOut) => {
      const x = pidGroup.get(pid);
      if (!x) return;
      const geo = this.geo.lookup(ip);
      const host = this.dns.get(ip) ?? null;
      const org = geo.local ? LOCAL[this.lang] : geo.org ?? ip, country = geo.cc ? this.geo.countryName(geo.cc, this.lang) : null;
      const key = geo.local ? 'local' : `${geo.org}|${geo.cc}`;
      let h = x.hosts.get(key);
      if (!h) x.hosts.set(key, h = { org, cc: geo.cc, country, local: geo.local, host, down: 0, up: 0, n: 0 });
      h.down += down; h.up += up; h.n++; h.host ??= host;
      conns.push({ app: x.title, id: x.id, ip, port, proto, org, country, cc: geo.cc, host, down, up, pktIn, pktOut });
    };

    if (exact) {
      const seen = new Set();
      for (const [pid, proto, ip, port, down, up, pi, po] of exact.net) {
        const x = pidGroup.get(pid);
        if (x) {
          x.down += down; x.up += up;
          if (proto === 'UDP' && port !== 443 && port !== 80 && port !== 53 && !this.geo.lookup(ip).local) x.live += down + up; // calls and games
        }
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
      const services = x.id === 'windows' ? [...new Set(x.pids.flatMap(p => this.services.get(p) ?? []))].slice(0, 60) : null;
      return [{ ...x, hosts, slot, services, path: this.pathOf(x), count: x.pids.length, pids: undefined }];
    });
  }

  seat(i, x) { this.slots[i] = x.id; this.groups.get(x.id).since = this.ticks; }

  pathOf(x) {
    if (x.id === 'windows' || x.id === 'self') return null;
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

  countries(apps) {
    const m = new Map();
    for (const a of apps) for (const h of a.hosts) {
      if (!h.cc || !this.geo.centers[h.cc]) continue;
      let c = m.get(h.cc);
      if (!c) m.set(h.cc, c = { cc: h.cc, name: h.country, at: this.geo.centers[h.cc], rate: 0, down: 0, up: 0, n: 0, orgs: new Map() });
      c.rate += h.down + h.up; c.down += h.down; c.up += h.up; c.n += h.n;
      c.orgs.set(h.org, (c.orgs.get(h.org) ?? 0) + h.down + h.up + 0.001 * h.n);
    }
    return [...m.values()].sort((a, b) => b.rate - a.rate || b.n - a.n).slice(0, 10)
      .map(c => ({ ...c, orgs: [...c.orgs].sort((a, b) => b[1] - a[1]).slice(0, 2).map(o => o[0]) }));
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

module.exports = { Model, SLOTS };
