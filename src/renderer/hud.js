import { FINISHES } from './scene/air.js';
import { Board } from './board.js';
import { FLOWS, HEX, hexOf } from './palette.js';
import { h, icon } from './format.js';
import { LANG, MAC, T, setLang } from './i18n.js';
import { activity } from './scene/stage.js';

const $ = id => document.getElementById(id);
const HISTORY = 240; // 120 seconds at 500ms ticks
const LINE = { ...HEX, gpu: '#9484f0', disk: HEX.read };
const PARTS = ['cpu', 'ram', 'gpu', 'disk', 'net', 'router', 'provider', 'cable'];
const mainCard = s => s.net.cards.find(c => c.name === s.net.name);
const tempTone = c => (c >= 82 ? 'hot' : c >= 65 ? 'warm' : 'cool');

const watts = v => T.kv.w(v), about = v => `≈ ${watts(v)}`;
// the state of the battery in a word, and its watts with their direction
const batteryIs = b => T.energy[b.charging ? 'charging' : !b.ac ? 'drains' : b.pct >= 100 ? 'full' : 'holds'];
const cellWatts = v => [T.energy[v < -0.05 ? 'out' : 'into'], T.energy.w(Math.abs(v))];
const lasts = min => { const m = Math.max(5, Math.round(min / 5) * 5); return T.duration(0, Math.floor(m / 60), m % 60); };
const pressure = s => (MAC ? T.pressure[s.mem.pressure] ?? null : null); // macOS says how hard memory is; Windows has no such word

const LEGEND = {
  down: s => [T.rate(s.net.down), s.net.down > 200], up: s => [T.rate(s.net.up), s.net.up > 200],
  read: s => [T.rate(s.disk.read), s.disk.read > 1000], write: s => [T.rate(s.disk.write), s.disk.write > 1000],
  cpu: s => [T.pct(s.cpu.total), true], gpu: s => (s.gpu ? [T.pct(s.gpu.util), s.gpu.util > 0.5] : [T.none, false]),
  ram: s => { const d = s.apps.reduce((v, a) => v + Math.abs(a.ramDelta), 0); return d > 100000 ? [`± ${T.rate(d)}`, true] : [T.calmRam, false]; },
  input: s => [s.input ? T.inputOn : T.inputOff, s.input],
  energy: s => [s.energy ? T.energy.w(s.energy.system) : T.none, !!s.energy],
  live: s => { const v = s.apps.reduce((x, a) => x + a.live, 0); return [T.rate(v), v > 100]; },
};

// where a label of the board may move when its place is taken: a little up, down or aside
const SPREAD = [[0, 0], [0, -26], [0, 26], [-60, 0], [60, 0], [-60, -26], [60, -26], [0, -52], [-110, -14], [110, -14], [0, 52]].map(([x, y]) => [-50, -50, y, x]);
const NEAR = [[0, 0], [0, 20], [0, -20], [-34, 0], [34, 0], [-34, 20], [34, 20]].map(([x, y]) => [-50, -50, y, x]);
const SIDES = [r => [-50, 0, r], r => [-50, -100, -r], r => [0, -50, 0, r], r => [-100, -50, 0, -r]];

const METRICS = [
  { id: 'cpu', max: 100, series: [['cpu', s => s.cpu.total]], fmt: v => T.pct(v),
    say: s => T.cpuSay(s.cpu.total, s.temps?.cpu, s.temps?.cpuReal) },
  { id: 'ram', max: 100, series: [['ram', s => s.mem.used / s.mem.total * 100]], fmt: v => T.pct(v),
    say: s => { const p = pressure(s); return p ? T.pressure.short(p[0], s.mem.swap > 0 ? T.bytes(s.mem.swap) : '') : T.ramSay(T.bytes(s.mem.used), T.bytes(s.mem.total)); } },
  { id: 'gpu', max: 100, series: [['gpu', s => s.gpu?.util ?? 0]], fmt: v => T.pct(v),
    say: s => {
      const gt = s.gpu?.temp ?? s.temps?.gpu;
      const gr = !!(s.gpu?.temp || s.temps?.gpuReal);
      return gt ? T.temp(gt, gr) : (s.gpu?.name ?? T.notFound);
    } },
  { id: 'disk', min: 2 << 20, series: [['read', s => s.disk.read], ['write', s => s.disk.write]], fmt: v => T.rate(v),
    say: s => T.diskSay(T.rate(s.disk.read), T.rate(s.disk.write), s.temps?.disk, s.temps?.diskReal) },
  { id: 'net', min: 100 << 10, series: [['down', s => s.net.down], ['up', s => s.net.up]], two: true, fmt: v => T.rate(v),
    say: s => {
      if (!s.net.name) return T.offline;
      const c = mainCard(s);
      const maxBps = (c?.speed ?? 0) / 8;
      const util = maxBps > 0 ? ((s.net.down + s.net.up) / maxBps) * 100 : 0;
      const utilTxt = util > 0.05 && util < 1 ? '<1%' : `${Math.min(100, Math.round(util))}%`;
      return T.netSay(T.link[s.net.kind], c?.signal, utilTxt, Math.round(s.net.pktIn + s.net.pktOut));
    } },
];

export class Hud {
  constructor(stage, action, onSelect, onHover, onStress) {
    Object.assign(this, {
      stage, action, onSelect, onStress, which: stage.laptop.mac ?? null,
      sel: null,
      icons: new Map(),
      labels: new Map(), places: new Map(), caps: new Map(), tags: new Map(), stops: new Map(), nodes: new Map(),
      bare: false,
      folded: { left: false, right: false, bottom: false },
      stressState: { active: false, kind: null, progress: 0, leftSec: 0, rate: 0, unit: '' },
      detailKey: '',
      detailRefs: null,
    });
    this.hist = Object.fromEntries(METRICS.map(m => [m.id, m.series.map(() => [])]));
    $('exact').lastElementChild.addEventListener('click', () => this.action('exact'));
    $('fold-left').addEventListener('click', () => this.toggleFold('left'));
    $('fold-right-feed').addEventListener('click', () => this.toggleFold('right'));
    $('fold-bottom').addEventListener('click', () => this.toggleFold('bottom'));
    this.board = new Board($('board'), $('notes'), { select: sel => this.select(sel), hover: onHover });
    this.build();
  }

  toggleFold(which) {
    this.folded[which] = !this.folded[which];
    document.body.classList.toggle(`fold-${which}`, this.folded[which]);
    this.syncFoldTabs();
    this.insets();
  }

  syncFoldTabs() {
    if (this.tabLeft) this.tabLeft.hidden = !this.folded.left || this.bare;
    if (this.tabRight) this.tabRight.hidden = !this.folded.right || this.bare;
    if (this.tabBottom) this.tabBottom.hidden = !this.folded.bottom || this.bare;
  }

  // Everything with words in it. Runs when booting or when the language changes.
  build() {
    if (!this.s) { $('h-title').textContent = T.wait[0]; $('h-text').textContent = T.wait[1]; }
    $('t-temps').textContent = T.tempsTitle;
    $('t-stress').textContent = T.stressTitle;
    $('t-legend').textContent = T.legend;
    $('t-figures').textContent = T.figures;
    $('t-now').textContent = T.now;

    $('fold-left').title = T.collapse.left;
    $('fold-left').replaceChildren(icon('chevL'));
    $('fold-right-feed').title = T.collapse.right;
    $('fold-right-feed').replaceChildren(icon('chevR'));
    $('fold-bottom').title = T.collapse.bottom;
    $('fold-bottom').replaceChildren(icon('chevD'));

    this.tabLeft = h('button', { class: 'fold-restore r-left', hidden: true, title: T.collapse.left, onclick: () => this.toggleFold('left') }, icon('chevR'));
    this.tabRight = h('button', { class: 'fold-restore r-right', hidden: true, title: T.collapse.right, onclick: () => this.toggleFold('right') }, icon('chevL'));
    this.tabBottom = h('button', { class: 'fold-restore r-bottom', hidden: true, title: T.collapse.restoreBottom, onclick: () => this.toggleFold('bottom') }, icon('chevU'), ' ', h('span', {}, T.collapse.restoreBottom));
    $('fold-tabs').replaceChildren(this.tabLeft, this.tabRight, this.tabBottom);
    this.syncFoldTabs();

    // Device chassis switcher (auto-detected + 1-click preview)
    this.chassisBtns = {};
    const mkChassis = mode => {
      const btn = h('button', {
        class: `ff-btn${this.stage.laptop.formFactor === mode ? ' on' : ''}`,
        onclick: () => {
          this.stage.laptop.setFormFactor(mode, true);
          this.syncChassisUI();
          if (this.sel?.id === 'battery') { this.detailKey = ''; this.renderDetail(); }
        },
      }, icon(mode === 'laptop' ? 'laptop' : 'pc'), ' ', h('span', {}, T.chassisModes[mode]));
      this.chassisBtns[mode] = btn;
      return btn;
    };
    this.chassisTag = h('small', { class: 'ff-auto' }, '');
    $('chassis-row').replaceChildren(
      h('span', { class: 'ff-lbl' }, T.chassisLabel, this.chassisTag),
      h('div', { class: 'ff-group' }, mkChassis('laptop'), mkChassis('desktop')),
    );
    if (MAC) { // the computer is known; its colour and the name on its back can be changed
      this.finishes = this.swatches(id => this.action(`finish:${id}`));
      this.lidInput = h('input', { type: 'text', maxlength: 18, spellcheck: 'false', 'aria-label': T.lid.name, title: T.lid.hint });
      this.lidInput.addEventListener('change', () => this.action('lidName', this.lidInput.value));
      this.lidInput.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') { if (e.key === 'Escape') this.lidInput.value = this.st?.lidName ?? ''; this.lidInput.blur(); } });
      this.lidSwitch = h('button', { class: 'switch', role: 'switch', 'aria-label': T.lid.show, title: T.lid.show, onclick: () => this.action('lidShown') });
      const row = $('chassis-row');
      row.className = 'mac';
      row.replaceChildren(h('b', { class: 'mac-name' }, [this.which.name, this.which.size && `${this.which.size}″`, this.which.chip].filter(Boolean).join(' ')),
        ...(this.finishes.length > 1 ? [h('div', { class: 'ff-group', role: 'group', 'aria-label': T.finish }, this.finishes)] : []),
        h('div', { class: 'mac-lid' }, h('span', { class: 'ff-lbl' }, T.lid.name), this.lidInput, this.lidSwitch));
      if (this.st) this.syncLid(this.st);
    }
    this.syncChassisUI();

    // Hardware Temperature gauges (in-place updated, zero flicker)
    this.tempRows = {};
    const tempTargets = { cpu: { type: 'part', id: 'cpu' }, gpu: { type: 'part', id: 'gpu' }, disk: { type: 'part', id: 'disk' }, board: { type: 'bit', id: 'chipset', of: null }, chip: MAC ? { type: 'bit', id: 'm3', of: 'cpu' } : { type: 'part', id: 'cpu' }, battery: { type: 'bit', id: 'battery', of: null } };
    const sensorRows = ['chip', 'cpu', 'gpu', 'disk', 'board', 'battery'].map(k => {
      const valEl = h('b', { class: 't-val' }, '– °C');
      const barEl = h('i', {});
      const row = h('button', { class: 'temp-row cool', onclick: () => this.select(tempTargets[k]) },
        icon('temp'),
        h('span', { class: 't-name' }, T.tempSensors[k]),
        valEl,
        h('div', { class: 't-track' }, barEl),
      );
      row.hidden = k === 'chip' || k === 'battery';
      this.tempRows[k] = { row, valEl, barEl };
      return row;
    });
    this.extraZonesBox = h('div', { class: 'temp-zones' });
    this.tempNoteEl = h('small', { class: 'temp-note', hidden: true }, T.tempApproxNote);
    $('temps-box').replaceChildren(...sensorRows, this.extraZonesBox, this.tempNoteEl);

    // Interactive Real-Time Stress Test Studio
    this.stressBtns = {};
    const btnGrid = h('div', { class: 'stress-grid' }, ...Object.keys(T.stressBtns).map(kind => {
      const icName = kind === 'combo' ? 'flame' : kind;
      const b = h('button', {
        class: `stress-btn${kind === 'combo' ? ' wide' : ''}`,
        onclick: () => this.triggerStress(kind),
      }, icon(icName), h('span', {}, T.stressBtns[kind]));
      this.stressBtns[kind] = b;
      return b;
    }));
    this.stressStatusTitle = h('b', {}, '');
    this.stressScoreEl = h('span', { class: 'stress-score' }, '');
    this.stressFillEl = h('i', {});
    this.stressLiveCard = h('div', { class: 'stress-live', hidden: true },
      h('div', { class: 'sl-top' }, icon('flame'), this.stressStatusTitle, this.stressScoreEl),
      h('div', { class: 'sl-bar' }, this.stressFillEl),
      h('button', { class: 'stress-stop', onclick: () => this.triggerStress(null) }, T.stressStop),
    );
    $('stress-box').replaceChildren(h('p', { class: 'stress-sub' }, T.stressSub), btnGrid, this.stressLiveCard);
    this.syncStressUI();

    this.legend = {};
    $('legend').replaceChildren(...FLOWS.filter(k => MAC || k !== 'energy').sort((a, b) => Object.keys(LEGEND).indexOf(a) - Object.keys(LEGEND).indexOf(b)).map(k => {
      const v = h('span', {}, ''), row = h('div', { class: 'row off' }, icon(k === 'ram' ? 'hex' : k === 'energy' ? 'power' : k), h('b', {}, T.flows[k]), v);
      this.legend[k] = { v, row };
      return row;
    }));

    this.m = {};
    $('metrics').replaceChildren(...METRICS.map(m => {
      const o = this.m[m.id] = {
        ...m,
        val: h('div', { class: `val${m.two ? ' two' : ''}` }),
        sayEl: h('div', { class: 'say' }),
        canvas: h('canvas', { 'aria-hidden': 'true' }),
        hover: null,
        disp: m.series.map(() => 0),
        target: m.series.map(() => 0),
        inited: false,
      };
      if (m.two) { o.two = m.series.map(([k]) => { const t = document.createTextNode(''); o.val.append(h('span', {}, icon(k), t)); return t; }); }
      o.canvas.addEventListener('pointermove', e => { const r = o.canvas.getBoundingClientRect(); o.hover = Math.round((1 - (e.clientX - r.left) / r.width) * (HISTORY - 1)); this.drawMetric(o); });
      o.canvas.addEventListener('pointerleave', () => { o.hover = null; this.drawMetric(o); });
      return h('button', { class: 'metric', onclick: () => this.select({ type: 'part', id: m.id }) }, h('div', { class: 'top' }, icon(m.id), h('div', { class: 'name' }, T.metrics[m.id]), o.val), o.canvas, o.sayEl);
    }));

    for (const [, el] of this.partLabels ?? []) el.remove();
    this.partLabels = PARTS.map(id => { const el = h('button', { class: 'part', 'data-sel': `part:${id}` }, T.parts[id][0]); $('labels').append(el); return [id, el]; });
    this.near = {}; // where the names of the parts stand now
    for (const [, el] of this.energyLabels ?? []) el.remove();
    this.energyLabels = (MAC ? ['battery', 'charger', 'system', 'rest'] : []).map(id => { const t = h('span', {}), sub = h('span', {}), el = h('button', { class: `part energy gone${id === 'battery' ? ' cell' : ''}`, 'data-sel': this.which?.battery === false ? 'bit:mains' : 'bit:battery' }, t, sub); $('labels').append(el); return [id, el, t, sub]; });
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
    this.detailKey = '';
  }

  swatches(run) {
    return this.which.finishes.map(id => { const b = h('button', { class: 'swatch', 'data-finish': id, title: T.finishes[id], 'aria-label': T.finishes[id], onclick: () => run(id) }); b.style.setProperty('--c', FINISHES[id][1]); return b; });
  }
  syncLid(st) {
    if (document.activeElement !== this.lidInput) this.lidInput.value = st.lidName;
    this.lidInput.disabled = !st.lidShown;
    this.lidSwitch.setAttribute('aria-checked', st.lidShown);
  }

  // A Mac that does not tell its colour is asked for it once.
  askFinish(then) {
    const box = $('help'), [title, sub] = T.askFinish, close = () => { box.hidden = true; box.onclick = null; then(); };
    const list = this.swatches(id => { this.action(`finish:${id}`); close(); });
    box.replaceChildren(h('div', { role: 'dialog', 'aria-label': title, class: 'ask' }, h('h2', {}, title), h('p', {}, sub), h('div', { class: 'ask-list' }, list.map(b => { const t = h('span', {}, T.finishes[b.dataset.finish]); return h('label', {}, b, t); }))));
    box.hidden = false;
    box.onclick = e => { if (e.target === box) close(); };
    list[0].focus({ preventScroll: true });
  }

  syncChassisUI() {
    if (!this.chassisBtns) return;
    const cur = this.stage.laptop.formFactor;
    for (const [m, b] of Object.entries(this.chassisBtns)) b.classList.toggle('on', m === cur);
    const autoKind = this.s?.host?.chassis;
    if (this.chassisTag) {
      this.chassisTag.textContent = autoKind && !this.stage.laptop.manualChassis ? ` (${T.chassisAuto})` : '';
    }
  }

  triggerStress(kind) {
    if (this.onStress) this.onStress(kind);
  }

  setStress(st) {
    this.stressState = st || { active: false, kind: null };
    const needGpu = st?.active && (st.kind === 'gpu' || st.kind === 'combo');
    if (needGpu && !this.stage.gpuStress.active) this.stage.gpuStress.start();
    else if (!needGpu && this.stage.gpuStress.active) this.stage.gpuStress.stop();
    this.syncStressUI();
  }

  syncStressUI() {
    if (!this.stressBtns) return;
    const st = this.stressState;
    for (const [k, b] of Object.entries(this.stressBtns)) {
      b.classList.toggle('on', !!(st?.active && st.kind === k));
    }
    if (!st?.active) {
      this.stressLiveCard.hidden = true;
      return;
    }
    this.stressLiveCard.hidden = false;
    this.stressStatusTitle.textContent = T.stressRunning(T.stressBtns[st.kind] ?? st.kind, st.leftSec ?? 0);
    this.stressScoreEl.parentElement.classList.toggle('two', st.kind === 'disk');
    if (st.kind === 'disk') { // writing and reading are two different speeds
      const mb = v => (v > 0 ? `${Math.round(v)}` : '…');
      this.stressScoreEl.textContent = T.diskScore(mb(st.write), mb(st.read), st.cached);
    }
    const rate = st.kind === 'gpu' ? this.stage.gpuStress.opsPerSec : (st.rate ?? 0);
    const unit = st.kind === 'gpu' ? 'Gops/s' : (st.unit ?? '');
    if (st.kind !== 'disk') this.stressScoreEl.textContent = rate > 0.05 ? `${rate.toFixed(1)} ${unit}` : '…';
    this.stressFillEl.style.transform = `scaleX(${Math.max(0.03, Math.min(1, st.progress ?? 0)).toFixed(3)})`;
  }

  togglePanels() {
    this.bare = !this.bare;
    document.body.classList.toggle('bare', this.bare);
    this.btn.panels.setAttribute('aria-pressed', this.bare);
    this.syncFoldTabs();
    this.insets();
  }

  insets() {
    if (this.bare) this.stage.setInsets(0, 0, 0);
    else {
      this.stage.setInsets(
        this.folded.left ? 0 : $('left').getBoundingClientRect().width,
        this.folded.right ? 0 : $('side').getBoundingClientRect().width,
        this.folded.bottom ? 0 : $('metrics-wrap').getBoundingClientRect().height + 20,
      );
    }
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
    this.mac = st.platform === 'darwin';
    btn.hidden = this.mac; // macOS counts every byte without a special mode
    text.textContent = this.mac ? this.exactText(this.s) : st.exact === 'on' ? T.exactOn : T.exactOff;
    btn.textContent = T.exactBtn[st.exact];
    btn.disabled = st.exact === 'starting';
    this.btn.display.hidden = st.displays < 2;
    this.btn.chill.setAttribute('aria-pressed', st.chill);
    for (const m of this.modes) m.setAttribute('aria-pressed', m.dataset.mode === st.mode);
    for (const b of this.finishes ?? []) b.setAttribute('aria-pressed', b.dataset.finish === st.finish);
    if (this.lidInput) this.syncLid(st);
    if (this.st && this.st.mode !== st.mode) this.hello(...T.modes[st.mode]);
    else if (this.st && this.st.chill !== st.chill) this.hello(...(st.chill ? (st.chillAuto ? T.chillAuto : T.chillOn) : T.chillOff));
    this.st = st;
  }

  exactText(s) { return !s ? '' : s.exact ? T.exactMac : T.exactLost; }

  hello(title, text) {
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

  // ------------------------------------------------------------------ async 500ms telemetry tick (in-place DOM updates, zero flicker)
  // What happened while nobody was looking belongs into the charts and into the news.
  catchUp(list) {
    for (const s of list) for (const m of METRICS) m.series.forEach(([, f], i) => { const a = this.hist[m.id][i]; a.push(f(s)); if (a.length > HISTORY) a.shift(); });
  }

  set(s, repaint) {
    this.s = s;
    if (s.stress) this.setStress(s.stress);
    this.syncChassisUI();

    if ($('h-title').textContent !== s.health.title[LANG]) $('h-title').textContent = s.health.title[LANG];
    if ($('h-text').textContent !== s.health.text[LANG]) $('h-text').textContent = s.health.text[LANG];
    if ($('health').className !== s.health.level) $('health').className = s.health.level;

    this.updateTemps(s);
    if (this.mac) { const p = $('exact').firstElementChild, v = this.exactText(s); if (p.textContent !== v) p.textContent = v; }

    for (const [k, f] of Object.entries(LEGEND)) {
      if (!this.legend[k]) continue;
      const [v, on] = f(s);
      if (this.legend[k].v.textContent !== v) this.legend[k].v.textContent = v;
      this.legend[k].row.classList.toggle('off', !on);
    }
    const kinds = [...new Set(s.apps.map(a => a.kindId))], sig = LANG + kinds.join();
    if (sig !== this.kindSig) {
      this.kindSig = sig;
      $('figures').replaceChildren(...kinds.map(k => h('div', {}, icon(`k_${k}`), T.kinds[k])), h('div', {}, icon('star'), this.starText = document.createTextNode('')));
    }
    const stTxt = T.stars(s.processCount);
    if (this.starText.data !== stTxt) this.starText.data = stTxt;

    for (const m of METRICS) {
      const o = this.m[m.id];
      m.series.forEach(([, f], i) => {
        const val = f(s);
        o.target[i] = val;
        if (!o.inited) o.disp[i] = val;
        if (!repaint) {
          const a = this.hist[m.id][i];
          a.push(val);
          if (a.length > HISTORY) a.shift();
        }
      });
      o.inited = true;
      this.drawMetric(o);
    }
    if (this.link !== s.net.kind || repaint) {
      this.link = s.net.kind;
      this.m.net.val.parentNode.firstChild.replaceWith(icon(s.net.kind === 'cable' ? 'cable' : 'net'));
    }
    this.board.set(s, repaint);
    this.syncLabels(s);
    if (this.sel) this.renderDetail();
  }

  updateTemps(s) {
    const tp = s.temps;
    const vals = s.host?.os === 'mac' ? Object.fromEntries(Object.keys(this.tempRows).map(k => [k, [tp?.[k] ?? null, true]])) : { // a Mac shows its sensors or nothing
      cpu: [tp?.cpu ?? (40 + s.cpu.total * 0.45), !!tp?.cpuReal],
      gpu: [s.gpu?.temp ?? tp?.gpu ?? (38 + (s.gpu?.util ?? 0) * 0.42), !!(s.gpu?.temp || tp?.gpuReal)],
      disk: [tp?.disk ?? (36 + s.disk.active * 0.2), !!tp?.diskReal],
      board: [tp?.board ?? (37 + s.cpu.total * 0.18), !!tp?.boardReal],
    };
    let anyApprox = false;
    for (const [k, [c, real]] of Object.entries(vals)) {
      const r = this.tempRows[k];
      if (!r) continue;
      r.row.hidden = c === null;
      if (c === null) continue;
      if (!real) anyApprox = true;
      const txt = `${real ? '' : '≈ '}${Math.round(c)}°C`;
      if (r.valEl.textContent !== txt) r.valEl.textContent = txt;
      const tone = tempTone(c);
      const cls = `temp-row ${tone}`;
      if (r.row.className !== cls) r.row.className = cls;
      const fill = Math.max(0.08, Math.min(1, (c - 22) / 78));
      r.barEl.style.transform = `scaleX(${fill.toFixed(3)})`;
    }
    if (this.tempNoteEl) this.tempNoteEl.hidden = !anyApprox;

    const zones = (tp?.zones ?? []).slice(0, 4);
    const zSig = zones.map(z => `${z.name}:${Math.round(z.c)}`).join('|');
    if (zSig !== this.lastZoneSig) {
      this.lastZoneSig = zSig;
      this.extraZonesBox.replaceChildren(...zones.map(z =>
        h('span', { class: `tz-chip ${tempTone(z.c)}` }, `${z.name}: ${Math.round(z.c)}°C`),
      ));
    }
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
      x.fillStyle = col; x.beginPath(); x.arc(X(n - 1), Y(a.at(-1)), 3.6, 0, 7); x.fill();
    });
    const at = o.hover === null ? n - 1 : n - 1 - o.hover, i = at >= 0 && at < n ? at : n - 1;
    if (o.hover !== null && i === at) {
      x.fillStyle = '#9db7c7'; x.fillRect(X(i), 0, 1, ht);
      if (o.two) o.two.forEach((t, k) => { t.data = o.fmt(hist[k][i]); });
      else o.val.textContent = o.fmt(hist.reduce((v, a) => v + a[i], 0));
    } else {
      this.paintMetricNumbers(o);
    }
    const sayTxt = o.hover !== null && i === at ? T.ago(Math.round(o.hover * 0.5)) : o.say(this.s);
    if (o.sayEl.textContent !== sayTxt) o.sayEl.textContent = sayTxt;
    if (o.id === 'ram' && pressure(this.s)) o.sayEl.dataset.pressure = this.s.mem.pressure; else delete o.sayEl.dataset.pressure;
  }

  paintMetricNumbers(o) {
    if (o.two) {
      o.two.forEach((t, k) => {
        const s = o.fmt(o.disp[k]);
        if (t.data !== s) t.data = s;
      });
    } else {
      const s = o.fmt(o.disp.reduce((v, a) => v + a, 0));
      if (o.val.textContent !== s) o.val.textContent = s;
    }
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
      if (l.b.textContent !== a.title) l.b.textContent = a.title;
      const [kind, power] = activity(a)[0], quiet = power < 0.05, ic = a.call ? 'live' : quiet ? null : kind;
      if (l.kind !== ic) { l.kind = ic; l.s.replaceChildren(...(ic ? [icon(ic === 'ram' ? 'hex' : ic)] : []), l.t); }
      const nxt = a.call ? T.call : a.back ? T.back : quiet ? T.idle : T.act[kind](kind === 'cpu' || kind === 'gpu' ? T.pct(a[kind]) : kind === 'ram' ? `${a.ramDelta > 0 ? '+' : '−'}${T.rate(Math.abs(a.ramDelta))}` : T.rate(a[kind]));
      if (l.t.data !== nxt) l.t.data = nxt;
      l.idle = nxt === T.idle;
      l.el.classList.toggle('dim', this.sel?.type === 'app' && this.sel.id !== a.id);
    }
    for (const [id, l] of this.labels) if (!seen.has(id)) { l.el.remove(); this.labels.delete(id); }

    const byId = this.nodes = new Map(s.nodes.map(n => [n.id, n])), end = x => x.path?.split('>').at(-1);
    for (const [id, o] of this.stops) if (!byId.has(id)) { o.el.remove(); this.stops.delete(id); }
    for (const n of s.nodes) {
      let o = this.stops.get(n.id);
      if (!o) { o = { b: h('b', {}), v: h('span', {}) }; o.el = h('button', { class: 'stop gone', 'data-sel': `node:${n.id}` }, o.b, o.v); box.append(o.el); this.stops.set(n.id, o); }
      o.n = n;
      if (o.b.textContent !== n.org) o.b.textContent = n.org;
      const sub = [T.roles[n.role][0], this.placeOf(n)].filter(Boolean).join(', ');
      if (o.v.textContent !== sub) o.v.textContent = sub;
      o.el.classList.toggle('end', n.end);
    }

    const want = new Map(s.places.slice(0, 6).map(c => [c.id, c]));
    for (const [cc, p] of this.places) if (!want.has(cc)) { p.remove(); this.places.delete(cc); }
    for (const [cc, c] of want) {
      let p = this.places.get(cc);
      if (!p) { p = h('div', { class: 'place gone' }, h('b', {}), h('span', {}), h('div', { class: 'dots' })); box.append(p); this.places.set(cc, p); }
      const main = byId.get(c.ends[0]);
      const pTitle = main?.further ? T.further(main.city ?? c.name) : c.name;
      if (p.children[0].textContent !== pTitle) p.children[0].textContent = pTitle;
      const orgStr = c.orgs.join(', ');
      if (p.children[1].textContent !== orgStr) p.children[1].textContent = orgStr;
      const who = s.apps.filter(a => a.hosts.some(x => c.ends.includes(end(x)))).map(a => hexOf(a.id));
      if (p.who !== who.join()) { p.who = who.join(); p.children[2].replaceChildren(...who.map(hex => { const d = h('i', {}); d.style.background = hex; return d; })); }
    }

    const keys = new Set(this.stage.captions.map(st => st.key));
    for (const [k, c] of this.caps) if (!keys.has(k)) { c.el.remove(); this.caps.delete(k); }
    for (const st of this.stage.captions) {
      let c = this.caps.get(st.key);
      if (!c) { c = { t: document.createTextNode('') }; c.el = h('div', { class: 'cap gone' }, icon(st.kind === 'ram' ? 'hex' : st.kind), c.t); box.append(c.el); this.caps.set(st.key, c); }
      c.st = st;
      const f = T.cap[st.kind];
      const capTxt = `${s.apps.find(a => a.id === st.app)?.title ?? ''}: ${typeof f === 'function' ? f(st.v) : f}`;
      if (c.t.data !== capTxt) c.t.data = capTxt;
    }

    const tags = this.stage.threads.tags, live = new Set(tags.map(t => t.id));
    for (const [id, t] of this.tags) if (!live.has(id)) { t.el.remove(); this.tags.delete(id); }
    for (const t of tags) {
      let o = this.tags.get(t.id);
      if (!o) { o = { b: h('b', {}), v: h('span', {}) }; o.el = h('button', { class: 'tag gone', 'data-sel': `app:${t.id}` }, o.b, o.v); box.append(o.el); this.tags.set(t.id, o); }
      o.t = t;
      o.el.style.setProperty('--own', hexOf(t.id));
      const tTitle = s.apps.find(a => a.id === t.id)?.title ?? '';
      if (o.b.textContent !== tTitle) o.b.textContent = tTitle;
      const tRate = T.rate(t.down + t.up);
      if (o.v.textContent !== tRate) o.v.textContent = tRate;
    }
    const wifi = s.net.cards.find(c => c.kind === 'wifi' && c.on), lan = s.net.cards.find(c => c.kind === 'cable');
    this.hasLan = !!lan;
    for (const [id, , t, sub] of this.energyLabels) {
      const [text, more = ''] = this.energyText(id, s);
      if (t.textContent !== text) t.textContent = text;
      if (sub.textContent !== more) sub.textContent = more;
    }
    const part = (id, text) => { const el = this.partLabels.find(p => p[0] === id)[1]; if (el.textContent !== text) el.textContent = text; };
    part('provider', T.ispTag(s.provider.name));
    part('router', wifi && s.net.kind !== 'cable' ? `${T.parts.router[0]}: ${T.routerWifi(wifi.signal ?? '–')}` : lan?.on ? `${T.parts.router[0]}: ${T.link.cable}` : T.parts.router[0]);
    part('net', MAC && s.net.kind === 'cable' ? T.parts.net[0] : `${T.parts.net[0]}: ${T.packets(Math.round(s.net.pktIn + s.net.pktOut))}`);
    if (lan) {
      const cblEl = this.partLabels.find(p => p[0] === 'cable')[1];
      const cblTxt = lan.on ? T.cableOn(T.rate(lan.down), T.rate(lan.up)) : T.cableOff;
      if (cblEl.textContent !== cblTxt) cblEl.textContent = cblTxt;
    }
  }

  // The words over the board: what comes from the charger, what the battery takes or gives, and what the computer uses. Nothing measured, nothing said.
  energyText(id, s) {
    const t = T.energy, e = s.energy, b = s.battery;
    if (id === 'battery') return b ? [t.bat(b.pct, batteryIs(b)), typeof e?.cell === 'number' ? cellWatts(e.cell).join(': ') : ''] : [''];
    if (!e) return [''];
    if (id === 'charger') return !b ? [`${t.mains}: ${t.w(e.system)}`] : [typeof e.charger === 'number' ? `${t.charger}: ${t.w(e.charger)}` : ''];
    if (id === 'system') return [b ? `${t.system}: ${t.w(e.system)}` : ''];
    return [`${t.rest}: ≈ ${t.w(e.rest)}`];
  }

  placeOf(n) { const p = n.city ?? n.country; return p && (n.further ? T.further(p) : p); }

  // Runs every animation frame: smooth 60fps metric interpolation + collision-free 3D labels
  frame() {
    if (this.m) {
      for (const o of Object.values(this.m)) {
        if (!o.inited || o.hover !== null) continue;
        let moved = false;
        for (let i = 0; i < o.disp.length; i++) {
          const d = o.target[i] - o.disp[i];
          if (Math.abs(d) > 0.05) { o.disp[i] += d * 0.22; moved = true; }
          else o.disp[i] = o.target[i];
        }
        if (moved) this.paintMetricNumbers(o);
      }
    }
    if (this.stressState?.active && this.stressState.kind === 'gpu') this.syncStressUI();

    const st = this.stage, taken = [], rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const { l: left, r: right } = st.inset, lo = left ? left + 1.8 * rem : 0, hi = innerWidth - (right ? right + 1.8 * rem : 0);
    for (const [id, on] of [['bar', !document.body.classList.contains('idle')], ['hello', $('hello').classList.contains('on')]]) {
      if (on) { const r = $(id).getBoundingClientRect(); taken.push([r.left, r.top, r.right, r.bottom]); }
    }
    const put = (el, p, ax, ay, dy, dx = 0, own) => {
      let ok = !!p && (!MAC || !!el.textContent);
      if (ok) {
        const w = el.offsetWidth, hgt = el.offsetHeight, x = p[0] + dx + ax * w / 100, y = p[1] + dy + ay * hgt / 100;
        ok = x > lo && x + w < hi && (!MAC || (y > 0 && y + hgt < innerHeight - st.inset.b)) && taken.every(([a, b, c, d, id]) => (id && id === own) || x + w < a || x > c || y + hgt < b || y > d);
        if (ok) taken.push([x, y, x + w, y + hgt]);
      }
      el.classList.toggle('gone', !ok);
      if (ok) el.style.transform = `translate(${(p[0] + dx).toFixed(1)}px, ${(p[1] + dy).toFixed(1)}px) translate(${ax}%, ${ay}%)`;
    };
    // The first of some places that is free. A name keeps its place and does not jump; now and then it looks whether a better one is free again.
    const now = performance.now(), any = (o, el, p, list, own) => {
      const from = o.side ?? 0, again = from > 0 && now - o.at > 1500, tries = again ? list.keys() : [from, ...list.keys()];
      if (again || !o.at) o.at = now;
      for (const i of tries) { put(el, p, ...list[i], own); if (!p || !el.classList.contains('gone')) { if (p && i !== from) { o.side = i; o.at = now; } break; } }
    };
    if (MAC) { // no name lies on the figure of another program
      const all = [...this.labels].map(([id, l]) => { const o = st.orbs.map.get(id), p = o && !o.leaving && o.scale > 0.4 ? st.screen(o.group.position) : null; return { id, l, p, r: p ? st.pixels(o.radius, o.group.position) : 0 }; });
      for (const { id, p, r } of all) if (p) taken.push([p[0] - r * 0.85, p[1] - r * 0.85, p[0] + r * 0.85, p[1] + r * 0.85, id]);
      for (const { id, l, p, r } of all) { const d = r * 1.12 + 3, out = p && p[0] < (lo + hi) / 2 ? -1 : 1; any(l, l.el, p, [[-50, 0, d, 0], [-50, -100, -d, 0], [out < 0 ? -85 : -15, 0, d * 0.95, 0], out < 0 ? [-100, -50, 0, -d] : [0, -50, 0, d], out < 0 ? [0, -50, 0, d] : [-100, -50, 0, -d]], id); }
      for (const row of this.energyLabels) { const [id, el] = row, at = id === 'rest' ? null : st.energyPoint(id); any(row, el, at && st.screen(at), SPREAD); }
    }
    for (const [id, l] of MAC ? [] : this.labels) {
      const o = st.orbs.map.get(id);
      const p = o && !o.leaving && o.scale > 0.4 ? st.screen(o.group.position) : null;
      put(l.el, p, -50, 0, p ? st.pixels(o.radius, o.group.position) * 1.12 + 3 : 0);
    }
    for (const [id, el] of this.partLabels) { const isp = id === 'provider', p = id === 'cable' && !this.hasLan ? null : st.screen(st.labelPoint(id), isp); if (MAC && !isp && id !== 'cable') any(this.near[id] ??= {}, el, p, NEAR); else put(el, p, -50, isp ? -100 : -50, isp && p ? -st.pixels(0.95 * st.threads.step / 0.165, st.threads.world.at) - 4 : 0); }
    for (const [id, el] of this.energyLabels) if (id === 'rest') { const at = st.energyPoint(id); put(el, at && st.screen(at), -100, -50, 0, -12); }
    const wire = this.partLabels.find(p => p[0] === 'cable')[1];
    for (let i = 1; i < 10 && this.hasLan && wire.classList.contains('gone'); i++) put(wire, st.screen(st.labelPoint('cable', i % 5)), i < 5 ? -50 : -100, -50, 0);
    for (const o of this.tags.values()) { const p = st.threads.tagPoint(o.t, this.tv ??= st.tmp.clone()); put(o.el, p && !(this.sel?.type === 'app' && this.sel.id !== o.t.id) ? st.screen(p) : null, -50, -50, 0); }
    const ways = st.threads.ways, close = ways.zoom < 0.45, chosen = this.wayOf(), mine = chosen && new Set(chosen.split('>'));
    const stops = [...this.stops.values()].sort((a, b) => (this.sel?.id === b.n.id) - (this.sel?.id === a.n.id) || b.n.end - a.n.end), v = this.nv ??= st.tmp.clone();
    for (const o of stops) {
      const p = close ? ways.world(o.n.id, v) : null;
      o.p = p && st.screen(p, true); o.r = o.p ? st.pixels(ways.size(ways.zoom), p) * 1.1 + 3 : 0;
      if (o.p) { const b = o.r * 0.62; taken.push([o.p[0] - b, o.p[1] - b, o.p[0] + b, o.p[1] + b]); }
    }
    for (const o of stops) {
      const at = !mine || mine.has(o.n.id) ? o.p : null, r = o.r;
      put(o.el, at, ...(at ? SIDES[o.side ?? 0](r) : [0, 0, 0]));
      if (at && o.el.classList.contains('gone')) for (let i = 0; i < SIDES.length && o.el.classList.contains('gone'); i++) { o.side = i; put(o.el, at, ...SIDES[i](r)); }
    }
    for (const [cc, el] of this.places) put(el, close ? null : st.screen(st.globe.anchor(cc, this.pv ??= st.tmp.clone()), true), 0, -50, 0);
    for (const o of st.orbs.map.values()) {
      const p = o.leaving ? null : st.screen(o.group.position), r = p ? st.pixels(o.radius, o.group.position) * 0.8 : 0;
      if (p) taken.push([p[0] - r, p[1] - r, p[0] + r, p[1] + r]);
    }
    for (const c of this.caps.values()) put(c.el, this.sel?.type === 'app' && this.sel.id !== c.st.app ? null : st.screen(c.st.mid), -50, -50, 0);
  }

  // ------------------------------------------------------------------ details (sticky header + flicker-free in-place body updates)
  select(sel) {
    if (sel?.type === 'star') sel = null;
    this.sel = sel;
    this.way = null;
    this.orders = null;
    this.detailKey = '';
    const hi = sel?.type === 'part' ? sel.id : sel?.type === 'bit' ? sel.id.replace(/^line-/, '') : null;
    this.stage.laptop.setHighlight(hi);
    this.onSelect(sel);
    $('detail').hidden = !sel;
    $('feed').hidden = !!sel;
    if (sel && this.folded.right) this.toggleFold('right');
    if (sel && this.s) {
      $('detail-body').scrollTop = 0;
      this.renderDetail();
    }
    if (this.s) this.syncLabels(this.s);
  }

  calm(key, list, id) {
    const m = this.orders ??= new Map(), now = Date.now();
    let o = m.get(key);
    if (!o || now - o.at > 12000) m.set(key, o = { at: now, ids: list.map(id) });
    list.forEach((x, i) => {
      if (o.ids.includes(id(x))) return;
      const next = list.slice(i + 1).find(y => o.ids.includes(id(y)));
      o.ids.splice(next ? o.ids.indexOf(id(next)) : o.ids.length, 0, id(x));
    });
    return list.concat().sort((a, b) => o.ids.indexOf(id(a)) - o.ids.indexOf(id(b)));
  }

  wayOf() {
    if (this.sel?.type !== 'app') return null;
    const hosts = this.s?.apps.find(a => a.id === this.sel.id)?.hosts.filter(x => x.path) ?? [];
    return (hosts.find(x => x.path === this.way) ?? hosts[0])?.path ?? null;
  }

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

  setHeader(leadNode, titleText, subNode) {
    const head = $('detail-head');
    const actions = h('div', { class: 'head-actions' },
      h('button', { class: 'icon-btn', title: T.collapse.right, onclick: () => this.toggleFold('right') }, icon('chevR')),
      h('button', { class: 'icon-btn close-pin', 'aria-label': T.close, title: T.close, onclick: () => this.select(null) }, icon('close')),
    );
    head.replaceChildren(leadNode, h('div', { class: 'head-titles' }, h('h3', {}, titleText), subNode || ''), actions);
  }

  // What is measured in the small parts of a MacBook.
  macFacts(id, s) {
    const k = T.kv, p = s.power ?? {}, w = v => (typeof v === 'number' ? k.w(v) : k.noData), slow = this.which.slow, mean = kind => { const a = s.cpu.cores.filter((_, i) => !!slow[i] === kind); return a.reduce((x, y) => x + y, 0) / Math.max(1, a.length); };
    const fan = i => [['fan', k.speed, typeof s.fans?.[i] !== 'number' ? k.noData : s.fans[i] < 1 ? k.still : k.rpm(Math.round(s.fans[i]))]];
    const socket = on => [['cable', k.state, on === undefined || on === null ? k.noData : on ? k.plugged : k.empty]], heat = s.temps?.chip;
    return {
      m3: () => [...(typeof heat === 'number' ? [['temp', k.chip, `${Math.round(heat)}°C`]] : []), ['cpu', k.cpu, w(p.cpu)], ['gpu', k.gpu, w(p.gpu)], ['k_ai', T.bits.npu[0], w(p.ane)], ['ram', k.ram, w(p.dram)]],
      fast: () => [['cpu', k.load, T.pct(mean(false))]],
      calm: () => [['cpu', k.load, T.pct(mean(true))]],
      npu: () => [['k_ai', k.watts, p.ane === 0 ? `${k.w(0)} · ${k.rests}` : w(p.ane)]],
      pmic: () => (s.battery ? this.energyRows(s) : [['battery', k.whole, w(p.system)]]),
      'line-power': () => [['cpu', k.watts, w(typeof p.cpu === 'number' ? p.cpu + (p.gpu ?? 0) + (p.ane ?? 0) + (p.dram ?? 0) : null)]],
      battery: () => (s.battery ? [['battery', T.bits.battery?.[0], `${s.battery.pct}%, ${batteryIs(s.battery)}`], ...this.energyRows(s), ...(s.battery.ac ? [] : [['chill', T.energy.left, s.energy?.left ? `≈ ${lasts(s.energy.left)}` : T.energy.soon]])] : []),
      fan: () => fan(0), fan2: () => fan(1), mains: () => [['battery', k.whole, w(p.system)]],
      magsafe: () => socket(s.ports?.magsafe), usb1: () => socket(s.ports?.usbc?.[0]), usb2: () => socket(s.ports?.usbc?.[1]),
      'line-mem-cpu': () => [['ram', k.ram, w(p.dram)], ['cpu', k.cpu, w(p.cpu)], ['gpu', k.gpu, w(p.gpu)]], 'line-mem-gpu': () => [['ram', k.ram, w(p.dram)], ['cpu', k.cpu, w(p.cpu)], ['gpu', k.gpu, w(p.gpu)]],
    }[id]?.() ?? [];
  }

  energyRows(s) {
    const t = T.energy, e = s.energy, n = v => typeof v === 'number';
    return !e ? [] : [...(n(e.charger) ? [['cable', t.charger, t.w(e.charger)]] : []), ...(n(e.cell) ? [['battery', ...cellWatts(e.cell)]] : []), ['power', t.system, t.w(e.system)]];
  }

  // Click on the battery: who uses how much, how long it will last, and what closing a program would bring.
  energyList(e, battery, { tip, head, ul, note }, syncList) {
    const t = T.energy, put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
    tip.hidden = !e?.tip; head.hidden = ul.hidden = !e;
    if (!e) { put(note, t.none); return; }
    if (e.tip) put(tip, t.tip(e.tip.title, e.tip.minutes));
    const order = this.calm('energy', e.apps.filter(a => a.watts >= 0.005), a => a.id), top = order.slice(0, 6), self = e.apps.find(a => a.id === 'self');
    if (self && !top.includes(self)) top[top.length < 6 ? top.length : 5] = self; // this app never hides its own share
    const others = e.system - e.rest - top.reduce((v, a) => v + a.watts, 0);
    const rows = [['whole', t.whole, t.w(e.system)], ...top.map(a => [`a:${a.id}`, a.title, about(a.watts)]), ...(others >= 0.005 ? [['others', t.others, about(others)]] : []), ['rest', t.rest, about(e.rest)]];
    syncList(ul, rows, x => x[0], () => h('li', {}, h('span', {}), h('b', {})), (li, [, name, v]) => { put(li.firstChild, name); put(li.lastChild, v); });
    put(note, `${t.how} ${e.on ? (e.full ? t.mean : t.wait) : ''} ${t.self}`);
  }

  // Updates existing DOM nodes in-place whenever the same item stays selected (eliminates 100% of scroll/animation flicker!)
  renderDetail() {
    const s = this.s, body = $('detail-body'), sel = this.sel, k = T.kv;
    if (!sel || !s) return;
    const approx = s.exact ? '' : '≈ ';
    const curWay = this.wayOf() ?? '';
    const key = `${LANG}|${sel.type}|${sel.id ?? ''}|${curWay}|${this.stage.laptop.formFactor}`;

    const syncList = (ul, items, sigFn, makeLi, patchLi) => {
      const existing = new Map();
      for (const li of [...ul.children]) existing.set(li.dataset.k, li);
      const nextNodes = items.map(it => {
        const ik = sigFn(it);
        let li = existing.get(ik);
        if (!li) { li = makeLi(it); li.dataset.k = ik; }
        patchLi(li, it);
        return li;
      });
      if (nextNodes.length !== ul.children.length || nextNodes.some((n, i) => ul.children[i] !== n)) {
        ul.replaceChildren(...nextNodes);
      }
    };

    // 1. Space objects (Orbiting Satellites, Moon, Sun)
    if (sel.type === 'space') {
      const [spTitle, spBody] = T.spaceObjects[sel.id] ?? [sel.id, ''];
      if (this.detailKey !== key) {
        this.detailKey = key;
        this.setHeader(icon('satellite'), spTitle, h('small', {}, 'Orbit · Space'));
        const satBtn = sel.id === 'sat-leo' ? h('button', {
          class: 'sat-cta',
          onclick: () => {
            this.stage.satTest = !this.stage.satTest;
            this.stage.globe.setSatelliteTraffic(this.stage.satTest);
            this.detailKey = '';
            this.renderDetail();
          },
        }, icon('satellite'), ' ', this.stage.globe.satLinkActive ? T.satBeamOn : T.satBeamOff) : null;
        body.replaceChildren(h('p', { class: 'what' }, spBody), satBtn || '');
      }
      return;
    }

    // 2. Motherboard Micro-Parts & PCB Bus Traces (battery, vrm, bios, coin, chipset, audio, pad, fan, fins, lan, magnet, line-*)
    if (sel.type === 'bit') {
      const [bTitle, bDesc] = T.bits[sel.id] ?? [sel.id, ''];
      if (this.detailKey !== key) {
        this.detailKey = key;
        const ic = sel.id === 'battery' ? 'battery' : sel.id === 'bios' ? 'bios' : 'cpu';
        this.setHeader(icon(ic), bTitle, sel.of ? h('small', {}, T.parts[sel.of]?.[0] ?? '') : '');
        const kvVal = h('b', {}, '');
        const kvBox = h('div', { class: 'kv' }, icon('temp'), h('span', {}, ''), kvVal);
        const list = MAC && (sel.id === 'battery' || sel.id === 'mains') ? { tip: h('p', { class: 'what tip' }), head: h('h4', {}, T.energy.who), ul: h('ul', { class: 'list' }), note: h('p', { class: 'note' }) } : null;
        const jumpBtn = sel.of && T.parts[sel.of]
          ? h('button', { class: 'sat-cta subtle', onclick: () => this.select({ type: 'part', id: sel.of }) }, icon(sel.of), ' ', T.parts[sel.of][0])
          : null;
        body.replaceChildren(h('p', { class: 'what' }, bDesc), kvBox, jumpBtn || '', ...Object.values(list ?? {}));
        this.detailRefs = { list, kvBox, kvLabel: kvBox.children[1], kvVal };
      }
      const r = this.detailRefs;
      if (MAC) {
        const rows = this.macFacts(sel.id, s);
        r.kvBox.hidden = !rows.length;
        r.kvBox.replaceChildren(...rows.flatMap(([i, name, v]) => [icon(i), h('span', {}, name), h('b', {}, v)]));
        if (r.list) this.energyList(s.energy, s.battery, r.list, syncList);
      } else if (sel.id === 'battery') {
        r.kvBox.hidden = false;
        r.kvLabel.textContent = T.bits.battery[0];
        r.kvVal.textContent = this.stage.laptop.formFactor === 'desktop'
          ? T.batDesktop
          : (s.battery ? T.batLive(s.battery.pct, s.battery.ac) : 'AC ⚡');
      } else if (sel.id === 'fins' || sel.id === 'fan') {
        r.kvBox.hidden = false;
        r.kvLabel.textContent = k.temp;
        const ct = Math.round(s.temps?.cpu ?? 45), gt = Math.round(s.gpu?.temp ?? s.temps?.gpu ?? 42);
        r.kvVal.textContent = `CPU ${ct}°C · GPU ${gt}°C`;
      } else if (sel.id === 'chipset' || sel.id === 'vrm') {
        r.kvBox.hidden = false;
        r.kvLabel.textContent = sel.id === 'vrm' ? k.load : k.temp;
        r.kvVal.textContent = sel.id === 'vrm' ? `${T.pct(s.cpu.total)} · 7 Phases` : `${Math.round(s.temps?.board ?? 39)}°C`;
      } else {
        r.kvBox.hidden = true;
      }
      return;
    }

    // 3. Running Program (App)
    if (sel.type === 'app') {
      const a = s.apps.find(x => x.id === sel.id);
      if (!a) { this.select(null); return; }
      if (this.detailKey !== key) {
        this.detailKey = key;
        const mark = () => { const i = icon(`k_${a.kindId}`); i.style.color = hexOf(a.id); return i; };
        const lead = this.icons.has(a.path) ? h('img', { src: this.icons.get(a.path), alt: '' }) : mark();
        this.setHeader(lead, a.title, h('small', {}, mark(), T.kinds[a.kindId]));
        const refs = this.detailRefs = {
          cpu: h('b', {}), ram: h('b', {}), gpu: h('b', {}),
          down: document.createTextNode(''), up: document.createTextNode(''),
          read: document.createTextNode(''), write: document.createTextNode(''),
          netApprox: document.createTextNode(''), diskApprox: document.createTextNode(''),
          hostsHead: h('h4', {}, T.talks), hostsList: h('ul', { class: 'list' }),
          wayWrap: h('div', {}),
          newsHead: h('h4', {}, T.news), newsList: h('ul', { class: 'list news' }),
          svcHead: h('h4', {}, T.services), svcNote: h('p', { class: 'note' }), partList: h('ul', { class: 'list' }),
          footNote: h('p', { class: 'note' }),
        };
        const kv = (i, name, vNode) => [icon(i), h('span', {}, name), vNode];
        const pair = (i, name, apx, ic1, t1, ic2, t2) => [icon(i), h('span', {}, name), h('b', { class: 'pair' }, apx, h('span', {}, icon(ic1), t1), h('span', {}, icon(ic2), t2))];
        body.replaceChildren(
          h('p', { class: 'what' }, a.what),
          h('div', { class: 'kv' },
            ...(MAC ? kv('power', T.energy.name, refs.watts = h('b', {})) : []),
            ...kv('cpu', k.cpu, refs.cpu), ...kv('ram', k.ram, refs.ram), ...kv('gpu', k.gpu, refs.gpu),
            ...pair('net', T.metrics.net, refs.netApprox, 'down', refs.down, 'up', refs.up),
            ...pair('disk', T.metrics.disk, refs.diskApprox, 'read', refs.read, 'write', refs.write),
          ),
          refs.hostsHead, refs.hostsList,
          refs.wayWrap,
          refs.newsHead, refs.newsList,
          refs.svcHead, refs.svcNote, refs.partList,
          refs.footNote,
        );
        if (curWay) refs.wayWrap.replaceChildren(...this.timeline(curWay));
      }
      const r = this.detailRefs;
      if (r.watts) { const o = s.energy?.apps.find(x => x.id === a.id); r.watts.textContent = o ? about(o.watts) : k.noData; }
      r.cpu.textContent = T.pct(a.cpu);
      r.ram.textContent = T.bytes(a.ram);
      r.gpu.textContent = T.pct(a.gpu);
      r.netApprox.data = approx.trim();
      r.diskApprox.data = approx.trim();
      r.down.data = T.rate(a.down); r.up.data = T.rate(a.up);
      r.read.data = T.rate(a.read); r.write.data = T.rate(a.write);

      const hosts = this.calm('hosts', a.hosts.slice(0, 6), x => x.path ?? x.org);
      r.hostsHead.hidden = r.hostsList.hidden = !hosts.length;
      syncList(r.hostsList, hosts, x => `${x.path ?? x.org}`,
        x => h('li', {}, h(x.path ? 'button' : 'div', x.path ? { onclick: () => { this.way = x.path; this.detailKey = ''; this.renderDetail(); this.stage.focus({ type: 'way', id: x.path }); } } : {}, h('span', {}, h('em', { style: 'font-style:normal' }), h('small', {})), h('b', {}))),
        (li, x) => {
          const on = !!x.path && x.path === curWay, n = this.nodes.get(x.path?.split('>').at(-1));
          li.className = on ? 'on' : '';
          const inner = li.firstChild;
          if (x.path) inner.setAttribute('aria-pressed', on);
          inner.firstChild.firstChild.textContent = x.org;
          inner.firstChild.lastChild.textContent = [n ? this.placeOf(n) : x.country, x.host].filter(Boolean).join(', ');
          inner.lastChild.textContent = x.down + x.up > 20 ? approx + T.rate(x.down + x.up) : T.silent;
        });

      const news = this.board.past.get(a.id) ?? [];
      r.newsHead.hidden = r.newsList.hidden = !news.length;
      if (news.length) {
        syncList(r.newsList, news, e => `${e.id ?? e.at}`,
          e => { const d = new Date(e.at); return h('li', {}, icon(e.type === 'ram' ? 'hex' : e.type), h('span', {}, e.text[LANG]), h('time', {}, `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)); },
          () => {});
      }
      r.svcHead.hidden = !a.services && !a.parts;
      r.svcNote.hidden = !a.services;
      r.partList.hidden = !a.parts;
      if (a.parts) syncList(r.partList, a.parts, p => p[0], p => h('li', {}, h('span', {}, p[0], h('small', {}, p[1]))), () => {});
      if (a.services) r.svcNote.textContent = a.services.join(', ');
      r.footNote.textContent = `${MAC && a.id === 'self' ? `${T.energy.self} ` : ''}${T.processes(a.count)}${a.path ? `. ${a.path}` : ''}`;
      return;
    }

    // 4. Internet Hop / Server Station
    if (sel.type === 'node') {
      const n = this.nodes.get(sel.id);
      if (!n) { this.select(null); return; }
      const [name, what] = T.roles[n.role];
      if (this.detailKey !== key) {
        this.detailKey = key;
        this.setHeader(icon(n.role), name, h('small', {}, n.org));
        const refs = this.detailRefs = { kvBox: h('div', { class: 'kv' }), nearNote: h('p', { class: 'note' }), passHead: h('h4', {}, T.passing), passList: h('ul', { class: 'list' }) };
        body.replaceChildren(h('p', { class: 'what' }, what), refs.kvBox, refs.nearNote, refs.passHead, refs.passList, h('p', { class: 'note' }, T.found));
      }
      const r = this.detailRefs;
      const place = [n.city, n.country].filter(Boolean).join(', ');
      const placeStr = place ? (n.further ? T.further(n.city ?? n.country) : n.sure ? place : T.about(place)) : T.nowhere;
      const kvSig = `${n.org}|${placeStr}|${n.ms}`;
      if (r.kvSig !== kvSig) {
        r.kvSig = kvSig;
        const kv = (i, nm, v) => [icon(i), h('span', {}, nm), h('b', {}, v)];
        r.kvBox.replaceChildren(...kv('provider', k.who, n.org), ...kv('home', k.place, placeStr), ...(n.ms === null ? [] : kv('net', k.ping, T.ms(n.ms))));
      }
      r.nearNote.hidden = !(n.near && n.registered);
      if (n.near && n.registered) r.nearNote.textContent = T.near(n.registered);

      const who = this.calm('who', s.apps.filter(a => a.hosts.some(x => x.path?.split('>').includes(n.id))), a => a.id);
      const sum = a => a.hosts.reduce((v, x) => v + (x.path?.split('>').includes(n.id) ? x.down + x.up : 0), 0);
      r.passHead.hidden = r.passList.hidden = !who.length;
      syncList(r.passList, who, a => a.id,
        a => { const i = icon(`k_${a.kindId}`); i.style.color = hexOf(a.id); return h('li', {}, h('button', { onclick: () => this.select({ type: 'app', id: a.id }) }, h('span', { class: 'who' }, i, a.title), h('b', {}))); },
        (li, a) => { const v = sum(a); li.firstChild.lastChild.textContent = v > 20 ? approx + T.rate(v) : T.silent; });
      return;
    }

    // 5. Major Hardware Part (cpu, ram, gpu, disk, net, router, provider, cable)
    if (sel.type === 'part') {
      const [name, what] = T.parts[sel.id];
      const model = { cpu: s.host?.cpu, gpu: s.gpu?.name }[sel.id];
      if (this.detailKey !== key) {
        this.detailKey = key;
        this.setHeader(icon(sel.id), name, model ? h('small', {}, model) : '');
        const stressKind = ['cpu', 'gpu', 'ram', 'disk'].includes(sel.id) ? sel.id : null;
        const quickStress = stressKind ? h('button', {
          class: 'sat-cta subtle',
          onclick: () => this.triggerStress(stressKind),
        }, icon('flame'), ' ', T.stressBtns[stressKind]) : null;
        const refs = this.detailRefs = {
          kvBox: h('div', { class: 'kv' }), say: h('p', { class: 'note', hidden: true }),
          quickStress,
          topHead: h('h4', {}, T.top),
          topList: h('ul', { class: 'list' }),
          upNote: h('p', { class: 'note' }),
        };
        body.replaceChildren(h('p', { class: 'what' }, what(s.cpu.cores.length)), refs.kvBox, refs.say, quickStress || '', refs.topHead, refs.topList, refs.upNote);
      }
      const r = this.detailRefs;
      const wifi = s.net.cards.find(c => c.kind === 'wifi'), lan = s.net.cards.find(c => c.kind === 'cable');
      const kv = (i, nm, v) => [icon(i), h('span', {}, nm), h('b', {}, v)];
      const card = c => {
        if (!c) return [];
        const maxBps = (c.speed || 0) / 8;
        const util = maxBps > 0 ? ((c.down + c.up) / maxBps) * 100 : 0;
        const utilTxt = util > 0.05 && util < 1 ? '<1%' : `${Math.min(100, Math.round(util))}%`;
        return [
          ...kv(c.kind === 'cable' ? 'cable' : 'net', k.state, c.on ? T.on : T.off),
          ...(c.on ? [
            ...kv('cpu', k.load, utilTxt),
            ...kv('down', k.down, T.rate(c.down)),
            ...kv('up', k.up, T.rate(c.up)),
            ...kv('down', k.pin, T.perSec(Math.round(c.pktIn))),
            ...kv('up', k.pout, T.perSec(Math.round(c.pktOut))),
            ...(c.signal ? kv('net', k.signal, `${c.signal}%`) : []),
            ...kv(c.kind === 'cable' ? 'cable' : 'net', k.max, T.mbps(Math.round(c.speed / 1e6))),
          ] : []),
        ];
      };
      const watts = id => (MAC && typeof s.power?.[id] === 'number' ? kv('battery', k.watts, k.w(s.power[id])) : []);
      const cpuT = s.temps?.cpu, gpuT = s.gpu?.temp ?? s.temps?.gpu, diskT = s.temps?.disk;
      const press = pressure(s), squeeze = press ? [icon('ram'), h('span', {}, T.pressure.name), h('b', { 'data-pressure': s.mem.pressure }, press[0]), ...kv('hex', T.pressure.squeezed, T.bytes(s.mem.compressed)), ...kv('disk', T.pressure.swap, T.bytes(s.mem.swap))] : [];
      const facts = {
        cpu: () => [
          ...kv('cpu', k.load, T.pct(s.cpu.total)),
          ...(s.cpu.mhz ? kv('cpu', k.speed, T.ghz((s.cpu.mhz / 1000).toFixed(1))) : []),
          ...(cpuT ? kv('temp', k.temp, `${s.temps?.cpuReal ? '' : '≈ '}${Math.round(cpuT)}°C`) : []), ...watts('cpu'),
        ],
        ram: () => [...kv('ram', k.used, T.bytes(s.mem.used)), ...kv('ram', k.free, T.bytes(s.mem.total - s.mem.used)), ...squeeze, ...watts('dram')],
        gpu: () => (s.gpu ? [
          ...kv('gpu', k.load, T.pct(s.gpu.util)),
          ...(gpuT ? kv('temp', k.temp, `${(s.gpu.temp || s.temps?.gpuReal) ? '' : '≈ '}${Math.round(gpuT)}°C`) : []),
          ...(MAC ? kv('ram', k.shared, T.bytes(s.gpu.used)) : kv('gpu', k.vram, `${T.bytes(s.gpu.used)} / ${T.bytes(s.gpu.total)}`)), ...watts('gpu'),
        ] : []),
        disk: () => [
          ...kv('read', k.read, T.rate(s.disk.read)),
          ...kv('write', k.write, T.rate(s.disk.write)),
          ...(diskT ? kv('temp', k.temp, `${s.temps?.diskReal ? '' : '≈ '}${Math.round(diskT)}°C`) : []),
          ...s.disk.drives.flatMap(v => kv('disk', k.drive(v.name), `${T.bytes(v.free)} / ${T.bytes(v.total)}`)),
        ],
        net: () => [...(wifi ? [h('h4', { class: 'wide' }, 'Wi-Fi'), ...card(wifi)] : []), ...(lan ? [h('h4', { class: 'wide' }, 'Ethernet'), ...card(lan)] : [])],
        router: () => [...kv('down', k.down, T.rate(s.net.down)), ...kv('up', k.up, T.rate(s.net.up)), ...(s.provider.routerMs === null ? [] : kv('net', k.ping, T.ms(s.provider.routerMs)))],
        provider: () => [...(s.provider.name ? kv('net', k.who, s.provider.name) : []), ...(s.provider.country ? kv('home', k.where, s.provider.country) : []), ...(s.provider.ms === null ? [] : kv('net', k.ping, T.ms(s.provider.ms))), ...kv('down', k.down, T.rate(s.net.down)), ...kv('up', k.up, T.rate(s.net.up))],
        cable: () => card(lan),
      }[sel.id]();

      // Patch kv values in place if child count matches; rebuild kvBox only when row count changes
      if (r.kvBox.children.length === facts.length) {
        for (let i = 0; i < facts.length; i++) {
          if (r.kvBox.children[i].textContent !== facts[i].textContent) r.kvBox.children[i].textContent = facts[i].textContent;
          if (facts[i].dataset?.pressure) r.kvBox.children[i].dataset.pressure = facts[i].dataset.pressure;
        }
      } else {
        r.kvBox.replaceChildren(...facts);
      }

      r.say.hidden = !(sel.id === 'ram' && press);
      if (!r.say.hidden) { const say = `${press[1]} ${T.pressure.about}`; if (r.say.textContent !== say) r.say.textContent = say; }

      const top = this.calm('top', s.top[['router', 'cable', 'provider'].includes(sel.id) ? 'net' : sel.id] ?? [], x => x.id);
      const fmt = { cpu: T.pct, gpu: T.pct, ram: T.bytes }[sel.id] ?? (v => (s.exact || sel.id === 'ram' ? '' : '≈ ') + T.rate(v));
      r.topHead.hidden = r.topList.hidden = !top.length;
      syncList(r.topList, top, x => x.id,
        x => h('li', {}, h('span', {}, x.title), h('b', {})),
        (li, x) => { li.lastChild.textContent = fmt(x.v); });

      r.upNote.hidden = sel.id !== 'cpu';
      if (sel.id === 'cpu') {
        r.upNote.textContent = T.uptime(T.duration(Math.floor(s.uptime / 86400), Math.floor(s.uptime / 3600) % 24, Math.floor(s.uptime / 60) % 60));
      }
      return;
    }

    // 6. Globe / All Internet Connections
    if (this.detailKey !== key) {
      this.detailKey = key;
      const countSmall = h('small', {}, T.conns(s.conns.length));
      this.setHeader(icon('net'), T.internet, countSmall);
      const refs = this.detailRefs = { countSmall, rolesList: h('ul', { class: 'roles' }), connList: h('ul', { class: 'list' }) };
      body.replaceChildren(h('p', { class: 'what' }, T.globe), h('h4', {}, T.stations), refs.rolesList, h('h4', {}, T.talks), refs.connList);
    }
    const r = this.detailRefs;
    r.countSmall.textContent = T.conns(s.conns.length);
    const roles = [...new Set(s.nodes.map(n => n.role))];
    const roleSig = roles.join(',');
    if (r.roleSig !== roleSig) {
      r.roleSig = roleSig;
      r.rolesList.replaceChildren(...roles.map(rl => h('li', {}, icon(rl), h('span', {}, h('b', {}, T.roles[rl][0]), T.roles[rl][1]))));
    }
    const conns = this.calm('conns', s.conns.slice(0, 40), c => `${c.app}|${c.ip}|${c.port}`);
    syncList(r.connList, conns, c => `${c.app}|${c.ip}|${c.port}`,
      c => h('li', {}, h('span', {}, `${c.app} → ${c.org}`, h('small', {}), h('small', {})), h('b', {})),
      (li, c) => {
        const sp = li.firstChild;
        sp.children[0].textContent = [c.country, c.host, `${c.proto} ${c.ip}:${c.port}`].filter(Boolean).join(', ');
        sp.children[1].textContent = c.pktIn !== null && c.pktIn + c.pktOut > 0 ? T.pkts(c.pktIn, c.pktOut) : '';
        li.lastChild.textContent = c.down + c.up > 20 ? approx + T.rate(c.down + c.up) : '';
      });
  }

  // Under the pointer: what the program is, and what "waiting" means when it waits.
  appTip(x, y, a) { this.tip(x, y, a.what, this.labels.get(a.id)?.idle ? T.idleWhy : T.more); }

  tip(x, y, title, sub) {
    const t = $('tip');
    if (!title) { t.hidden = true; return; }
    t.replaceChildren(title, sub ? h('small', {}, sub) : '');
    t.hidden = false;
    const r = t.getBoundingClientRect();
    t.style.transform = `translate(${Math.min(x + 16, innerWidth - r.width - 8)}px, ${Math.min(y + 18, innerHeight - r.height - 8)}px)`;
  }
}
