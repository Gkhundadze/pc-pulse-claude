import { Board } from './board.js';
import { FLOWS, HEX, hexOf } from './palette.js';
import { h, icon } from './format.js';
import { LANG, T, setLang } from './i18n.js';
import { activity } from './scene/stage.js';

const $ = id => document.getElementById(id);
const HISTORY = 120; // seconds
const LINE = { ...HEX, gpu: '#9484f0', disk: HEX.read };
const PARTS = ['cpu', 'ram', 'gpu', 'disk', 'net', 'router', 'provider', 'cable'];
const mainCard = s => s.net.cards.find(c => c.name === s.net.name);

const LEGEND = {
  down: s => [T.rate(s.net.down), s.net.down > 200], up: s => [T.rate(s.net.up), s.net.up > 200],
  read: s => [T.rate(s.disk.read), s.disk.read > 1000], write: s => [T.rate(s.disk.write), s.disk.write > 1000],
  cpu: s => [T.pct(s.cpu.total), true], gpu: s => (s.gpu ? [T.pct(s.gpu.util), s.gpu.util > 0.5] : [T.none, false]),
  ram: s => { const d = s.apps.reduce((v, a) => v + Math.abs(a.ramDelta), 0); return d > 100000 ? [`± ${T.rate(d)}`, true] : [T.calmRam, false]; },
  input: s => [s.input ? T.inputOn : T.inputOff, s.input],
  live: s => { const v = s.apps.reduce((x, a) => x + a.live, 0); return [T.rate(v), v > 100]; },
};

const SIDES = [r => [-50, 0, r], r => [-50, -100, -r], r => [0, -50, 0, r], r => [-100, -50, 0, -r]]; // below, above, right, left

const METRICS = [
  { id: 'cpu', max: 100, series: [['cpu', s => s.cpu.total]], fmt: v => T.pct(v), say: s => T.cpuSay(s.cpu.total) },
  { id: 'ram', max: 100, series: [['ram', s => s.mem.used / s.mem.total * 100]], fmt: v => T.pct(v), say: s => T.ramSay(T.bytes(s.mem.used), T.bytes(s.mem.total)) },
  { id: 'gpu', max: 100, series: [['gpu', s => s.gpu?.util ?? 0]], fmt: v => T.pct(v), say: s => (s.gpu?.temp ? T.temp(s.gpu.temp) : s.gpu?.name ?? T.notFound) },
  { id: 'disk', min: 2 << 20, series: [['read', s => s.disk.read], ['write', s => s.disk.write]], fmt: v => T.rate(v), say: s => T.diskSay(T.rate(s.disk.read), T.rate(s.disk.write)) },
  { id: 'net', min: 100 << 10, series: [['down', s => s.net.down], ['up', s => s.net.up]], two: true, fmt: v => T.rate(v),
    say: s => (s.net.name ? `${T.link[s.net.kind]}${mainCard(s)?.signal ? ` ${mainCard(s).signal}%` : ''}, ${T.packets(Math.round(s.net.pktIn + s.net.pktOut))}` : T.offline) },
];

export class Hud {
  constructor(stage, action, onSelect, onHover) {
    Object.assign(this, { stage, action, onSelect, sel: null, icons: new Map(), labels: new Map(), places: new Map(), caps: new Map(), tags: new Map(), stops: new Map(), nodes: new Map(), bare: false });
    this.hist = Object.fromEntries(METRICS.map(m => [m.id, m.series.map(() => [])]));
    $('exact').lastElementChild.addEventListener('click', () => this.action('exact'));
    this.board = new Board($('board'), $('notes'), { select: sel => this.select(sel), hover: onHover });
    this.build();
  }

  // Everything with words in it. Runs again when the language changes.
  build() {
    if (!this.s) { $('h-title').textContent = T.wait[0]; $('h-text').textContent = T.wait[1]; }
    $('t-legend').textContent = T.legend; $('t-figures').textContent = T.figures; $('t-now').textContent = T.now;
    this.legend = {};
    $('legend').replaceChildren(...FLOWS.concat().sort((a, b) => Object.keys(LEGEND).indexOf(a) - Object.keys(LEGEND).indexOf(b)).map(k => {
      const v = h('span', {}, ''), row = h('div', { class: 'row off' }, icon(k === 'ram' ? 'hex' : k), h('b', {}, T.flows[k]), v);
      this.legend[k] = { v, row };
      return row;
    }));

    this.m = {};
    $('metrics').replaceChildren(...METRICS.map(m => {
      const o = this.m[m.id] = { ...m, val: h('div', { class: `val${m.two ? ' two' : ''}` }), sayEl: h('div', { class: 'say' }), canvas: h('canvas', { 'aria-hidden': 'true' }), hover: null };
      if (m.two) { o.two = m.series.map(([k]) => { const t = document.createTextNode(''); o.val.append(h('span', {}, icon(k), t)); return t; }); }
      o.canvas.addEventListener('pointermove', e => { const r = o.canvas.getBoundingClientRect(); o.hover = Math.round((1 - (e.clientX - r.left) / r.width) * (HISTORY - 1)); this.drawMetric(o); });
      o.canvas.addEventListener('pointerleave', () => { o.hover = null; this.drawMetric(o); });
      return h('button', { class: 'metric', onclick: () => this.select({ type: 'part', id: m.id }) }, h('div', { class: 'top' }, icon(m.id), h('div', { class: 'name' }, T.metrics[m.id]), o.val), o.canvas, o.sayEl);
    }));

    for (const [, el] of this.partLabels ?? []) el.remove();
    this.partLabels = PARTS.map(id => { const el = h('button', { class: 'part', 'data-sel': `part:${id}` }, T.parts[id][0]); $('labels').append(el); return [id, el]; });
    for (const l of [...this.labels.values(), ...this.places.values(), ...this.caps.values(), ...this.tags.values(), ...this.stops.values()]) (l.el ?? l).remove();
    this.labels.clear(); this.places.clear(); this.caps.clear(); this.tags.clear(); this.stops.clear();

    this.btn = {};
    this.modes = Object.keys(T.modes).map((m, i) => h('button', { class: 'mode', 'data-mode': m, title: `${T.modes[m][1]} (${i + 1})`, onclick: () => this.action(`mode:${m}`) }, icon(m), T.modes[m][0]));
    $('bar').replaceChildren(h('div', { class: 'modes', role: 'group', 'aria-label': T.help[2][3][1] }, this.modes));
    const b = (name, glyph, run) => { const e = this.btn[name] = h('button', { 'aria-label': T.bar[name], title: T.bar[name], onclick: run }, glyph instanceof Node ? glyph : icon(glyph)); $('bar').append(e); };
    b('help', 'help', () => this.help());
    b('home', 'home', () => { this.select(null); this.stage.home(); });
    b('chill', 'chill', () => this.action('chill'));
    b('orbit', 'orbit', () => { const c = this.stage.controls; c.autoRotate = !c.autoRotate; this.stage.flight = null; this.stage.free = true; this.btn.orbit.setAttribute('aria-pressed', c.autoRotate); });
    b('panels', 'panels', () => this.togglePanels());
    b('lang', h('span', { class: 'txt' }, LANG === 'ka' ? 'EN' : 'ქარ'), () => this.action('lang'));
    b('display', 'screen', () => this.action('display'));
    b('fullscreen', 'full', () => this.action('fullscreen'));
    b('minimize', 'min', () => this.action('minimize'));
    b('quit', 'close', () => this.action('quit'));
    if (this.stage.controls.autoRotate) this.btn.orbit.setAttribute('aria-pressed', true);
    if (!$('help').hidden) this.help();
  }

  togglePanels() { this.bare = !this.bare; document.body.classList.toggle('bare', this.bare); this.btn.panels.setAttribute('aria-pressed', this.bare); this.insets(); }
  insets() {
    if (this.bare) this.stage.setInsets(0, 0, 0);
    else this.stage.setInsets($('left').getBoundingClientRect().width, $('side').getBoundingClientRect().width, $('metrics').getBoundingClientRect().height + 20);
  }

  help() {
    const box = $('help'), [title, sub, rows, ok] = T.help;
    const close = () => { box.hidden = true; this.action('helpSeen'); };
    box.replaceChildren(h('div', { role: 'dialog', 'aria-label': title }, h('h2', {}, title), h('p', {}, sub),
      h('dl', {}, rows.flatMap(([i, t, d]) => [h('dt', {}, icon(i)), h('dd', {}, h('b', {}, t), d)])), h('button', { class: 'go', onclick: close }, ok)));
    box.hidden = false;
    box.onclick = e => { if (e.target === box) close(); };
    box.querySelector('.go').focus({ preventScroll: true });
  }

  setState(st) {
    if (st.lang !== LANG) { setLang(st.lang); this.build(); if (this.s) this.set({ ...this.s, story: [] }, true); }
    const [text, btn] = $('exact').children;
    text.textContent = st.exact === 'on' ? T.exactOn : T.exactOff;
    btn.textContent = T.exactBtn[st.exact];
    btn.disabled = st.exact === 'starting';
    this.btn.display.hidden = st.displays < 2;
    this.btn.chill.setAttribute('aria-pressed', st.chill);
    for (const m of this.modes) m.setAttribute('aria-pressed', m.dataset.mode === st.mode);
    if (this.st && this.st.mode !== st.mode) this.hello(...T.modes[st.mode]);
    else if (this.st && this.st.chill !== st.chill) this.hello(...(st.chill ? T.chillOn : T.chillOff));
    this.st = st;
  }

  hello(title, text) { // names what has just changed
    const e = $('hello');
    e.replaceChildren(h('b', {}, title), h('span', {}, text));
    e.classList.add('on');
    clearTimeout(this.ht);
    this.ht = setTimeout(() => e.classList.remove('on'), 5000);
  }

  notice(text) {
    $('notice').textContent = text;
    $('notice').hidden = false;
    clearTimeout(this.nt);
    this.nt = setTimeout(() => { $('notice').hidden = true; }, 7000);
  }

  // ------------------------------------------------------------------ data, once a second
  set(s, repaint) {
    this.s = s;
    $('h-title').textContent = s.health.title[LANG];
    $('h-text').textContent = s.health.text[LANG];
    $('health').className = s.health.level;
    for (const [k, f] of Object.entries(LEGEND)) { const [v, on] = f(s); this.legend[k].v.textContent = v; this.legend[k].row.classList.toggle('off', !on); }
    const kinds = [...new Set(s.apps.map(a => a.kindId))], sig = LANG + kinds.join();
    if (sig !== this.kindSig) { this.kindSig = sig; $('figures').replaceChildren(...kinds.map(k => h('div', {}, icon(`k_${k}`), T.kinds[k])), h('div', {}, icon('star'), this.starText = document.createTextNode(''))); }
    this.starText.data = T.stars(s.processCount);
    for (const m of METRICS) {
      if (!repaint) m.series.forEach(([, f], i) => { const a = this.hist[m.id][i]; a.push(f(s)); if (a.length > HISTORY) a.shift(); });
      this.drawMetric(this.m[m.id]);
    }
    if (this.link !== s.net.kind || repaint) { this.link = s.net.kind; this.m.net.val.parentNode.firstChild.replaceWith(icon(s.net.kind === 'cable' ? 'cable' : 'net')); }
    this.board.set(s, repaint);
    this.syncLabels(s);
    if (this.sel) this.renderDetail();
  }

  drawMetric(o) {
    const c = o.canvas, dpr = window.devicePixelRatio, w = c.clientWidth, ht = c.clientHeight, hist = this.hist[o.id];
    if (!w || !hist[0].length) return;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(ht * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(ht * dpr); }
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, w, ht);
    const max = o.max ?? Math.max(o.min, ...hist.flat()) * 1.1, n = hist[0].length;
    const X = i => w - 5 - (n - 1 - i) / (HISTORY - 1) * (w - 5), Y = v => ht - 2 - v / max * (ht - 7);
    x.fillStyle = '#1b3040';
    for (const f of [0, 0.5, 1]) x.fillRect(0, Math.round(Y(max * f)), w, 1);
    hist.forEach((a, k) => {
      const col = LINE[o.series[k][0]];
      x.beginPath();
      a.forEach((v, i) => (i ? x.lineTo(X(i), Y(v)) : x.moveTo(X(i), Y(v))));
      x.strokeStyle = col; x.lineWidth = 2; x.lineJoin = 'round'; x.stroke();
      if (hist.length === 1) {
        x.lineTo(X(n - 1), ht); x.lineTo(X(0), ht); x.closePath();
        const g = x.createLinearGradient(0, 0, 0, ht); g.addColorStop(0, `${col}55`); g.addColorStop(1, `${col}08`);
        x.fillStyle = g; x.fill();
      }
      x.fillStyle = col; x.beginPath(); x.arc(X(n - 1), Y(a.at(-1)), 4, 0, 7); x.fill();
    });
    const at = o.hover === null ? n - 1 : n - 1 - o.hover, i = at >= 0 && at < n ? at : n - 1;
    if (o.hover !== null && i === at) { x.fillStyle = '#9db7c7'; x.fillRect(X(i), 0, 1, ht); }
    if (o.two) o.two.forEach((t, k) => { t.data = o.fmt(hist[k][i]); });
    else o.val.textContent = o.fmt(hist.reduce((v, a) => v + a[i], 0));
    o.sayEl.textContent = o.hover !== null && i === at ? T.ago(o.hover) : o.say(this.s);
  }

  // ------------------------------------------------------------------ labels
  syncLabels(s) {
    const seen = new Set(), box = $('labels');
    for (const a of s.apps) {
      seen.add(a.id);
      let l = this.labels.get(a.id);
      if (!l) {
        l = { s: h('span', {}), t: document.createTextNode(''), b: h('b', {}) };
        l.el = h('button', { class: 'app gone', 'data-sel': `app:${a.id}` }, l.b, l.s);
        l.s.append(l.t);
        box.append(l.el);
        this.labels.set(a.id, l);
      }
      if (l.b.textContent !== a.title) l.b.textContent = a.title; // follows the language
      const [kind, power] = activity(a)[0], quiet = power < 0.05, ic = quiet ? null : kind;
      if (l.kind !== ic) { l.kind = ic; l.s.replaceChildren(...(ic ? [icon(ic === 'ram' ? 'hex' : ic)] : []), l.t); }
      l.t.data = quiet ? T.idle : T.act[kind](kind === 'cpu' || kind === 'gpu' ? T.pct(a[kind]) : kind === 'ram' ? `${a.ramDelta > 0 ? '+' : '−'}${T.rate(Math.abs(a.ramDelta))}` : T.rate(a[kind]));
      l.el.classList.toggle('dim', this.sel?.type === 'app' && this.sel.id !== a.id);
    }
    for (const [id, l] of this.labels) if (!seen.has(id)) { l.el.remove(); this.labels.delete(id); }

    const byId = this.nodes = new Map(s.nodes.map(n => [n.id, n])), end = x => x.path?.split('>').at(-1);
    for (const [id, o] of this.stops) if (!byId.has(id)) { o.el.remove(); this.stops.delete(id); }
    for (const n of s.nodes) {
      let o = this.stops.get(n.id);
      if (!o) { o = { b: h('b', {}), v: h('span', {}) }; o.el = h('button', { class: 'stop gone', 'data-sel': `node:${n.id}` }, o.b, o.v); box.append(o.el); this.stops.set(n.id, o); }
      o.n = n;
      o.b.textContent = n.org;
      o.v.textContent = [T.roles[n.role][0], this.placeOf(n)].filter(Boolean).join(', ');
      o.el.classList.toggle('end', n.end);
    }

    const want = new Map(s.places.slice(0, 6).map(c => [c.id, c]));
    for (const [cc, p] of this.places) if (!want.has(cc)) { p.remove(); this.places.delete(cc); }
    for (const [cc, c] of want) {
      let p = this.places.get(cc);
      if (!p) { p = h('div', { class: 'place gone' }, h('b', {}), h('span', {}), h('div', { class: 'dots' })); box.append(p); this.places.set(cc, p); }
      const main = byId.get(c.ends[0]);
      p.children[0].textContent = main?.further ? T.further(main.city ?? c.name) : c.name;
      p.children[1].textContent = c.orgs.join(', ');
      const who = s.apps.filter(a => a.hosts.some(x => c.ends.includes(end(x)))).map(a => hexOf(a.id)); // whose lines end here
      if (p.who !== who.join()) { p.who = who.join(); p.children[2].replaceChildren(...who.map(hex => { const d = h('i', {}); d.style.background = hex; return d; })); }
    }

    const keys = new Set(this.stage.captions.map(st => st.key));
    for (const [k, c] of this.caps) if (!keys.has(k)) { c.el.remove(); this.caps.delete(k); }
    for (const st of this.stage.captions) {
      let c = this.caps.get(st.key);
      if (!c) { c = { t: document.createTextNode('') }; c.el = h('div', { class: 'cap gone' }, icon(st.kind === 'ram' ? 'hex' : st.kind), c.t); box.append(c.el); this.caps.set(st.key, c); }
      c.st = st;
      const f = T.cap[st.kind];
      c.t.data = `${s.apps.find(a => a.id === st.app)?.title ?? ''}: ${typeof f === 'function' ? f(st.v) : f}`;
    }
    // name tags on the lines between the router and the provider
    const tags = this.stage.threads.tags, live = new Set(tags.map(t => t.id));
    for (const [id, t] of this.tags) if (!live.has(id)) { t.el.remove(); this.tags.delete(id); }
    for (const t of tags) {
      let o = this.tags.get(t.id);
      if (!o) { o = { b: h('b', {}), v: h('span', {}) }; o.el = h('button', { class: 'tag gone', 'data-sel': `app:${t.id}` }, o.b, o.v); box.append(o.el); this.tags.set(t.id, o); }
      o.t = t;
      o.el.style.setProperty('--own', hexOf(t.id));
      o.b.textContent = s.apps.find(a => a.id === t.id)?.title ?? '';
      o.v.textContent = T.rate(t.down + t.up);
    }
    const wifi = s.net.cards.find(c => c.kind === 'wifi' && c.on), lan = s.net.cards.find(c => c.kind === 'cable');
    this.hasLan = !!lan;
    const part = (id, text) => { const el = this.partLabels.find(p => p[0] === id)[1]; if (el.textContent !== text) el.textContent = text; };
    part('provider', T.ispTag(s.provider.name));
    part('router', wifi && s.net.kind !== 'cable' ? `${T.parts.router[0]}: Wi-Fi ${wifi.signal ?? '–'}%` : lan?.on ? `${T.parts.router[0]}: ${T.link.cable}` : T.parts.router[0]);
    part('net', `${T.parts.net[0]}: ${T.packets(Math.round(s.net.pktIn + s.net.pktOut))}`);
    if (lan) this.partLabels.find(p => p[0] === 'cable')[1].textContent = lan.on ? T.cableOn(T.rate(lan.down), T.rate(lan.up)) : T.cableOff;
  }

  placeOf(n) { const p = n.city ?? n.country; return p && (n.further ? T.further(p) : p); }

  // Positions, every frame. Earlier labels keep their place; later ones that would cover them wait.
  frame() {
    const st = this.stage, taken = [], rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const { l: left, r: right } = st.inset, lo = left ? left + 1.8 * rem : 0, hi = innerWidth - (right ? right + 1.8 * rem : 0);
    for (const [id, on] of [['bar', !document.body.classList.contains('idle')], ['hello', $('hello').classList.contains('on')]]) { // nothing shows through these two
      if (on) { const r = $(id).getBoundingClientRect(); taken.push([r.left, r.top, r.right, r.bottom]); }
    }
    const put = (el, p, ax, ay, dy, dx = 0) => {
      let ok = !!p;
      if (ok) {
        const w = el.offsetWidth, hgt = el.offsetHeight, x = p[0] + dx + ax * w / 100, y = p[1] + dy + ay * hgt / 100;
        ok = x > lo && x + w < hi && taken.every(([a, b, c, d]) => x + w < a || x > c || y + hgt < b || y > d);
        if (ok) taken.push([x, y, x + w, y + hgt]);
      }
      el.classList.toggle('gone', !ok);
      if (ok) el.style.transform = `translate(${(p[0] + dx).toFixed(1)}px, ${(p[1] + dy).toFixed(1)}px) translate(${ax}%, ${ay}%)`;
    };
    for (const [id, l] of this.labels) {
      const o = st.orbs.map.get(id);
      const p = o && !o.leaving && o.scale > 0.4 ? st.screen(o.group.position) : null;
      put(l.el, p, -50, 0, p ? st.pixels(o.radius, o.group.position) * 1.12 + 3 : 0);
    }
    for (const [id, el] of this.partLabels) { const isp = id === 'provider', p = id === 'cable' && !this.hasLan ? null : st.screen(st.labelPoint(id), isp); put(el, p, -50, isp ? -100 : -50, isp && p ? -st.pixels(0.95 * st.threads.step / 0.165, st.threads.world.at) - 4 : 0); }
    const wire = this.partLabels.find(p => p[0] === 'cable')[1];
    for (let i = 1; i < 10 && this.hasLan && wire.classList.contains('gone'); i++) put(wire, st.screen(st.labelPoint('cable', i % 5)), i < 5 ? -50 : -100, -50, 0); // something covers it here: try farther along, then to the left
    for (const o of this.tags.values()) { const p = st.threads.tagPoint(o.t, this.tv ??= st.tmp.clone()); put(o.el, p && !(this.sel?.type === 'app' && this.sel.id !== o.t.id) ? st.screen(p) : null, -50, -50, 0); }
    const ways = st.threads.ways, close = ways.zoom < 0.45, chosen = this.wayOf(), mine = chosen && new Set(chosen.split('>'));
    const stops = [...this.stops.values()].sort((a, b) => (this.sel?.id === b.n.id) - (this.sel?.id === a.n.id) || b.n.end - a.n.end), v = this.nv ??= st.tmp.clone();
    for (const o of stops) {
      const p = close ? ways.world(o.n.id, v) : null;
      o.p = p && st.screen(p, true); o.r = o.p ? st.pixels(ways.size(ways.zoom), p) * 1.1 + 3 : 0;
      if (o.p) { const b = o.r * 0.62; taken.push([o.p[0] - b, o.p[1] - b, o.p[0] + b, o.p[1] + b]); } // names do not cover the stations
    }
    for (const o of stops) {
      const at = !mine || mine.has(o.n.id) ? o.p : null, r = o.r;
      put(o.el, at, ...(at ? SIDES[o.side ?? 0](r) : [0, 0, 0]));
      if (at && o.el.classList.contains('gone')) for (let i = 0; i < SIDES.length && o.el.classList.contains('gone'); i++) { o.side = i; put(o.el, at, ...SIDES[i](r)); } // no room here: try another side
    }
    for (const [cc, el] of this.places) put(el, close ? null : st.screen(st.globe.anchor(cc, this.pv ??= st.tmp.clone()), true), 0, -50, 0);
    for (const o of st.orbs.map.values()) { // a caption never covers a figure
      const p = o.leaving ? null : st.screen(o.group.position), r = p ? st.pixels(o.radius, o.group.position) * 0.8 : 0;
      if (p) taken.push([p[0] - r, p[1] - r, p[0] + r, p[1] + r]);
    }
    for (const c of this.caps.values()) put(c.el, this.sel?.type === 'app' && this.sel.id !== c.st.app ? null : st.screen(c.st.mid), -50, -50, 0);
  }

  // ------------------------------------------------------------------ details
  select(sel) {
    if (sel?.type === 'star') sel = null;
    this.sel = sel;
    this.way = null;
    this.orders = null;
    this.onSelect(sel);
    $('detail').hidden = !sel;
    $('feed').hidden = !!sel;
    if (sel && this.s) { $('detail').scrollTop = 0; this.renderDetail(); }
    if (this.s) this.syncLabels(this.s);
  }

  // Lists in the detail panel keep their order; the biggest rises to the top only now and then.
  calm(key, list, id) {
    const m = this.orders ??= new Map(), now = Date.now();
    let o = m.get(key);
    if (!o || now - o.at > 12000) m.set(key, o = { at: now, ids: list.map(id) });
    list.forEach((x, i) => { // a newcomer goes in front of the first one that is smaller
      if (o.ids.includes(id(x))) return;
      const next = list.slice(i + 1).find(y => o.ids.includes(id(y)));
      o.ids.splice(next ? o.ids.indexOf(id(next)) : o.ids.length, 0, id(x));
    });
    return list.concat().sort((a, b) => o.ids.indexOf(id(a)) - o.ids.indexOf(id(b)));
  }

  // the way that is shown in the panel: the one that was clicked, or the busiest of the program
  wayOf() {
    if (this.sel?.type !== 'app') return null;
    const hosts = this.s?.apps.find(a => a.id === this.sel.id)?.hosts.filter(x => x.path) ?? [];
    return (hosts.find(x => x.path === this.way) ?? hosts[0])?.path ?? null;
  }
  // every station from this computer to the server, one under the other
  timeline(path) {
    const s = this.s, way = s.paths.find(p => p.id === path);
    if (!way) return [];
    const stop = (sel, ic, title, sub, ms, sea) => h('li', { class: sea ? 'over-sea' : '' }, sea ? h('em', {}, icon('sea'), T.sea) : '', h('button', { onclick: () => this.select(sel) }, icon(ic), h('span', {}, h('b', {}, title), sub ? h('small', {}, sub) : ''), ms === null || ms === undefined ? '' : h('i', {}, T.ms(ms))));
    const nodes = way.nodes.map(id => this.nodes.get(id)), guess = nodes.at(-1)?.guess;
    return [h('h4', {}, T.way, h('button', { class: 'to-map', onclick: () => this.stage.focus({ type: 'way', id: path }) }, icon('focus'), T.onMap)),
      h('ol', { class: 'way' }, stop({ type: 'part', id: 'net' }, 'pc', T.me, s.net.name), stop({ type: 'part', id: 'router' }, 'router', T.parts.router[0], '', s.provider.routerMs), stop({ type: 'part', id: 'provider' }, 'provider', T.parts.provider[0], [s.provider.name, s.provider.country].filter(Boolean).join(', '), s.provider.ms),
        nodes.map((n, i) => n && stop({ type: 'node', id: n.id }, n.role, T.roles[n.role][0], [n.org, this.placeOf(n)].filter(Boolean).join(', '), n.ms, way.sea[i]))),
      guess ? h('p', { class: 'note' }, this.st?.trace === false ? T.unmeasured : T.measuring) : ''];
  }

  renderDetail() {
    const s = this.s, d = $('detail'), sel = this.sel, k = T.kv;
    const close = h('button', { 'aria-label': T.close, onclick: () => this.select(null) }, icon('close'));
    const kv = (i, name, v) => [icon(i), h('span', {}, name), h('b', {}, v)];
    const pair = (i, name, ...two) => [icon(i), h('span', {}, name), h('b', { class: 'pair' }, approx.trim(), two.map(([ic, v]) => h('span', {}, icon(ic), T.rate(v))))];
    const scroll = d.scrollTop, focused = d.contains(document.activeElement), approx = s.exact ? '' : '≈ ';
    if (sel.type === 'app') {
      const a = s.apps.find(x => x.id === sel.id);
      if (!a) { this.select(null); return; }
      const mark = () => { const i = icon(`k_${a.kindId}`); i.style.color = hexOf(a.id); return i; };
      d.replaceChildren(
        h('header', {}, this.icons.has(a.path) ? h('img', { src: this.icons.get(a.path), alt: '' }) : mark(), h('div', {}, h('h3', {}, a.title), h('small', {}, mark(), T.kinds[a.kindId])), close),
        h('p', { class: 'what' }, a.what),
        h('div', { class: 'kv' }, kv('cpu', k.cpu, T.pct(a.cpu)), kv('ram', k.ram, T.bytes(a.ram)), kv('gpu', k.gpu, T.pct(a.gpu)),
          pair('net', T.metrics.net, ['down', a.down], ['up', a.up]), pair('disk', T.metrics.disk, ['read', a.read], ['write', a.write])),
        ...(a.hosts.length ? [h('h4', {}, T.talks), h('ul', { class: 'list' }, this.calm('hosts', a.hosts.slice(0, 6), x => x.path ?? x.org).map(x => { const on = !!x.path && x.path === this.wayOf(), n = this.nodes.get(x.path?.split('>').at(-1));
          return h('li', { class: on ? 'on' : '' }, h(x.path ? 'button' : 'div', x.path ? { 'aria-pressed': on, onclick: () => { this.way = x.path; this.renderDetail(); this.stage.focus({ type: 'way', id: x.path }); } } : {}, h('span', {}, x.org, h('small', {}, [n ? this.placeOf(n) : x.country, x.host].filter(Boolean).join(', '))), h('b', {}, x.down + x.up > 20 ? approx + T.rate(x.down + x.up) : T.silent))); }))] : []),
        ...(this.wayOf() ? this.timeline(this.wayOf()) : []),
        ...(this.board.past.has(a.id) ? [h('h4', {}, T.news), h('ul', { class: 'list news' }, this.board.past.get(a.id).map(e => { const d = new Date(e.at); return h('li', {}, icon(e.type === 'ram' ? 'hex' : e.type), h('span', {}, e.text[LANG]), h('time', {}, `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)); }))] : []),
        ...(a.services ? [h('h4', {}, T.services), h('p', { class: 'note' }, a.services.join(', '))] : []),
        h('p', { class: 'note' }, `${T.processes(a.count)}${a.path ? `. ${a.path}` : ''}`));
    } else if (sel.type === 'node') {
      const n = this.nodes.get(sel.id);
      if (!n) { this.select(null); return; }
      const [name, what] = T.roles[n.role], place = [n.city, n.country].filter(Boolean).join(', '), who = s.apps.filter(a => a.hosts.some(x => x.path?.split('>').includes(n.id)));
      const sum = a => a.hosts.reduce((v, x) => v + (x.path?.split('>').includes(n.id) ? x.down + x.up : 0), 0);
      d.replaceChildren(h('header', {}, icon(n.role), h('div', {}, h('h3', {}, name), h('small', {}, n.org)), close), h('p', { class: 'what' }, what),
        h('div', { class: 'kv' }, kv('provider', k.who, n.org), kv('home', k.place, place ? (n.further ? T.further(n.city ?? n.country) : n.sure ? place : T.about(place)) : T.nowhere), ...(n.ms === null ? [] : [kv('net', k.ping, T.ms(n.ms))])),
        n.near && n.registered ? h('p', { class: 'note' }, T.near(n.registered)) : '',
        ...(who.length ? [h('h4', {}, T.passing), h('ul', { class: 'list' }, this.calm('who', who, a => a.id).map(a => { const i = icon(`k_${a.kindId}`), v = sum(a); i.style.color = hexOf(a.id); return h('li', {}, h('button', { onclick: () => this.select({ type: 'app', id: a.id }) }, h('span', { class: 'who' }, i, a.title), h('b', {}, v > 20 ? approx + T.rate(v) : T.silent))); }))] : []),
        h('p', { class: 'note' }, T.found));
    } else if (sel.type === 'part') {
      const wifi = s.net.cards.find(c => c.kind === 'wifi'), lan = s.net.cards.find(c => c.kind === 'cable');
      const card = c => (c ? [kv(c.kind === 'cable' ? 'cable' : 'net', k.state, c.on ? T.on : T.off), ...(c.on ? [kv('down', k.down, T.rate(c.down)), kv('up', k.up, T.rate(c.up)), kv('down', k.pin, T.perSec(Math.round(c.pktIn))), kv('up', k.pout, T.perSec(Math.round(c.pktOut))),
        ...(c.signal ? [kv('net', k.signal, `${c.signal}%`)] : []), kv(c.kind === 'cable' ? 'cable' : 'net', k.max, T.mbps(Math.round(c.speed / 1e6)))] : [])] : []);
      const facts = {
        cpu: () => [kv('cpu', k.load, T.pct(s.cpu.total)), kv('cpu', k.speed, T.ghz((s.cpu.mhz / 1000).toFixed(1)))],
        ram: () => [kv('ram', k.used, T.bytes(s.mem.used)), kv('ram', k.free, T.bytes(s.mem.total - s.mem.used))],
        gpu: () => (s.gpu ? [kv('gpu', k.load, T.pct(s.gpu.util)), ...(s.gpu.temp ? [kv('gpu', k.temp, `${s.gpu.temp}°C`)] : []), kv('gpu', k.vram, `${T.bytes(s.gpu.used)} / ${T.bytes(s.gpu.total)}`)] : []),
        disk: () => [kv('read', k.read, T.rate(s.disk.read)), kv('write', k.write, T.rate(s.disk.write)), ...s.disk.drives.map(v => kv('disk', k.drive(v.name), `${T.bytes(v.free)} / ${T.bytes(v.total)}`))],
        net: () => [...(wifi ? [h('h4', { class: 'wide' }, 'Wi-Fi'), ...card(wifi)] : []), ...(lan ? [h('h4', { class: 'wide' }, 'Ethernet'), ...card(lan)] : [])],
        router: () => [kv('down', k.down, T.rate(s.net.down)), kv('up', k.up, T.rate(s.net.up)), ...(s.provider.routerMs === null ? [] : [kv('net', k.ping, T.ms(s.provider.routerMs))])],
        provider: () => [...(s.provider.name ? [kv('net', k.who, s.provider.name)] : []), ...(s.provider.country ? [kv('home', k.where, s.provider.country)] : []), ...(s.provider.ms === null ? [] : [kv('net', k.ping, T.ms(s.provider.ms))]), kv('down', k.down, T.rate(s.net.down)), kv('up', k.up, T.rate(s.net.up))],
        cable: () => card(lan),
      }[sel.id]();
      const model = { cpu: s.host?.cpu, gpu: s.gpu?.name }[sel.id], top = s.top[['router', 'cable', 'provider'].includes(sel.id) ? 'net' : sel.id];
      const fmt = { cpu: T.pct, gpu: T.pct, ram: T.bytes }[sel.id] ?? (v => (s.exact || sel.id === 'ram' ? '' : '≈ ') + T.rate(v));
      const [name, what] = T.parts[sel.id];
      d.replaceChildren(h('header', {}, icon(sel.id), h('div', {}, h('h3', {}, name), model ? h('small', {}, model) : ''), close),
        h('p', { class: 'what' }, what(s.cpu.cores.length)), h('div', { class: 'kv' }, facts.flat()),
        ...(top.length ? [h('h4', {}, T.top), h('ul', { class: 'list' }, this.calm('top', top, x => x.id).map(x => h('li', {}, h('span', {}, x.title), h('b', {}, fmt(x.v)))))] : []),
        ...(sel.id === 'cpu' ? [h('p', { class: 'note' }, T.uptime(T.duration(Math.floor(s.uptime / 86400), Math.floor(s.uptime / 3600) % 24, Math.floor(s.uptime / 60) % 60)))] : []));
    } else {
      d.replaceChildren(h('header', {}, icon('net'), h('div', {}, h('h3', {}, T.internet), h('small', {}, T.conns(s.conns.length))), close),
        h('p', { class: 'what' }, T.globe),
        h('h4', {}, T.stations), h('ul', { class: 'roles' }, [...new Set(s.nodes.map(n => n.role))].map(r => h('li', {}, icon(r), h('span', {}, h('b', {}, T.roles[r][0]), T.roles[r][1])))),
        h('h4', {}, T.talks),
        h('ul', { class: 'list' }, this.calm('conns', s.conns.slice(0, 40), c => `${c.app}|${c.ip}|${c.port}`).map(c => h('li', {},
          h('span', {}, `${c.app} → ${c.org}`, h('small', {}, [c.country, c.host, `${c.proto} ${c.ip}:${c.port}`].filter(Boolean).join(', ')), c.pktIn !== null && c.pktIn + c.pktOut > 0 ? h('small', {}, T.pkts(c.pktIn, c.pktOut)) : ''),
          h('b', {}, c.down + c.up > 20 ? approx + T.rate(c.down + c.up) : '')))));
    }
    d.scrollTop = scroll;
    if (focused) d.querySelector('header button').focus({ preventScroll: true });
  }

  tip(x, y, title, sub) {
    const t = $('tip');
    if (!title) { t.hidden = true; return; }
    t.replaceChildren(title, sub ? h('small', {}, sub) : '');
    t.hidden = false;
    const r = t.getBoundingClientRect();
    t.style.transform = `translate(${Math.min(x + 16, innerWidth - r.width - 8)}px, ${Math.min(y + 18, innerHeight - r.height - 8)}px)`;
  }
}
