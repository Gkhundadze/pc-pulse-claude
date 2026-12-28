import { h, icon, nodeIconName } from './format.js';
import { LANG, T, setLang } from './i18n.js';
import { HEX } from './palette.js';
import { getProGuide, getProNodeGuide } from '../data/proGuide.js';
import {
  findNode,
  LESSONS_BY_FILE,
  PROJECTS_BY_FILE,
  SECTIONS_BY_LESSON,
  worldChain,
} from '../data/worlds.js';

const $ = id => document.getElementById(id);
const LINE = { ...HEX, gpu: '#9484f0', disk: HEX.read };
const SPEEDS = [0.25, 0.5, 1, 2];

export class Hud {
  constructor(stage, sim, cb) {
    Object.assign(this, {
      stage, sim, cb,
      selId: null,
      specialSel: null, // { kind: 'space' | 'bit', id }
      labels: new Map(),
      bare: false,
      folded: { left: false, right: false, bottom: false },
      expandedLessons: new Set(),
      metricEls: {},
      st: null,
      lastStepKey: '',
    });
    this.ensureFoldTabs();
    this.buildStatic();
  }

  // Docked edge buttons that appear whenever an individual panel (Left, Right, or Bottom) is collapsed
  ensureFoldTabs() {
    if (this.foldBar) return;
    this.foldBar = h('div', { id: 'fold-tabs' });
    this.tabLeft = h('button', { class: 'fold-restore r-left', hidden: true, title: T.collapseLeft, onclick: () => this.toggleFold('left') }, icon('chevR'));
    this.tabRight = h('button', { class: 'fold-restore r-right', hidden: true, title: T.collapseRight, onclick: () => this.toggleFold('right') }, icon('chevL'));
    this.tabBottom = h('button', { class: 'fold-restore r-bottom', hidden: true, title: T.collapseBottom, onclick: () => this.toggleFold('bottom') }, icon('chevU'), ' ', h('span', {}, T.whatIfLabel));
    this.foldBar.append(this.tabLeft, this.tabRight, this.tabBottom);
    document.body.append(this.foldBar);
  }

  toggleFold(which) {
    this.folded[which] = !this.folded[which];
    document.body.classList.toggle(`fold-${which}`, this.folded[which]);
    if (this.tabLeft) this.tabLeft.hidden = !this.folded.left || this.bare;
    if (this.tabRight) this.tabRight.hidden = !this.folded.right || this.bare;
    if (this.tabBottom) this.tabBottom.hidden = !this.folded.bottom || this.bare;
    this.insets();
  }

  buildStatic() {
    this.btn = {};
    this.modes = Object.keys(T.modes).map((m, i) => h('button', {
      class: 'mode', 'data-mode': m, title: `${T.modes[m][1]} (${i + 1})`,
      onclick: () => this.cb.action(`mode:${m}`),
    }, icon(m), T.modes[m][0]));
    $('bar').replaceChildren(h('div', { class: 'modes', role: 'group' }, this.modes));
    const addBtn = (name, glyph, run) => {
      const e = this.btn[name] = h('button', { 'aria-label': T.bar[name], title: T.bar[name], onclick: run }, glyph instanceof Node ? glyph : icon(glyph));
      $('bar').append(e);
    };
    addBtn('search', h('span', { class: 'txt kbd-pill' }, 'Ctrl+K'), () => this.cb.openSearch());
    addBtn('help', 'help', () => this.help());
    addBtn('home', 'home', () => { this.select(null); this.stage.home(); });
    addBtn('chill', 'chill', () => this.cb.action('chill'));
    addBtn('orbit', 'orbit', () => {
      const c = this.stage.controls;
      c.autoRotate = !c.autoRotate;
      this.stage.flight = null;
      this.stage.free = true;
      this.btn.orbit.setAttribute('aria-pressed', c.autoRotate);
    });
    addBtn('panels', 'panels', () => this.togglePanels());
    addBtn('lang', h('span', { class: 'txt' }, LANG === 'ka' ? 'EN' : 'ქარ'), () => this.cb.action('lang'));
    addBtn('display', 'screen', () => this.cb.action('display'));
    addBtn('fullscreen', 'full', () => this.cb.action('fullscreen'));
    addBtn('minimize', 'min', () => this.cb.action('minimize'));
    addBtn('quit', 'close', () => this.cb.action('quit'));
    if (this.stage.controls.autoRotate) this.btn.orbit.setAttribute('aria-pressed', true);
    if (!$('help').hidden) this.help();

    this.renderCrumb();
    this.renderLeft();
    this.renderConsoleChrome();
    this.renderSide();
    this.syncLabels();
  }

  setState(st) {
    const langChanged = st.lang !== LANG;
    if (langChanged) { setLang(st.lang); this.buildStatic(); }
    this.btn.display.hidden = st.displays < 2;
    this.btn.chill.setAttribute('aria-pressed', st.chill);
    for (const m of this.modes) m.setAttribute('aria-pressed', m.dataset.mode === st.mode);
    if (this.st && this.st.mode !== st.mode) this.hello(...T.modes[st.mode]);
    else if (this.st && this.st.chill !== st.chill) this.hello(...(st.chill ? T.chillOn : T.chillOff));
    this.st = st;
  }

  togglePanels() {
    this.bare = !this.bare;
    document.body.classList.toggle('bare', this.bare);
    this.btn.panels.setAttribute('aria-pressed', this.bare);
    if (this.tabLeft) this.tabLeft.hidden = !this.folded.left || this.bare;
    if (this.tabRight) this.tabRight.hidden = !this.folded.right || this.bare;
    if (this.tabBottom) this.tabBottom.hidden = !this.folded.bottom || this.bare;
    this.insets();
  }

  insets() {
    if (this.bare) this.stage.setInsets(0, 0, 0);
    else {
      this.stage.setInsets(
        this.folded.left ? 0 : $('left').getBoundingClientRect().width,
        this.folded.right ? 0 : $('side').getBoundingClientRect().width,
        this.folded.bottom ? 0 : $('console').getBoundingClientRect().height + 16,
      );
    }
  }

  hello(title, text) {
    const e = $('hello');
    e.replaceChildren(h('b', {}, title), h('span', {}, text));
    e.classList.add('on');
    clearTimeout(this.ht);
    this.ht = setTimeout(() => e.classList.remove('on'), 4200);
  }

  notice(text) {
    $('notice').textContent = text;
    $('notice').hidden = false;
    clearTimeout(this.nt);
    this.nt = setTimeout(() => { $('notice').hidden = true; }, 6000);
  }

  help() {
    const box = $('help'), [title, sub, rows, ok] = T.help;
    const close = () => { box.hidden = true; this.cb.action('helpSeen'); };
    box.replaceChildren(h('div', { role: 'dialog', 'aria-label': title },
      h('h2', {}, title), h('p', {}, sub),
      h('dl', {}, rows.flatMap(([i, t, d]) => [h('dt', {}, icon(i)), h('dd', {}, h('b', {}, t), d)])),
      h('button', { class: 'go', onclick: close }, ok),
    ));
    box.hidden = false;
    box.onclick = e => { if (e.target === box) close(); };
    box.querySelector('.go').focus({ preventScroll: true });
  }

  // ------------------------------------------------------------------ world & selection
  onWorldChanged(initialSelId = null) {
    this.selId = initialSelId;
    this.specialSel = null;
    this.lastStepKey = '';
    this.renderCrumb();
    this.renderLeft();
    this.renderConsoleChrome();
    this.renderSide();
    this.syncLabels();
    this.insets();
  }

  select(nodeId, { focus = true } = {}) {
    this.selId = nodeId;
    this.specialSel = null;
    this.stage.laptop.setHighlight(nodeId);
    this.renderLeftSelection();
    this.renderSide();
    for (const [id, l] of this.labels) l.el.classList.toggle('dim', !!nodeId && nodeId !== id);
    if (nodeId && focus) this.stage.focusNode(nodeId);
  }

  selectSpecial(kind, id) {
    this.selId = null;
    this.specialSel = { kind, id };
    this.stage.laptop.setHighlight(kind === 'bit' ? id.replace(/^line-/, '') : null);
    this.renderLeftSelection();
    this.renderSide();
    for (const [, l] of this.labels) l.el.classList.remove('dim');
  }

  handleWhatIfClick(flagId) {
    const focusNodeId = this.sim.toggleWhatIf(flagId);
    this.renderLeft();
    this.renderConsoleChrome();
    this.renderSide();
    if (focusNodeId) this.stage.focusNode(focusNodeId);
  }

  // ------------------------------------------------------------------ top-left multi-level breadcrumb + Core/Pro toggle
  renderCrumb() {
    const w = this.sim.world();
    const chain = worldChain(w.id);
    const shortOf = x => (x.id === 'macro' ? T.universe : x.title[LANG].split(/[—:]/)[0].replace(/\(.*?\)/g, '').trim());
    const trail = [];
    if (chain.length > 1) {
      trail.push(h('button', { class: 'crumb-up', title: T.backUp, onclick: () => this.cb.exitWorld() }, '←'));
      chain.slice(0, -1).forEach(anc => {
        trail.push(
          h('button', { class: 'crumb-back', title: anc.title[LANG], onclick: () => this.cb.enterWorld(anc.id) }, shortOf(anc)),
          h('span', { class: 'crumb-sep' }, '›'),
        );
      });
      trail.push(
        h('span', { class: 'crumb-cur' }, shortOf(w)),
        h('span', { class: 'crumb-lvl' }, T.levelTag(chain.length - 1)),
      );
    } else {
      trail.push(h('span', { class: 'crumb-cur root' }, w.title[LANG]));
    }
    const depth = this.sim.depth;
    const depthSwitch = h('div', { class: 'depth-switch', role: 'group' },
      h('button', {
        class: `depth-btn${depth === 'core' ? ' on' : ''}`, title: T.depthTip.core,
        onclick: () => this.cb.setDepth('core'),
      }, T.depthCore),
      h('button', {
        class: `depth-btn pro${depth === 'pro' ? ' on' : ''}`, title: T.depthTip.pro,
        onclick: () => this.cb.setDepth('pro'),
      }, T.depthPro),
    );
    $('crumb').replaceChildren(h('div', { class: 'crumb-trail' }, ...trail), depthSwitch);
  }

  // ------------------------------------------------------------------ left panel: pinned header + scrollable explorer & steps
  renderLeft() {
    const w = this.sim.world(), sc = this.sim.scenario();
    const foldBtn = h('button', { class: 'icon-btn', title: T.collapseLeft, onclick: () => this.toggleFold('left') }, icon('chevL'));

    const list = h('ol', { class: 'node-list' }, ...w.nodes.map(n => {
      const enterBtn = n.enterWorld
        ? h('button', {
            class: 'node-enter-mini', title: T.enterNode,
            onclick: e => { e.stopPropagation(); this.cb.enterWorld(n.enterWorld, n.id); },
          }, '→')
        : null;
      const icBadge = h('span', { class: 'node-ic', style: `--own:${n.color}` }, icon(nodeIconName(n)));
      const rowBtn = h('button', {
        class: `node-row${this.selId === n.id ? ' on' : ''}`,
        'data-node': n.id,
        onclick: () => this.select(n.id),
        ondblclick: () => { if (n.enterWorld) this.cb.enterWorld(n.enterWorld, n.id); },
        onpointerenter: () => { this.stage.worldMgr.hovered = n.id; },
        onpointerleave: () => { this.stage.worldMgr.hovered = null; },
      },
      icBadge,
      h('span', { class: 'node-meta' }, h('b', {}, n.title[LANG]), h('small', {}, n.role[LANG])),
      );
      return h('li', {}, rowBtn, enterBtn);
    }));

    const steps = sc ? h('ol', { class: 'step-list' }, ...sc.steps.map((st, i) =>
      h('li', { class: i === this.sim.stepIndex ? 'on' : '' },
        h('button', { onclick: () => { this.sim.goToStep(i); if (st.focus) this.stage.focusNode(st.focus); this.renderSide(); } },
          h('span', { class: 'step-num' }, String(i + 1)),
          h('b', {}, st.title[LANG]),
        ),
      ),
    )) : null;

    $('left').replaceChildren(
      h('header', { class: 'panel-head' },
        h('div', { class: 'world-head' },
          h('h1', {}, w.title[LANG]),
          h('p', {}, w.subtitle[LANG]),
        ),
        foldBtn,
      ),
      h('div', { class: 'panel-scroll' },
        h('h2', {}, T.nodesHeading),
        list,
        ...(steps ? [h('h2', {}, T.stepsHeading), steps] : []),
      ),
    );
  }

  renderLeftSelection() {
    for (const el of $('left').querySelectorAll('.node-row')) {
      el.classList.toggle('on', el.dataset.node === this.selId);
    }
  }

  // ------------------------------------------------------------------ right panel: pinned header + distinct live inspector
  renderSide() {
    const w = this.sim.world(), panel = $('side');
    const prevScroll = panel.querySelector('.panel-scroll')?.scrollTop ?? 0;
    const node = this.selId ? findNode(w.id, this.selId) : null;
    const foldBtn = h('button', { class: 'icon-btn', title: T.collapseRight, onclick: () => this.toggleFold('right') }, icon('chevR'));

    // 1. Special inspection for 3D Orbiting Satellites, Moon, Sun, or Motherboard Micro-Parts!
    if (this.specialSel) {
      const sp = this.specialSel;
      const isSpace = sp.kind === 'space';
      const [spTitle, spBody] = isSpace
        ? (T.spaceObjects[sp.id] ?? ['Space', ''])
        : (T.bits[sp.id] ?? [sp.id, '']);
      const closeBtn = h('button', { class: 'icon-btn close-pin', title: T.close, onclick: () => { this.select(null); } }, icon('close'));
      const satBtn = sp.id === 'sat-leo'
        ? h('button', {
            class: 'cta-btn enter-cta',
            onclick: () => {
              this.stage.globe.setSatelliteTraffic(!this.stage.globe.satLinkActive);
              this.renderSide();
            },
          }, icon('satellite'), ' ', this.stage.globe.satLinkActive
            ? (LANG === 'ka' ? 'სატელიტური სხივი ჩართულია ✓' : 'Satellite Uplink Active ✓')
            : (LANG === 'ka' ? 'აანთე სატელიტური კავშირის სხივი' : 'Test Live Satellite Uplink Beam'))
        : null;

      panel.replaceChildren(
        h('header', { class: 'panel-head insp-head' },
          h('span', { class: 'node-ic big', style: '--own:#58eec6' }, icon(isSpace ? 'satellite' : 'cpu')),
          h('div', { class: 'head-titles' }, h('h3', {}, spTitle), h('small', {}, isSpace ? 'Earth Orbit · Space' : 'Motherboard Component')),
          closeBtn,
          foldBtn,
        ),
        h('div', { class: 'panel-scroll insp-scroll' },
          h('p', { class: 'what' }, spBody),
          satBtn,
        ),
      );
      return;
    }

    // 2. World Overview (when no node is selected): NO duplicate node list — shows Live Scene Activity + What-If Studio + Pro Architecture!
    if (!node) {
      const ev = this.sim.evaluate();
      const whatIfs = this.sim.whatIfs();
      const proWorld = getProGuide(w.id);
      const showFormToggle = w.id === 'macro' || w.id === 'hardware';

      const formToggle = showFormToggle ? h('div', { class: 'form-switch-row' },
        h('span', {}, T.formSwitchLabel),
        h('div', { class: 'depth-switch' },
          h('button', {
            class: `depth-btn${this.stage.laptop.formFactor === 'laptop' ? ' on' : ''}`,
            onclick: () => { this.stage.laptop.setFormFactor('laptop'); this.renderSide(); },
          }, icon('laptop'), ' ', T.formLaptop),
          h('button', {
            class: `depth-btn${this.stage.laptop.formFactor === 'desktop' ? ' on' : ''}`,
            onclick: () => { this.stage.laptop.setFormFactor('desktop'); this.renderSide(); },
          }, icon('pc'), ' ', T.formDesktop),
        ),
      ) : null;

      // Live active step & animated 3D flow pills
      const flowPills = ev.flows.map(f => {
        const a = findNode(w.id, f.from), b = findNode(w.id, f.to);
        if (!a || !b) return null;
        return h('button', { class: 'flow-pill', onclick: () => this.select(b.id) },
          h('span', { style: `color:${a.color}` }, a.title[LANG].split(/[—(]/)[0].trim()),
          h('em', {}, '→'),
          h('span', { style: `color:${b.color}` }, b.title[LANG].split(/[—(]/)[0].trim()),
        );
      }).filter(Boolean);

      const liveCard = h('div', { class: `live-step-card${ev.isModified ? ' exp' : ''}` },
        h('div', { class: 'ls-kicker' }, icon('live'), ' ', T.liveStepLabel, ev.stepCount ? ` (${ev.stepIndex + 1}/${ev.stepCount})` : ''),
        ev.step ? h('b', { class: 'ls-title' }, ev.step.title[LANG]) : null,
        h('p', { class: 'ls-narr' }, ev.narration[LANG]),
        flowPills.length ? h('div', { class: 'flow-pills-wrap' },
          h('small', {}, T.activeFlowsLabel),
          h('div', { class: 'flow-pills' }, ...flowPills),
        ) : null,
      );

      // Self-explanatory What-If Experiment Cards!
      const whatIfCards = whatIfs.length ? h('div', { class: 'wf-studio' },
        h('div', { class: 'wf-studio-head' },
          h('h4', {}, T.whatIfStudioHeading),
          this.sim.whatIf.size > 0
            ? h('button', { class: 'wf-reset-mini', onclick: () => { this.sim.clearWhatIfs(); this.renderConsoleChrome(); this.renderSide(); } }, T.whatIfClear)
            : null,
        ),
        h('p', { class: 'wf-hint' }, T.whatIfStudioHint),
        h('div', { class: 'wf-card-list' }, ...whatIfs.map(f => {
          const on = this.sim.whatIf.has(f.id);
          return h('button', {
            class: `wf-card tone-${f.tone}${on ? ' on' : ''}`,
            onclick: () => this.handleWhatIfClick(f.id),
          },
          h('div', { class: 'wf-card-top' },
            h('b', {}, f.label[LANG]),
            h('span', { class: `wf-state${on ? ' on' : ''}` }, on ? T.whatIfTurnOff : T.whatIfTurnOn),
          ),
          h('small', {}, f.desc[LANG]),
          );
        })),
      ) : null;

      const blocks = [
        h('p', { class: 'what' }, w.summary[LANG]),
        formToggle,
        liveCard,
        whatIfCards,
      ];

      if (this.sim.depth === 'pro' && proWorld) {
        blocks.push(this.renderProWorldCard(proWorld));
      }

      const allLessons = [...new Set(w.nodes.flatMap(n => n.lessons ?? []))];
      if (allLessons.length) {
        blocks.push(
          h('details', { class: 'supp-details' },
            h('summary', {}, `${T.lessonsHeading} (${allLessons.length})`),
            this.renderLessonCards(allLessons),
          ),
        );
      }

      panel.replaceChildren(
        h('header', { class: 'panel-head insp-head' },
          h('span', { class: 'node-ic big', style: `--own:${w.nodes[0]?.color ?? '#42acd2'}` }, icon(nodeIconName(w.nodes[0]))),
          h('div', { class: 'head-titles' }, h('h3', {}, w.title[LANG]), h('small', {}, T.overviewNodesHeading)),
          foldBtn,
        ),
        h('div', { class: 'panel-scroll insp-scroll' }, ...blocks),
      );
      panel.querySelector('.panel-scroll').scrollTop = prevScroll;
      return;
    }

    // 3. Selected Node Inspector (with FIXED top header & close button, plus bespoke Node-level Pro Deep Dive!)
    const closeBtn = h('button', { class: 'icon-btn close-pin', title: T.close, onclick: () => { this.select(null); this.stage.home(); } }, icon('close'));
    const enterCta = node.enterWorld
      ? h('button', { class: 'cta-btn enter-cta', onclick: () => this.cb.enterWorld(node.enterWorld, node.id) },
          icon('focus'), ' ', T.enterNode, ' →')
      : null;

    const blocks = [
      enterCta,
      h('h4', {}, T.mentalModel),
      h('p', { class: 'what' }, node.mentalModel[LANG]),
    ];

    if (node.aiEra) {
      blocks.push(
        h('div', { class: 'ai-box' },
          h('h4', {}, T.tradeoffs),
          h('ul', { class: 'bullets' }, ...node.aiEra.tradeoffs[LANG].map(x => h('li', {}, x))),
          h('h4', {}, T.watchOut),
          h('ul', { class: 'bullets warn' }, ...node.aiEra.watchOut[LANG].map(x => h('li', {}, x))),
          h('h4', {}, T.checkAi),
          h('ul', { class: 'bullets good' }, ...node.aiEra.checkAi[LANG].map(x => h('li', {}, x))),
        ),
      );
    }

    if (this.sim.depth === 'pro') {
      const proNode = getProNodeGuide(w.id, node.id);
      if (proNode) blocks.push(this.renderProNodeCard(proNode));
      if (node.enterWorld) {
        const portalWorldPro = getProGuide(node.enterWorld);
        if (portalWorldPro) blocks.push(this.renderProWorldCard(portalWorldPro));
      }
    }

    if (node.projects?.length) {
      blocks.push(
        h('h4', {}, `${T.projectsHeading} (${node.projects.length})`),
        h('ul', { class: 'lesson-list' }, ...node.projects.map(pFile => {
          const p = PROJECTS_BY_FILE.get(pFile);
          if (!p) return null;
          return h('li', { class: 'lesson-card' },
            h('div', { class: 'lc-top' },
              h('div', {}, h('b', {}, p.t), h('small', {}, p.d)),
              h('button', { class: 'open-pill', onclick: () => this.cb.openProject(p.h) }, T.openProject),
            ),
          );
        })),
      );
    }

    if (node.lessons?.length) {
      blocks.push(h('h4', {}, `${T.lessonsHeading} (${node.lessons.length})`), this.renderLessonCards(node.lessons));
    }

    panel.replaceChildren(
      h('header', { class: 'panel-head insp-head' },
        h('span', { class: 'node-ic big', style: `--own:${node.color}` }, icon(nodeIconName(node))),
        h('div', { class: 'head-titles' }, h('h3', {}, node.title[LANG]), h('small', {}, node.role[LANG])),
        closeBtn,
        foldBtn,
      ),
      h('div', { class: 'panel-scroll insp-scroll' }, ...blocks),
    );
    panel.querySelector('.panel-scroll').scrollTop = prevScroll;
  }

  renderProNodeCard(pn) {
    return h('div', { class: 'pro-card' },
      h('h4', {}, h('span', { class: 'pro-pill' }, 'PRO'), ' ', T.proNodeHeading),
      pn.specs?.length ? h('div', { class: 'pro-specs' }, ...pn.specs.map(s => h('span', {}, s))) : null,
      h('p', {}, pn.internals[LANG]),
      pn.patterns ? [
        h('h5', {}, T.proPatterns),
        h('ul', { class: 'bullets pro-b' }, ...pn.patterns[LANG].map(x => h('li', {}, x))),
      ] : null,
      pn.failures ? [
        h('h5', {}, T.proIncidents),
        h('ul', { class: 'bullets warn' }, ...pn.failures[LANG].map(x => h('li', {}, x))),
      ] : null,
      pn.tools?.length ? [
        h('h5', {}, T.proTools),
        h('div', { class: 'pro-specs tools' }, ...pn.tools.map(t => h('span', {}, t))),
      ] : null,
    );
  }

  renderProWorldCard(pw) {
    return h('div', { class: 'pro-card' },
      h('h4', {}, h('span', { class: 'pro-pill' }, 'PRO'), ' ', T.proHeading),
      pw.specs?.length ? h('div', { class: 'pro-specs' }, ...pw.specs.map(s => h('span', {}, s))) : null,
      h('p', {}, pw.underHood[LANG]),
      h('h5', {}, `${T.proDecisions} (${pw.decisions.length})`),
      h('ul', { class: 'pro-decisions' }, ...pw.decisions.map(d => h('li', {}, h('b', {}, d.q[LANG]), h('span', {}, d.a[LANG])))),
      pw.incidents ? [
        h('h5', {}, T.proIncidents),
        h('ul', { class: 'bullets warn' }, ...pw.incidents[LANG].map(x => h('li', {}, x))),
      ] : null,
      pw.tools?.length ? [
        h('h5', {}, T.proTools),
        h('div', { class: 'pro-specs tools' }, ...pw.tools.map(t => h('span', {}, t))),
      ] : null,
    );
  }

  renderLessonCards(files) {
    return h('ul', { class: 'lesson-list' }, ...files.map(file => {
      const l = LESSONS_BY_FILE.get(file);
      if (!l) return null;
      const secs = SECTIONS_BY_LESSON.get(file) ?? [];
      const open = this.expandedLessons.has(file);
      const badges = [
        T.sections(l.sc),
        l.w ? T.widgets(l.w) : null,
        l.tc ? T.tutors(l.tc) : null,
        l.vc ? T.videos(l.vc) : null,
      ].filter(Boolean);

      return h('li', { class: 'lesson-card' },
        h('div', { class: 'lc-top' },
          h('div', {},
            h('b', {}, l.t),
            h('div', { class: 'lc-badges' }, ...badges.map(b => h('span', {}, b))),
          ),
          h('button', { class: 'open-pill', onclick: () => this.cb.openLesson(file, '') }, T.openLesson),
        ),
        secs.length ? h('button', {
          class: 'lc-toggle',
          onclick: () => {
            if (this.expandedLessons.has(file)) this.expandedLessons.delete(file);
            else this.expandedLessons.add(file);
            this.renderSide();
          },
        }, open ? `▾ ${T.hideSections}` : `▸ ${T.showSections}`) : null,
        open ? h('div', { class: 'lc-secs' }, ...secs.map(s =>
          h('button', {
            class: `lc-sec${s.l === 3 ? ' sub' : ''}`,
            onclick: () => this.cb.openLesson(file, s.id),
          }, s.t),
        )) : null,
      );
    }));
  }

  // ------------------------------------------------------------------ bottom lecturer simulation & What-If console
  renderConsoleChrome() {
    const w = this.sim.world(), scenarios = this.sim.scenarios(), whatIfs = this.sim.whatIfs();
    const curSc = this.sim.scenario();

    const scTabs = h('div', { class: 'sc-tabs' }, ...scenarios.map(sc => h('button', {
      class: `sc-tab${sc.id === curSc?.id ? ' on' : ''}`,
      onclick: () => { this.sim.setScenario(sc.id); this.renderLeft(); this.renderConsoleChrome(); this.renderSide(); },
    }, sc.pro ? h('span', { class: 'pro-mini' }, 'PRO') : null, sc.title[LANG])));

    this.playBtn = h('button', { class: 'ctrl-btn primary', onclick: () => { this.sim.togglePlay(); this.updateTransportUI(); } });
    const transport = h('div', { class: 'transport' },
      h('button', { class: 'ctrl-btn', title: T.prevStep, onclick: () => this.cb.step(-1) }, '←'),
      this.playBtn,
      h('button', { class: 'ctrl-btn', title: T.nextStep, onclick: () => this.cb.step(1) }, '→'),
      h('button', { class: 'ctrl-btn', title: T.reset, onclick: () => { this.sim.reset(); this.renderConsoleChrome(); this.renderSide(); } }, '↺'),
      h('div', { class: 'speeds' }, ...SPEEDS.map(sp => h('button', {
        class: `spd-btn${this.sim.speed === sp ? ' on' : ''}`,
        onclick: () => { this.sim.setSpeed(sp); this.renderConsoleChrome(); },
      }, `${sp}×`))),
      h('button', { class: 'ctrl-btn', title: T.collapseBottom, onclick: () => this.toggleFold('bottom') }, icon('chevD')),
    );

    const whatIfBar = h('div', { class: 'whatif-bar' },
      h('span', { class: 'whatif-lbl' }, T.whatIfLabel),
      ...whatIfs.map(f => {
        const on = this.sim.whatIf.has(f.id);
        return h('button', {
          class: `wf-chip tone-${f.tone}${on ? ' on' : ''}`,
          title: f.desc[LANG],
          onclick: () => this.handleWhatIfClick(f.id),
        }, h('i', { class: 'wf-dot' }), f.label[LANG]);
      }),
      this.sim.whatIf.size > 0
        ? h('button', { class: 'wf-clear-btn', onclick: () => { this.sim.clearWhatIfs(); this.renderConsoleChrome(); this.renderSide(); } }, '✕ ', T.whatIfClear)
        : null,
    );

    this.narrStep = h('span', { class: 'narr-step' });
    this.narrBadge = h('span', { class: 'narr-badge', hidden: true });
    this.narrTitle = h('b', {});
    this.narrText = h('span', { class: 'narr-text' });
    this.narrProg = h('i', {});
    this.narrBox = h('div', { class: 'narr-bar' },
      this.narrStep, this.narrTitle, this.narrText, this.narrBadge,
      h('div', { class: 'narr-prog' }, this.narrProg),
    );

    this.metricEls = {};
    const metricsRow = h('div', { class: 'kpi-row' }, ...w.metrics.map(m => {
      const val = h('div', { class: 'kpi-val' });
      const canvas = h('canvas', { 'aria-hidden': 'true' });
      const card = h('div', { class: 'kpi' },
        h('div', { class: 'kpi-top' }, h('span', { class: 'kpi-name' }, m.label[LANG]), val),
        canvas,
      );
      this.metricEls[m.id] = { card, val, canvas, def: m };
      return card;
    }));

    $('console').replaceChildren(
      h('div', { class: 'con-top' }, scTabs, transport),
      whatIfBar,
      this.narrBox,
      metricsRow,
    );
    this.updateTransportUI();
  }

  updateTransportUI() {
    if (!this.playBtn) return;
    this.playBtn.textContent = this.sim.playing ? '❚❚' : '▶';
    this.playBtn.title = this.sim.playing ? T.pause : T.play;
  }

  updateSim(sim) {
    this.updateTransportUI();
    if (this.narrStep) {
      this.narrStep.textContent = sim.stepCount ? `${sim.stepIndex + 1} / ${sim.stepCount}` : '—';
      const activeNames = sim.activeWhatIfDefs?.map(d => d.label[LANG]).join(' + ');
      this.narrTitle.textContent = activeNames ? `⚡ ${activeNames}:` : (sim.step ? `${sim.step.title[LANG]}:` : '');
      this.narrText.textContent = sim.narration[LANG];
      this.narrProg.style.transform = `scaleX(${sim.stepProgress.toFixed(3)})`;
      this.narrBox.classList.toggle('alert', sim.errorNodes.size > 0 || sim.blockedNodes.size > 0);
      this.narrBox.classList.toggle('modified', sim.isModified);
      if (!sim.playing) {
        this.narrBadge.hidden = false;
        this.narrBadge.textContent = T.pausedBadge;
        this.narrBadge.className = 'narr-badge paused';
      } else if (sim.isModified) {
        this.narrBadge.hidden = false;
        this.narrBadge.textContent = T.whatIfActive;
        this.narrBadge.className = 'narr-badge exp';
      } else {
        this.narrBadge.hidden = true;
      }
    }

    const stepKey = `${sim.world.id}|${sim.scenario?.id}|${sim.stepIndex}`;
    if (stepKey !== this.lastStepKey) {
      this.lastStepKey = stepKey;
      const items = $('left').querySelectorAll('.step-list li');
      items.forEach((li, i) => li.classList.toggle('on', i === sim.stepIndex));
      // Keep the overview Live Step card fresh when no individual node is open
      if (!this.selId && !this.specialSel) this.renderSide();
    }

    const unitMap = LANG === 'en' ? { 'მწმ': 'ms', 'კადრი': 'fps', 'წმ': 's', 'ბიტი': 'bit' } : null;
    for (const m of sim.metrics) {
      const o = this.metricEls[m.id];
      if (!o) continue;
      o.card.classList.toggle('bad', m.status === 'bad');
      const u = (unitMap && unitMap[m.unit]) || m.unit;
      const txt = m.staticText ?? (m.unit === 's' || m.unit === 'წმ' || m.max <= 1 ? m.value.toFixed(2) : Math.round(m.value)) + (u ? ` ${u}` : '');
      if (o.val.textContent !== txt) o.val.textContent = txt;
      this.drawSpark(o.canvas, m);
    }
  }

  drawSpark(c, m) {
    const dpr = window.devicePixelRatio || 1, w = c.clientWidth, ht = c.clientHeight, hist = m.history;
    if (!w || !ht || !hist?.length) return;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(ht * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(ht * dpr); }
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, w, ht);
    const max = Math.max(m.max || 1, ...hist) * 1.05, n = hist.length;
    const X = i => (i / Math.max(1, n - 1)) * (w - 4) + 2;
    const Y = v => ht - 3 - Math.min(1, Math.max(0, v / max)) * (ht - 6);
    const col = m.status === 'bad' ? '#ff4b5c' : (LINE[m.color] ?? '#42acd2');
    x.beginPath();
    hist.forEach((v, i) => (i ? x.lineTo(X(i), Y(v)) : x.moveTo(X(i), Y(v))));
    x.strokeStyle = col; x.lineWidth = 2; x.lineJoin = 'round'; x.stroke();
    x.lineTo(X(n - 1), ht); x.lineTo(X(0), ht); x.closePath();
    const g = x.createLinearGradient(0, 0, 0, ht);
    g.addColorStop(0, `${col}44`); g.addColorStop(1, `${col}05`);
    x.fillStyle = g; x.fill();
  }

  // ------------------------------------------------------------------ 3D -> 2D collision-free node labels with realistic SVG icons
  syncLabels() {
    const box = $('labels'), w = this.sim.world();
    box.replaceChildren();
    this.labels.clear();
    for (const n of w.nodes) {
      const portalMark = n.enterWorld ? h('em', { class: 'portal-tag' }, '↗') : null;
      const el = h('button', {
        class: `node-lbl gone${n.enterWorld ? ' is-portal' : ''}`,
        'data-sel': `node:${n.id}`,
        style: `--own:${n.color}`,
      },
      h('b', {}, icon(nodeIconName(n), 'lbl-ic'), n.title[LANG], portalMark),
      h('span', {}, n.role[LANG]));
      box.append(el);
      this.labels.set(n.id, { el, def: n });
    }
  }

  frameLabels(sim) {
    if (this.stage.portal) {
      for (const [, o] of this.labels) o.el.classList.add('gone');
      return;
    }
    const st = this.stage, taken = [], rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 14;
    const { l: left, r: right, b: bottom } = st.inset;
    const lo = left ? left + 1.2 * rem : 8, hi = innerWidth - (right ? right + 1.2 * rem : 8), maxY = innerHeight - (bottom ? bottom + 8 : 16);
    for (const id of ['bar', 'crumb', 'hello']) {
      const el = $(id);
      if (el && !el.hidden && (id !== 'hello' || el.classList.contains('on'))) {
        const r = el.getBoundingClientRect();
        if (r.width > 0) taken.push([r.left, r.top, r.right, r.bottom]);
      }
    }
    const v = this.lv ??= st.tmp.clone();
    for (const [id, o] of this.labels) {
      const p3 = st.worldMgr.anchor(id, v);
      const p = st.screen(p3);
      let ok = !!p;
      const dy = p ? (o.def.kind === 'globe' ? -st.pixels(1.5, p3) : st.pixels(st.worldMgr.radiusOf(id), p3) * 1.05 + 6) : 0;
      if (ok) {
        const w = o.el.offsetWidth, hgt = o.el.offsetHeight;
        const x = p[0] - w / 2, y = p[1] + dy;
        ok = x > lo && x + w < hi && y > 48 && y + hgt < maxY && taken.every(([a, b, c, d]) => x + w < a || x > c || y + hgt < b || y > d);
        if (ok) taken.push([x, y, x + w, y + hgt]);
      }
      o.el.classList.toggle('gone', !ok);
      o.el.classList.toggle('hot', (sim.activeNodes[id] ?? 0) > 0.7);
      o.el.classList.toggle('alarm', sim.errorNodes.has(id) || sim.blockedNodes.has(id));
      if (ok) o.el.style.transform = `translate(${p[0].toFixed(1)}px, ${(p[1] + dy).toFixed(1)}px) translate(-50%, 0)`;
    }
  }

  tip(x, y, title, sub) {
    const t = $('tip');
    if (!title) { t.hidden = true; return; }
    t.replaceChildren(title, sub ? h('small', {}, sub) : '');
    t.hidden = false;
    const r = t.getBoundingClientRect();
    t.style.transform = `translate(${Math.min(x + 16, innerWidth - r.width - 10)}px, ${Math.min(y + 18, innerHeight - r.height - 10)}px)`;
  }
}
