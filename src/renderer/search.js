import { h, icon } from './format.js';
import { LANG, T } from './i18n.js';
import { ACADEMY_INDEX, locateLesson, locateProject, WORLD_LIST, worldChain } from '../data/worlds.js';
import { SCENARIOS } from '../data/scenarios.js';

// Global Ctrl+K Quick Search Palette spanning 3D Worlds, 3D Nodes, Scenarios, 69 Lessons, 1,111 Sections & 7 Projects.
export class SearchPalette {
  constructor(el, { onSelectWorld, onSelectNode, onSelectScenario, onOpenLesson, onOpenProject }) {
    this.el = el;
    this.cb = { onSelectWorld, onSelectNode, onSelectScenario, onOpenLesson, onOpenProject };
    this.index = this.buildIndex();
    this.active = 0;
    this.results = [];
    this.build();
  }

  buildIndex() {
    const items = [];
    for (const w of WORLD_LIST) {
      const chain = worldChain(w.id);
      const pathKa = chain.map(x => x.title.ka.split(/[—:]/)[0].trim()).join(' › ');
      const pathEn = chain.map(x => x.title.en.split(/[—:]/)[0].trim()).join(' › ');
      items.push({
        kind: 'world', id: w.id, titleKa: w.title.ka, titleEn: w.title.en,
        subKa: `${pathKa} · ${w.subtitle.ka}`, subEn: `${pathEn} · ${w.subtitle.en}`,
        hay: `${w.id} ${w.title.ka} ${w.title.en} ${w.subtitle.ka} ${w.subtitle.en}`.toLowerCase(),
        worldId: w.id,
      });
      for (const n of w.nodes) {
        items.push({
          kind: 'node', id: `${w.id}:${n.id}`, titleKa: n.title.ka, titleEn: n.title.en,
          subKa: `${pathKa} · ${n.role.ka}`, subEn: `${pathEn} · ${n.role.en}`,
          hay: `${n.id} ${n.title.ka} ${n.title.en} ${n.role.ka} ${n.role.en} ${n.mentalModel.ka} ${n.mentalModel.en}`.toLowerCase(),
          worldId: w.id, nodeId: n.id, color: n.color,
        });
      }
      for (const sc of SCENARIOS[w.id] ?? []) {
        items.push({
          kind: 'scenario', id: `${w.id}:${sc.id}`, titleKa: sc.title.ka, titleEn: sc.title.en,
          subKa: `${pathKa} · ${sc.summary.ka}`, subEn: `${pathEn} · ${sc.summary.en}`,
          hay: `${sc.id} ${sc.title.ka} ${sc.title.en} ${sc.summary.ka} ${sc.summary.en}`.toLowerCase(),
          worldId: w.id, scenarioId: sc.id,
        });
      }
    }
    for (const l of ACADEMY_INDEX.lessons) {
      const loc = locateLesson(l.h);
      items.push({
        kind: 'lesson', id: l.h, titleKa: l.t, titleEn: l.t,
        subKa: `${ACADEMY_INDEX.parts[l.p]?.full ?? l.p} · ${l.d}`,
        subEn: `${ACADEMY_INDEX.parts[l.p]?.full ?? l.p} · ${l.d}`,
        hay: `${l.h} ${l.t} ${l.ht} ${l.d} ${l.k}`.toLowerCase(),
        file: l.h, worldId: loc.worldId, nodeId: loc.nodeId,
      });
    }
    for (const p of ACADEMY_INDEX.projects) {
      const loc = locateProject(p.h);
      items.push({
        kind: 'project', id: p.h, titleKa: p.t, titleEn: p.t,
        subKa: p.d, subEn: p.d,
        hay: `${p.h} ${p.t} ${p.d} ${p.k}`.toLowerCase(),
        file: p.h, worldId: loc.worldId, nodeId: loc.nodeId,
      });
    }
    for (const s of ACADEMY_INDEX.sections) {
      const l = ACADEMY_INDEX.lessons[s.li];
      if (!l) continue;
      const loc = locateLesson(l.h);
      items.push({
        kind: 'section', id: `${l.h}#${s.id}`, titleKa: s.t, titleEn: s.t,
        subKa: `${l.t}${s.s ? ` — ${s.s}` : ''}`, subEn: `${l.t}${s.s ? ` — ${s.s}` : ''}`,
        hay: `${s.t} ${s.s ?? ''} ${s.k ?? ''} ${l.t}`.toLowerCase(),
        file: l.h, hash: s.id, worldId: loc.worldId, nodeId: loc.nodeId,
      });
    }
    return items;
  }

  build() {
    this.input = h('input', {
      type: 'search', class: 'search-input', autocomplete: 'off', spellcheck: 'false',
      oninput: () => this.query(this.input.value),
      onkeydown: e => this.onKey(e),
    });
    this.list = h('ul', { class: 'search-list', role: 'listbox' });
    this.box = h('div', { class: 'search-box', role: 'dialog' },
      h('div', { class: 'search-top' }, icon('focus'), this.input, h('kbd', {}, 'Esc')),
      this.list,
    );
    this.el.replaceChildren(this.box);
    this.el.addEventListener('click', e => { if (e.target === this.el) this.close(); });
  }

  isOpen() { return !this.el.hidden; }

  open() {
    this.input.placeholder = T.searchPlaceholder;
    this.input.value = '';
    this.el.hidden = false;
    this.query('');
    this.input.focus();
  }

  close() {
    this.el.hidden = true;
  }

  query(raw) {
    const q = raw.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/) : [];
    const weight = { world: 50, node: 40, scenario: 35, lesson: 30, project: 28, section: 15 };
    let scored;
    if (!tokens.length) {
      scored = this.index.filter(x => x.kind === 'world' || x.kind === 'scenario').slice(0, 14).map(x => [x, 1]);
    } else {
      scored = [];
      for (const item of this.index) {
        if (!tokens.every(tk => item.hay.includes(tk))) continue;
        const title = `${item.titleKa} ${item.titleEn}`.toLowerCase();
        let score = weight[item.kind] ?? 10;
        for (const tk of tokens) {
          if (title.includes(tk)) score += 30;
          if (title.startsWith(tk)) score += 20;
        }
        scored.push([item, score]);
      }
      scored.sort((a, b) => b[1] - a[1]);
    }
    this.results = scored.slice(0, 18).map(x => x[0]);
    this.active = 0;
    this.render();
  }

  render() {
    if (!this.results.length) {
      this.list.replaceChildren(h('li', { class: 'search-empty' }, T.searchEmpty));
      return;
    }
    this.list.replaceChildren(...this.results.map((item, i) => {
      const title = LANG === 'ka' ? item.titleKa : item.titleEn;
      const sub = LANG === 'ka' ? item.subKa : item.subEn;
      const badge = T.searchGroups[item.kind];
      const openBtn = item.kind === 'lesson' || item.kind === 'section' || item.kind === 'project'
        ? h('button', {
            class: 'search-sub-btn',
            onclick: e => { e.stopPropagation(); this.activate(item, true); },
          }, T.searchRead)
        : null;
      return h('li', {
        class: `search-item${i === this.active ? ' on' : ''}`,
        onpointerenter: () => { this.active = i; this.syncActive(); },
        onclick: () => this.activate(item, false),
      },
      h('span', { class: `search-tag k-${item.kind}` }, badge),
      h('div', { class: 'search-txt' }, h('b', {}, title), h('small', {}, sub)),
      openBtn);
    }));
  }

  syncActive() {
    [...this.list.children].forEach((li, i) => li.classList.toggle('on', i === this.active));
  }

  onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); this.close(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); this.active = Math.min(this.results.length - 1, this.active + 1); this.syncActive(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); this.active = Math.max(0, this.active - 1); this.syncActive(); }
    else if (e.key === 'Enter' && this.results[this.active]) { e.preventDefault(); this.activate(this.results[this.active], e.shiftKey); }
  }

  activate(item, openDocDirect) {
    this.close();
    if (item.kind === 'world') this.cb.onSelectWorld(item.worldId);
    else if (item.kind === 'node') this.cb.onSelectNode(item.worldId, item.nodeId);
    else if (item.kind === 'scenario') this.cb.onSelectScenario(item.worldId, item.scenarioId);
    else if (item.kind === 'project') {
      this.cb.onSelectNode(item.worldId, item.nodeId);
      if (openDocDirect) this.cb.onOpenProject(item.file);
    } else if (item.kind === 'lesson' || item.kind === 'section') {
      this.cb.onSelectNode(item.worldId, item.nodeId);
      if (openDocDirect) this.cb.onOpenLesson(item.file, item.hash ?? '');
    }
  }
}
