import * as THREE from 'three';
import { glowOf, tintOf } from '../palette.js';
import { GLOBE_POS, GLOBE_R } from './globe.js';
import { Hub } from './hub.js';
import { airLine, cableLine, CARD, LANES, OTHERS, port, ringLane, ROUTER, station, trunkLine } from './lines.js';
import { trip } from './routes.js';
import { Ways } from './ways.js';

const lg = (v, base, span) => Math.min(1, Math.log10(1 + v / base) / span);
const ROOM = { road: 26, galaxy: 44, circuit: 22 };  // packets a second for all programs together
const STOP = 0.09;                                   // a packet rests in every station for a moment
const STAY = 14;                                     // seconds a line stays after its last use
const NO = { u: 0, d: 0 };

// The internet side of the scene. A packet keeps the colour of its program from the first to the last step.
export class Threads {
  constructor(stage) {
    this.stage = stage;
    this.map = new Map();
    this.ports = Array.from({ length: LANES }, (_, i) => ({ p: port(CARD, i), r: 0, port: true }));
    this.hubs = { card: new Hub({ step: CARD.step, tint: '#4fc3e8', below: 0.62 }), router: new Hub({ step: ROUTER.step, tint: '#7ea6ff', below: 1.45 }), isp: new Hub({ step: 0.165, tint: '#ffd28a', tower: true }) };
    for (const [h, at] of [[this.hubs.card, CARD], [this.hubs.router, ROUTER]]) {
      h.group.position.copy(at.at);
      h.group.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), at.axis);
      stage.scene.add(h.group);
    }
    this.hubs.isp.group.visible = false;
    stage.globe.spin.add(this.hubs.isp.group);
    this.ways = new Ways(stage);
    this.step = 0.165; // distance between the ports of the provider: smaller when the viewer comes close
    this.home = null;    // the provider's place, turning with the globe
    this.world = { at: new THREE.Vector3(), n: new THREE.Vector3(), axis: new THREE.Vector3(), step: 0.165 };
    this.link = 'air';
    this.online = false;
    this.rate = 1;
    this.captions = [];
    this.tags = [];
  }

  set(s, flowRate) {
    const now = this.stage.clock, p = s.provider, where = p.at.join();
    if (where !== this.where) {
      this.where = where;
      this.home = station(p.at, GLOBE_R, this.step);
      const g = this.hubs.isp.group, m = new THREE.Matrix4().makeBasis(this.home.axis, this.home.n, this.home.axis.clone().cross(this.home.n));
      g.position.copy(this.home.at); g.quaternion.setFromRotationMatrix(m); g.visible = true;
    }
    const main = s.net.cards.find(c => c.name === s.net.name && c.on && c.kind !== 'vpn') ?? s.net.cards.find(c => c.on && c.kind !== 'vpn');
    this.online = !!main;
    this.link = main?.kind === 'cable' ? 'cable' : 'air';
    this.ways.set(s);

    const use = (id, lane, down, up, live, hosts) => {
      let t = this.map.get(id);
      if (!t) this.map.set(id, t = { id, power: 0, acc: { d: Math.random(), u: Math.random(), l: Math.random() }, to: new Map(), mid: { d: new THREE.Vector3(), u: new THREE.Vector3() } });
      const share = down + up > 0 ? 1 - live / (down + up) : 1;
      Object.assign(t, { lane, down, up, live, seen: now, color: tintOf(id), glow: glowOf(id) });
      t.rates = { d: flowRate(down * share), u: flowRate(up * share), l: flowRate(live) };
      t.want = down + up > 0 ? 0.18 + 0.82 * lg(down + up, 2500, 3.5) : 0.08;
      for (const d of t.to.values()) Object.assign(d, NO);
      for (const h of hosts) {
        const way = h.local ? 'lan' : h.path ?? 'net';
        let d = t.to.get(way);
        if (!d) { if (t.to.size >= 8) continue; t.to.set(way, d = { ...NO, used: -99 }); }
        d.d += h.down + 0.01; d.u += h.up + 0.01;
      }
      for (const [way, d] of t.to) {
        const known = way === 'lan' || way === 'net' || this.ways.paths.has(way);
        if (known && down + up > 0 && d.d + d.u > Math.min(200, 0.15 * (down + up))) d.used = now;
        else if (!known || (now - d.used > STAY && d.u + d.d === 0)) t.to.delete(way);
      }
    };
    let down = s.net.down, up = s.net.up;
    for (const a of s.apps) if (a.down + a.up > 0 || a.hosts.length) { use(a.id, a.slot, a.down, a.up, Math.min(a.live, a.down + a.up), a.hosts); down -= a.down; up -= a.up; }
    down = Math.max(0, down); up = Math.max(0, up);
    if (down + up > 60) use('~', OTHERS, down, up, 0, []);
    for (const t of this.map.values()) if (t.seen !== now) { t.want = 0; t.rates = { d: 0, u: 0, l: 0 }; }
    this.total = [...this.map.values()].reduce((v, t) => v + t.rates.d + t.rates.u + t.rates.l, 0);

    this.ways.layout(this.map.values());
    for (const h of Object.values(this.hubs)) for (let i = 0; i < LANES; i++) h.paint(i, null);
    for (const t of this.map.values()) if (t.seen === now) for (const h of Object.values(this.hubs)) h.paint(t.lane, t.color);
    const busy = [...this.map.values()].filter(t => t.seen === now && t.down + t.up > 400).sort((a, b) => b.down + b.up - a.down - a.up);
    this.tags = busy.filter(t => t.id !== '~').slice(0, 5);
    this.captions = busy.filter(t => t.id !== '~').map(t => { const k = t.down >= t.up ? 'd' : 'u'; return { key: `${t.id}|n`, app: t.id, kind: k === 'd' ? 'down' : 'up', power: lg(Math.max(t.down, t.up), 2500, 3.5), v: Math.max(t.down, t.up), mid: t.mid[k] }; });
  }

  // which way a packet goes: weighted by how much each server really sends or receives
  pick(t, k) {
    const list = [...t.to].filter(([, d]) => this.fresh(d)), sum = list.reduce((v, [, d]) => v + d[k], 0);
    let x = Math.random() * sum;
    for (const [way, d] of list) if ((x -= d[k]) <= 0) return way;
    return 'net'; // the provider is as far as we know
  }

  fresh(d) { return this.stage.clock - d.used < STAY; }

  row(t, leg) {
    const st = this.stage, m = st.mode, key = `t:${t.id}:${leg}`, orb = st.orbs.map.get(t.id);
    switch (leg) {
      case 'au': return orb?.place ? st.road(key, `${m}${orb.moved}|${t.lane}`, () => trip(m, orb.place, this.ports[t.lane])) : null;
      case 'ad': return orb?.place ? st.road(key, `${m}${orb.moved}|${t.lane}`, () => trip(m, this.ports[t.lane], orb.place)) : null;
      case 'bu': case 'bd': return st.road(key, this.link === 'air' ? `air${t.lane}` : `cable${t.lane}|${st.slowTick}`, () => { const p = this.link === 'air' ? airLine(t.lane) : cableLine(t.lane, st.net.path); return leg === 'bu' ? p : p.reverse(); });
      case 'cu': case 'cd': return st.road(key, `${t.lane}|${st.slowTick}|${this.step}`, () => { const p = trunkLine(t.lane, this.world); return leg === 'cu' ? p : p.reverse(); });
      default: return this.ways.row(t, leg.slice(2), leg[0] === 'u', key, this.home, `${this.where}|${this.step}`);
    }
  }

  // One packet, all the way. Its whole journey is written down at once; the graphics card plays it.
  send(t, k, kind, start, S, dim) {
    const st = this.stage, way = this.pick(t, k === 'l' ? 'd' : k), out = k === 'u', d = out ? 'u' : 'd';
    const legs = [['a', 'card'], ['b', 'router'], ...(way === 'lan' ? [] : [['c', 'isp']]), ...(way === 'lan' || way === 'net' ? [] : [[way, null]])];
    if (!this.online) legs.length = 1;
    const seed = Math.random(), size = { down: 0.095, up: 0.105, live: 0.09 }[kind] * (0.85 + Math.random() * 0.3 + t.power * 0.3), glow = kind === 'down' ? t.glow.light : t.glow.solid;
    let time = start;
    for (const [leg, hub] of out ? legs : legs.concat().reverse()) {
      const ring = leg === 'a', far = !hub, close = far ? 0.45 + 0.55 * this.ways.zoom : 1;
      if (ring && t.id === '~') continue; // these programs have no place in the scene
      const r = this.row(t, leg.length === 1 ? leg + d : `${d}:${leg}`);
      if (!r) continue;
      const speed = (ring ? S.speed : far ? 1.5 + 4.5 * this.ways.zoom : 6) * (0.9 + t.power * 0.3), dur = Math.max(0.35, r.len / speed), [x, y] = ring ? ringLane(st.mode, t.lane) : [0, 0];
      if (!out && hub) this.hubs[hub].hit(t.lane, time);
      if (far) for (const [node, f] of r.marks ?? []) this.ways.hit(node, time + dur * f, t.glow.solid);
      const grow = (ring ? S.grow : 0.95) * close;
      st.flow.kinds[kind].spawn(r.row, glow, time, dur, size * grow, seed, x, y, 0.012, 0);
      st.flow.tails.spawn(r.row, st.tint.copy(glow).multiplyScalar(ring ? S.shine * 0.6 : 0.6), time, dur, size * grow * (kind === 'down' ? 1.1 : 0.8) * (ring ? 1 : -1), seed, x, y, 0.012, (ring ? S.tail : 1.3 * close) * (0.7 + t.power * 0.6));
      if (S.dust) for (let i = Math.round(S.dust * (st.chill ? 0.2 : 0.45) * (dim < 1 ? 0.3 : 1) * Math.min(1, r.len / 14)); i > 0; i--) { // as thick on a short way as on a long one
        const a = Math.random() * 6.2832, q = Math.sqrt(-2 * Math.log(1 - Math.random() * 0.98)) * 0.5;
        st.flow.dust.spawn(r.row, glow, time + (Math.random() - 0.5) * 1.6, dur * (0.85 + Math.random() * 0.4), 0.022 + 0.05 * Math.random() ** 5, Math.random(), Math.cos(a) * q + (ring ? x / 0.2 : 0), Math.sin(a) * q, ring ? 0.2 : far ? 0.10 * close : 0.13, -1);
      }
      time += dur + STOP;
      if (out && hub) this.hubs[hub].hit(t.lane, time - STOP);
    }
  }

  frame(t, pt, dt, S, selected) {
    const st = this.stage, spin = st.globe.spin.matrixWorld, P = st.pipes;
    if (!this.home) return;
    this.ways.begin(dt);
    const step = +(0.055 + 0.11 * this.ways.tick).toFixed(3);
    if (step !== this.step) { this.step = this.home.step = this.world.step = step; }
    const g = this.hubs.isp.group, k = g.scale.x + (step / 0.165 - g.scale.x) * Math.min(1, dt * 6);
    g.scale.setScalar(k);
    this.world.at.copy(this.home.at).applyMatrix4(spin);
    this.world.n.copy(this.world.at).sub(GLOBE_POS).normalize();
    this.world.axis.copy(this.home.axis).transformDirection(spin);
    let bright = null;
    const keep = new Set(), ease = Math.min(1, dt * 2), room = Math.min(1, ROOM[st.mode] / Math.max(1, this.total)) * (st.chill ? 0.6 : 1);
    for (const th of this.map.values()) {
      th.power += (th.want - th.power) * ease;
      const orb = st.orbs.map.get(th.id), here = th.id === '~' || (orb && !orb.leaving);
      if ((t - th.seen > STAY || !here) && th.power < 0.02) { this.map.delete(th.id); continue; }
      const mine = !selected || selected === th.id, dim = mine ? 1 : 0.1, on = (0.10 + th.power * 0.9) * st.intro * Math.min(1, th.power * 14), inward = th.down > th.up ? -1 : 1;
      const draw = (leg, radius, speed, closed, soft = 1) => {
        const r = this.row(th, leg);
        if (!r) return null;
        keep.add(`t:${th.id}:${leg}`);
        st.shade(r, dim, dt);
        const [x, y] = closed ? ringLane(st.mode, th.lane) : [0, 0];
        P.add(r.row, radius, soft * on * (mine && selected ? 1.25 : closed ? 0.6 : 0.8),  speed, th.color, th.color, 2, 0, x, y);
        return r;
      };
      const w = th.power;
      if (th.id !== '~' && here) for (const k of ['u', 'd']) {
        const r = draw(`a${k}`, 0.026 + w * 0.016, S.speed, true);
        if (r) st.routes.at(r, k === 'd' ? 1 - 1.5 / r.len : 1.5 / r.len, th.mid[k]);
      }
      if (this.online) {
        draw('bu', 0.032 + w * 0.030, 6 * inward);
        draw('cu', 0.036 + w * 0.036, 6 * inward, false, 0.25 + 0.75 * this.ways.zoom);
        for (const leg of ['bd', 'cd']) { const r = this.row(th, leg); if (r) { keep.add(`t:${th.id}:${leg}`); st.shade(r, dim, dt); } }
        const close = 0.36 + 0.64 * this.ways.zoom;
        for (const [way, d] of th.to) {
          if (way === 'lan' || way === 'net' || !(this.fresh(d) || selected === th.id)) continue;
          draw(`u:${way}`, (0.024 + w * 0.026) * close, 6 * inward * close);
          this.ways.used.add(way);
          if (mine && selected) for (const n of this.ways.paths.get(way)?.nodes ?? []) (bright ??= new Set()).add(n);
          const r = this.row(th, `d:${way}`);
          if (r) { keep.add(`t:${th.id}:d:${way}`); st.shade(r, dim, dt); }
        }
      }
      if (!here) continue;
      for (const [k, kind] of [['d', 'down'], ['u', 'up'], ['l', 'live']]) {
        th.acc[k] += th.rates[k] * dt * room * st.intro * (mine ? 1 : 0.5);
        for (; th.acc[k] >= 1; th.acc[k]--) this.send(th, k, kind, pt + Math.random() * dt, S, dim);
      }
    }
    for (const k of st.routes.rows.keys()) if (k.startsWith('t:') && !keep.has(k)) st.routes.close(k, st.clock);
    for (const h of Object.values(this.hubs)) h.update(t, pt, dt);
    this.ways.update(t, pt, dt, bright);
  }
  rebase(shift) { this.ways.rebase(shift); for (const h of Object.values(this.hubs)) h.rebase(shift); }

  // a point on the line of a program between the router and the provider, for its name tag
  tagPoint(t, out) {
    const r = this.stage.routes.rows.get(`t:${t.id}:cu`);
    return r ? this.stage.routes.at(r, 0.30 + (t.lane % 4) * 0.13, out) : null;
  }
}
