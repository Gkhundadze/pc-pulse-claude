import { h, icon } from './format.js';
import { LANG, T } from './i18n.js';
import { hexOf } from './palette.js';
import { activity } from './scene/stage.js';

// The seats in the order in which src/main/model.js fills them, so the liveliest programs are at the top.
const ORDER = [2, 6, 1, 7, 3, 5, 8, 0, 4];
const NEWS = 9000, CALM = 4; // how long news stays in a row, ms; seconds before the row changes its subject

// "Who is doing what". Nothing here ever moves: a program keeps its row, and only the words in that row change.
export class Board {
  constructor(list, notes, { select, hover }) {
    this.notesBox = notes;
    this.rows = ORDER.map(slot => {
      const o = { slot, id: null, mark: h('span', { class: 'mark' }), name: h('b', {}), val: h('span', { class: 'v' }), sayIcon: h('span', { class: 'si' }), say: h('p', {}), bar: h('i', {}) };
      o.btn = h('button', { onclick: () => o.id && select({ type: 'app', id: o.id }), onpointerenter: () => hover(o.id), onpointerleave: () => hover(null), onfocus: () => hover(o.id), onblur: () => hover(null) },
        o.mark, o.name, o.val, h('div', { class: 'say' }, o.sayIcon, o.say), h('div', { class: 'load' }, o.bar));
      o.el = h('li', { class: 'empty' }, o.btn);
      return o;
    });
    list.replaceChildren(...this.rows.map(o => o.el));
    this.past = new Map();  // program -> its latest news, newest first
    this.flash = [];        // news that belongs to no row
    this.notes = new Map();
  }

  set(s, repaint) {
    const now = Date.now(), bySlot = new Map(s.apps.map(a => [a.slot, a])), shown = new Set(s.apps.map(a => a.id));
    for (const e of s.story) {
      if (e.app) { const p = this.past.get(e.app) ?? []; p.unshift(e); p.length = Math.min(p.length, 6); this.past.set(e.app, p); }
      const row = this.rows.find(o => e.app && bySlot.get(o.slot)?.id === e.app);
      if (row) { row.news = e; row.until = now + NEWS; row.fresh = true; } else if (!e.app || e.type === 'close') this.flash.push({ ...e, key: `e${e.id}`, until: now + NEWS * 1.5 });
    }
    if (this.past.size > 80) for (const id of this.past.keys()) if (!shown.has(id)) { this.past.delete(id); break; }
    for (const o of this.rows) this.row(o, bySlot.get(o.slot), now, repaint);

    this.flash = this.flash.filter(e => e.until > now).slice(-1);
    this.hang([...this.flash, ...s.notes].slice(0, this.flash.length ? 3 : 4)); // news may take two lines; the place for all this has a fixed height
  }

  row(o, a, now, repaint) {
    o.el.classList.toggle('empty', !a);
    if (!a) { o.id = null; return; }
    const hex = hexOf(a.id);
    if (o.id !== a.id || o.hex !== hex) {
      const changedApp = o.id !== null && o.id !== a.id;
      if (o.id !== a.id) { o.kind = null; if (o.news?.app !== a.id) o.news = null; if (changedApp && !repaint) this.fade(o.btn, 360); }
      o.id = a.id; o.hex = hex;
      o.el.style.setProperty('--own', hex);
      o.mark.replaceChildren(icon(`k_${a.kindId}`));
    }
    if (o.name.textContent !== a.title) o.name.textContent = a.title;

    // the subject changes only when another activity has really taken over
    const list = activity(a), [top, power] = list[0], was = list.find(x => x[0] === o.kind)?.[1] ?? 0, next = power < 0.05 ? 'idle' : top;
    if (next === o.kind) o.wait = 0;
    else if (o.kind === null || ++o.wait >= CALM || (was < 0.05 && o.kind !== 'idle' && o.wait >= 2)) { o.kind = next; o.wait = 0; o.host = null; }
    const k = o.kind, quiet = k === 'idle';
    o.host ??= k === 'down' || k === 'up' ? a.hosts.find(x => !x.local && x[k] > 0) ?? null : null;
    if (o.host) o.host = a.hosts.find(x => x.org === o.host.org && x.cc === o.host.cc) ?? null;
    const v = quiet || (list.find(x => x[0] === k)?.[1] ?? 0) < 0.02 ? '' : k === 'cpu' || k === 'gpu' ? T.pct(a[k]) : k === 'ram' ? T.bytes(a.ram) : T.rate(a[k]);
    o.bar.style.transform = `scaleX(${Math.max(0.012, quiet ? 0 : power).toFixed(3)})`;

    const news = o.news && o.until > now ? o.news : null;
    const num = a.call ? '' : news && news.type !== k ? '' : v; // the number belongs to the sentence under it
    if (o.val.textContent !== num) o.val.textContent = num;
    const text = a.call ? T.call : news ? news.text[LANG] : a.back ? T.back : quiet ? T.idleSay : o.host ? `${T.from[k]}: ${[o.host.org, o.host.country].filter(Boolean).join(', ')}` : T.doing[k];
    const glyph = a.call ? 'live' : news ? (news.type === 'ram' ? 'hex' : news.type) : quiet ? 'pause' : k === 'ram' ? 'hex' : k;
    if (o.glyph !== glyph) { o.glyph = glyph; o.sayIcon.replaceChildren(icon(glyph)); }
    if (o.say.textContent !== text) { o.say.textContent = text; o.btn.title = text === T.idleSay ? T.idleWhy : text; }
    o.el.classList.toggle('news', !!news);
    if (o.fresh) { o.fresh = false; o.el.classList.remove('ping'); void o.el.offsetWidth; o.el.classList.add('ping'); }
  }

  // Warnings hang in one place until they are over.
  hang(list) {
    const want = new Set(list.map(n => n.key));
    for (const [k, n] of this.notes) if (!want.has(k)) { n.el.remove(); this.notes.delete(k); }
    for (const n of list) {
      let o = this.notes.get(n.key);
      if (!o) { o = { b: h('b', {}), p: h('span', {}) }; o.el = h('div', { class: n.until ? 'note-row soft' : 'note-row' }, icon(n.until ? (n.type === 'ram' ? 'hex' : n.type) : 'warn'), h('div', {}, o.b, ' ', o.p)); this.notesBox.append(o.el); this.notes.set(n.key, o); this.fade(o.el, 600); }
      if (o.b.textContent !== n.title[LANG]) o.b.textContent = n.title[LANG];
      if (o.p.textContent !== n.text[LANG]) o.p.textContent = n.text[LANG];
    }
  }

  fade(el, ms) { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) el.animate([{ opacity: 0.65 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' }); }
}
