import { h, icon } from '../../renderer/format.js';
import { CAMERA_MODES } from '../engine/CameraRig.js';
import { QuestManager } from '../engine/QuestManager.js';
import { PIPELINE_ORDER } from '../sim/CpuSim.js';
import { GATEWAY_IP, ORIGIN_IP, SANCTUM_DOMAIN, SANCTUM_IP } from '../sim/NetworkSim.js';
import { HEAP_OBJECTS, MEM_BLOCKS } from '../sim/RamSim.js';
import { CPU_ARTIFACTS, CPU_MISSIONS, CPU_NPCS, CPU_UI_TEXT } from '../worlds/cpu-citadel/cpuMissions.js';
import { CPU_STATIONS } from '../worlds/cpu-citadel/CpuDistrictBuilder.js';
import { ARTIFACTS, MISSIONS, NPCS, UI_TEXT } from '../worlds/network-sector/missions.js';
import { STATIONS } from '../worlds/network-sector/SectorBuilder.js';
import { RAM_STATIONS } from '../worlds/ram-canyon/RamDistrictBuilder.js';
import { RAM_ARTIFACTS, RAM_MISSIONS, RAM_NPCS, RAM_UI_TEXT } from '../worlds/ram-canyon/ramMissions.js';

const $ = id => document.getElementById(id);
const ALL_ARTIFACTS = [
  ...ARTIFACTS.map(a => ({ ...a, district: 'nic' })),
  ...CPU_ARTIFACTS.map(a => ({ ...a, district: 'cpu' })),
  ...RAM_ARTIFACTS.map(a => ({ ...a, district: 'ram' })),
];

export class GameHud {
  constructor({ cameraRig, networkSim, cpuSim, ramSim, questMgr, cpuQuestMgr, ramQuestMgr, audio, callbacks }) {
    this.cameraRig = cameraRig;
    this.networkSim = networkSim;
    this.cpuSim = cpuSim;
    this.ramSim = ramSim;
    this.questMgr = questMgr;
    this.cpuQuestMgr = cpuQuestMgr;
    this.ramQuestMgr = ramQuestMgr;
    this.audio = audio;
    this.cb = callbacks;

    this.lang = 'ka';
    this.muted = false;
    this.livePulse = false;
    this.activeDistrict = 'nic'; // 'nic' (District 01) | 'cpu' (District 02) | 'ram' (District 03)
    this.briefingNpcId = null;   // null = closed, or 'aria' | 'hop' | 'echo' | 'kronos' | 'memoria' | 'overview'
    this.activeConsole = null;
    this.selectedPipeIdx = null;
    this.codexOpen = false;
    this.victoryDistrict = null; // null = closed, or 'nic' | 'cpu' | 'ram'
    this.stationMarkers = new Map();

    this.buildStationMarkers();
    this.renderChrome();
  }

  get T() { return UI_TEXT[this.lang] ?? UI_TEXT.ka; }
  get CT() { return CPU_UI_TEXT[this.lang] ?? CPU_UI_TEXT.ka; }
  get RT() { return RAM_UI_TEXT[this.lang] ?? RAM_UI_TEXT.ka; }
  get victoryOpen() { return !!this.victoryDistrict; }

  districtBundle(dist = this.activeDistrict) {
    if (dist === 'ram') return { id: 'ram', q: this.ramQuestMgr, missions: RAM_MISSIONS, DT: this.RT, defaultNpc: 'memoria' };
    if (dist === 'cpu') return { id: 'cpu', q: this.cpuQuestMgr, missions: CPU_MISSIONS, DT: this.CT, defaultNpc: 'kronos' };
    return { id: 'nic', q: this.questMgr, missions: MISSIONS, DT: this.T, defaultNpc: 'overview' };
  }

  totalXp() {
    return this.questMgr.xp + (this.cpuQuestMgr?.xp ?? 0) + (this.ramQuestMgr?.xp ?? 0);
  }

  collectedArtifactCount() {
    return this.questMgr.collectedArtifacts.size
      + (this.cpuQuestMgr?.collectedArtifacts.size ?? 0)
      + (this.ramQuestMgr?.collectedArtifacts.size ?? 0);
  }

  hasArtifact(id) {
    return this.questMgr.collectedArtifacts.has(id)
      || !!this.cpuQuestMgr?.collectedArtifacts.has(id)
      || !!this.ramQuestMgr?.collectedArtifacts.has(id);
  }

  isModalOpen() {
    return !!(this.briefingNpcId || this.activeConsole || this.codexOpen || this.victoryDistrict);
  }

  setDistrict(district) {
    const next = district === 'ram' ? 'ram' : district === 'cpu' ? 'cpu' : 'nic';
    if (next !== this.activeDistrict) {
      this.activeDistrict = next;
      this.renderChrome();
    }
  }

  setAppState(st) {
    let changed = false;
    const nextLang = st.lang === 'en' ? 'en' : 'ka';
    if (nextLang !== this.lang) { this.lang = nextLang; document.documentElement.lang = nextLang; changed = true; }
    if (!!st.muted !== this.muted) { this.muted = !!st.muted; this.audio.setMuted(this.muted); changed = true; }
    if (!!st.livePulse !== this.livePulse) { this.livePulse = !!st.livePulse; changed = true; }
    if (changed) {
      this.buildStationMarkers();
      this.renderChrome();
      if (this.briefingNpcId) this.renderBriefing();
      if (this.activeConsole) this.renderConsole();
      if (this.codexOpen) this.renderCodex();
      if (this.victoryDistrict) this.renderVictory();
    }
  }

  buildStationMarkers() {
    const box = $('world-markers');
    box.replaceChildren();
    this.stationMarkers.clear();
    const groups = [
      ['nic', Object.values(STATIONS)],
      ['cpu', Object.values(CPU_STATIONS)],
      ['ram', Object.values(RAM_STATIONS)],
    ];
    for (const [district, list] of groups) {
      for (const st of list) {
        const el = h('div', { class: 'st-marker gone', style: `--st:${st.color}` }, h('b', {}, st.title));
        box.append(el);
        this.stationMarkers.set(`${district}:${st.id}`, { el, st, district });
      }
    }
  }

  renderChrome() {
    const T = this.T;
    const CT = this.CT;
    const RT = this.RT;
    const { q: activeQ, missions: activeMissions, DT, defaultNpc } = this.districtBundle();

    const rk = QuestManager.rankForXp(this.totalXp(), this.lang);
    const curM = activeQ.currentMission();
    const allDone = activeQ.allCompleted();
    const artCount = `${this.collectedArtifactCount()}/${ALL_ARTIFACTS.length}`;

    this.fuelFill = h('i', {});
    this.telemLine = h('small', { class: 'telem-line' }, '');

    // Clicking the Mission Card opens the full-screen single-view Mission Briefing Modal!
    const missionBlock = allDone
      ? h('button', { class: 'mission-card done', onclick: () => this.openVictory(this.activeDistrict) },
          h('div', { class: 'mc-tag' }, '🏆 ', T.finaleBtn),
          h('h2', {}, DT.allDoneTitle),
          h('p', {}, DT.allDoneSub),
        )
      : h('button', { class: 'mission-card', onclick: () => this.openBriefing(defaultNpc) },
          h('div', { class: 'mc-tag' }, icon('compass'), ' ', T.missionTag, ` (${activeQ.completedMissions.size + 1}/${activeMissions.length})`),
          h('h2', {}, curM.title[this.lang]),
          h('p', {}, curM.objective[this.lang]),
        );

    $('hud-left').replaceChildren(
      h('div', { class: 'explorer-card' },
        h('div', { class: 'ex-head' },
          h('div', {},
            h('span', { class: 'sector-kicker' }, DT.sectorName),
            h('h1', {}, rk.title),
          ),
          h('div', { class: 'xp-pill' }, `${rk.xp} XP`),
        ),
        h('div', { class: 'xp-bar' }, h('i', { style: `width:${rk.pct}%` })),
        h('div', { class: 'stat-row' },
          h('span', {}, T.fuel),
          h('div', { class: 'fuel-bar' }, this.fuelFill),
          h('button', { class: 'art-pill', onclick: () => this.toggleCodex() }, `◆ ${artCount}`),
        ),
        this.telemLine,
      ),
      missionBlock,
    );

    const distGroup = h('div', { class: 'dist-group', role: 'group' },
      h('button', {
        class: `bar-pill${this.activeDistrict === 'nic' ? ' on' : ''}`,
        onclick: () => { this.audio.playJump(); this.cb.switchDistrict?.('nic'); },
      }, this.questMgr.allCompleted() ? `✓ ${CT.dist1Pill}` : CT.dist1Pill),
      h('button', {
        class: `bar-pill${this.activeDistrict === 'cpu' ? ' on' : ''}`,
        onclick: () => { this.audio.playJump(); this.cb.switchDistrict?.('cpu'); },
      }, this.cpuQuestMgr.allCompleted() ? `✓ ${CT.dist2Pill}` : CT.dist2Pill),
      h('button', {
        class: `bar-pill${this.activeDistrict === 'ram' ? ' on' : ''}`,
        onclick: () => { this.audio.playJump(); this.cb.switchDistrict?.('ram'); },
      }, this.ramQuestMgr.allCompleted() ? `✓ ${RT.dist3Pill}` : RT.dist3Pill),
    );

    const camGroup = h('div', { class: 'cam-group', role: 'group' },
      ...CAMERA_MODES.map(m => h('button', {
        class: `bar-pill${this.cameraRig.mode === m ? ' on' : ''}`,
        onclick: () => { this.audio.playClick(); this.cameraRig.setMode(m); this.renderChrome(); },
      }, T.camModes[m])),
    );

    const briefBtn = h('button', {
      class: `bar-pill${this.briefingNpcId ? ' on' : ''}`,
      onclick: () => { this.audio.playClick(); this.toggleBriefing(); },
    }, icon('compass'), ' ', T.briefingBtn);

    const liveBtn = h('button', {
      class: `bar-pill live-btn${this.livePulse ? ' on' : ''}`,
      onclick: () => { this.audio.playClick(); this.cb.toggleLive(!this.livePulse); },
    }, h('span', { class: 'dot' }), this.livePulse ? T.telemetryLive : T.telemetrySim);

    const warpBtn = h('button', {
      class: 'bar-pill',
      title: T.warpDeckBtn,
      onclick: () => { this.audio.playJump(); this.cb.warpToStation?.(); },
    }, '⚡ ', T.warpDeckBtn);

    const codexBtn = h('button', {
      class: `bar-pill${this.codexOpen ? ' on' : ''}`,
      onclick: () => { this.audio.playClick(); this.toggleCodex(); },
    }, icon('projects'), ' ', T.codexBtn, ` (${artCount})`);

    const resetBtn = h('button', { class: 'bar-icon', title: T.resetBtn, onclick: () => { this.audio.playClick(); this.cb.resetGame(); } }, '↺');
    const muteBtn = h('button', { class: `bar-icon${this.muted ? ' muted' : ''}`, onclick: () => this.cb.action('mute') }, this.muted ? '🔇' : '🔊');
    const langBtn = h('button', { class: 'bar-icon txt', onclick: () => this.cb.action('lang') }, this.lang === 'ka' ? 'EN' : 'ქარ');
    const fullBtn = h('button', { class: 'bar-icon', onclick: () => this.cb.action('fullscreen') }, icon('full'));
    const minBtn = h('button', { class: 'bar-icon', onclick: () => this.cb.action('minimize') }, icon('min'));
    const quitBtn = h('button', { class: 'bar-icon danger', onclick: () => this.cb.action('quit') }, icon('close'));

    const finaleBtn = allDone ? h('button', {
      class: `bar-pill finale-pill${this.victoryOpen ? ' on' : ''}`,
      onclick: () => { this.audio.playVictory(); this.openVictory(this.activeDistrict); },
    }, T.finaleBtn) : null;

    $('hud-bar').replaceChildren(distGroup, camGroup, ...(finaleBtn ? [finaleBtn] : []), briefBtn, liveBtn, warpBtn, codexBtn, resetBtn, muteBtn, langBtn, fullBtn, minBtn, quitBtn);
    $('controls-bar').textContent = T.controlsHint;
  }

  updateFrame(player, nearestIt, telemetry, camera, w, hgt) {
    if (this.fuelFill) {
      const pct = Math.round((player.fuel / player.maxFuel) * 100);
      this.fuelFill.style.width = `${pct}%`;
      this.fuelFill.className = pct < 25 ? 'low' : '';
    }
    if (this.telemLine && telemetry) {
      const tag = telemetry.source === 'live' ? 'LIVE PC' : 'SIM';
      const txt = `[${tag}] CPU ${telemetry.cpu}% (${telemetry.cpuTemp}°C) · RAM ${telemetry.ramPct}% · ${telemetry.pkts} pkt/s`;
      if (this.telemLine.textContent !== txt) this.telemLine.textContent = txt;
    }

    // Kinetic Board Feedback Badge (Speed-Trace Boost / Cooling Updraft)
    const kb = $('kinetic-badge');
    if (!this.isModalOpen() && (player.onSpeedTrace || player.inUpdraft)) {
      kb.hidden = false;
      kb.textContent = player.inUpdraft ? this.T.updraftBadge : this.T.boostBadge;
      kb.className = player.inUpdraft ? 'updraft' : 'boost';
    } else {
      kb.hidden = true;
    }

    const pill = $('interact-pill');
    if (nearestIt && !this.isModalOpen()) {
      pill.hidden = false;
      const lbl = typeof nearestIt.label === 'object' ? (nearestIt.label[this.lang] ?? nearestIt.label.ka) : nearestIt.label;
      const txt = `${this.T.interactKey}  ·  ${lbl}`;
      if (pill.textContent !== txt) pill.textContent = txt;
    } else {
      pill.hidden = true;
    }

    const showMarkers = !this.isModalOpen();
    for (const [, o] of this.stationMarkers) {
      if (!showMarkers) { o.el.classList.add('gone'); continue; }
      const p3 = o.st.pos.clone();
      p3.y += 4.5;
      const dist = camera.position.distanceTo(p3);
      const inFocusDistrict = o.district === this.activeDistrict || dist < 44;
      p3.project(camera);
      const onScreen = inFocusDistrict && p3.z < 1 && Math.abs(p3.x) < 0.94 && Math.abs(p3.y) < 0.90 && (this.cameraRig.mode !== 'chase' || dist > 10);
      o.el.classList.toggle('gone', !onScreen);
      if (onScreen) {
        const sx = (p3.x * 0.5 + 0.5) * w;
        const sy = (0.5 - p3.y * 0.5) * hgt;
        o.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
      }
    }
  }

  toast(title, sub = '', tone = 'cyan') {
    const el = $('toast');
    el.className = `on ${tone}`;
    el.replaceChildren(h('b', {}, title), sub ? h('span', {}, sub) : '');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { el.className = ''; }, 4300);
  }

  // ------------------------------------------------------------------ Single-Screen Unified Mission & NPC Briefing Modal!
  toggleBriefing() {
    if (this.briefingNpcId) { this.closeModals(); return; }
    this.openBriefing(this.districtBundle().defaultNpc);
  }

  openBriefing(npcIdOrOverview = 'overview') {
    this.activeConsole = null;
    $('console-modal').hidden = true;
    this.codexOpen = false;
    $('codex-modal').hidden = true;
    this.victoryDistrict = null;
    $('victory-modal').hidden = true;

    this.briefingNpcId = npcIdOrOverview;
    if (NPCS[npcIdOrOverview]) this.questMgr.recordNpcTalk(npcIdOrOverview);
    if (CPU_NPCS[npcIdOrOverview]) this.cpuQuestMgr.recordNpcTalk(npcIdOrOverview);
    if (RAM_NPCS[npcIdOrOverview]) this.ramQuestMgr.recordNpcTalk(npcIdOrOverview);
    this.audio.playClick();
    this.renderChrome();
    this.renderBriefing();
  }

  renderBriefing() {
    const wrap = $('briefing-modal');
    if (!this.briefingNpcId) { wrap.hidden = true; return; }
    wrap.hidden = false;

    const isRam = !!RAM_NPCS[this.briefingNpcId] || (this.briefingNpcId === 'overview' && this.activeDistrict === 'ram');
    const isCpu = !isRam && (!!CPU_NPCS[this.briefingNpcId] || (this.briefingNpcId === 'overview' && this.activeDistrict === 'cpu'));
    const distKey = isRam ? 'ram' : isCpu ? 'cpu' : 'nic';
    const { q: activeQ, missions: missionsList, DT } = this.districtBundle(distKey);
    const npc = isRam
      ? (RAM_NPCS[this.briefingNpcId] ?? RAM_NPCS.memoria)
      : isCpu
        ? (CPU_NPCS[this.briefingNpcId] ?? CPU_NPCS.kronos)
        : (NPCS[this.briefingNpcId] ?? NPCS.aria);
    const curM = activeQ.currentMission();

    const missionRows = missionsList.map(m => {
      const done = activeQ.completedMissions.has(m.id);
      const active = !done && curM?.id === m.id;
      return h('div', { class: `br-step${done ? ' done' : active ? ' active' : ''}` },
        h('span', { class: 'br-badge' }, done ? '✓' : active ? '▶' : '•'),
        h('div', { class: 'br-meta' },
          h('div', { class: 'br-title-row' },
            h('b', {}, m.title[this.lang]),
            h('small', {}, `+${m.xp} XP`),
          ),
          h('p', {}, m.objective[this.lang]),
        ),
      );
    });

    const modal = h('div', { class: 'console-card briefing-wide', onclick: e => e.stopPropagation() },
      h('header', { class: 'modal-head' },
        h('div', { class: 'br-speaker', style: `--npc:${npc.color}` },
          h('span', { class: 'dlg-orb' }),
          h('div', {},
            h('span', { class: 'sector-kicker' }, DT.sectorName),
            h('h2', {}, npc.name[this.lang]),
          ),
        ),
        h('button', { class: 'bar-icon', onclick: () => this.closeModals() }, icon('close')),
      ),
      h('div', { class: 'br-grid' },
        h('div', { class: 'br-story' },
          h('p', { class: 'br-lead' }, npc.summary[this.lang]),
          h('div', { class: 'br-note' }, DT.briefingDistrictNote),
        ),
        h('div', { class: 'br-roadmap' },
          h('h3', {}, this.T.briefingRoadmap),
          h('div', { class: 'br-list' }, ...missionRows),
        ),
      ),
      h('footer', { class: 'modal-foot' },
        h('button', { class: 'btn-primary', onclick: () => this.closeModals() }, this.T.acceptBriefing),
      ),
    );

    wrap.replaceChildren(modal);
    wrap.onclick = () => this.closeModals();
  }

  // ------------------------------------------------------------------ Hologram Puzzle Consoles (Districts 01, 02 & 03)
  openConsole(kind) {
    this.briefingNpcId = null;
    $('briefing-modal').hidden = true;
    this.codexOpen = false;
    $('codex-modal').hidden = true;
    this.victoryDistrict = null;
    $('victory-modal').hidden = true;

    this.activeConsole = kind;
    this.selectedPipeIdx = null;
    this.audio.playClick();
    this.renderConsole();
  }

  renderConsole() {
    const wrap = $('console-modal');
    const kind = this.activeConsole;
    if (!kind) { wrap.hidden = true; return; }
    wrap.hidden = false;

    const P = this.T.puzzles;
    const CP = this.CT.puzzles;
    const RP = this.RT.puzzles;
    const s = this.networkSim.state;
    const diag = this.networkSim.diagnose();
    const isWideConsole = kind.startsWith('cpu_') || kind.startsWith('ram_');

    let title = '', desc = '', content = null;

    if (kind === 'switch') {
      title = P.switchTitle;
      desc = P.switchDesc;
      const presets = ['192.168.1.10', '192.168.1.1', '10.0.0.25', '192.168.1.24', '192.168.1.42'];
      const statusText = diag.lanOk
        ? P.switchStatusOk
        : diag.lanError === 'ip_conflict_origin'
          ? P.switchErrOrigin
          : diag.lanError === 'ip_conflict_gateway'
            ? P.switchErrGw
            : P.switchErrSub;

      const customInput = h('input', { type: 'text', class: 'ip-input', value: s.auxDockIp, placeholder: '192.168.1.24' });
      const applyIp = ip => {
        this.cb.mutateNetwork(() => this.networkSim.setAuxDockIp(ip));
        this.renderConsole();
      };

      content = h('div', { class: 'pz-body' },
        h('div', { class: 'pz-ports' },
          h('div', { class: 'pz-port ok' }, h('span', {}, P.switchOrigin), h('code', {}, ORIGIN_IP)),
          h('div', { class: 'pz-port' }, h('span', {}, P.switchGateway), h('code', {}, GATEWAY_IP)),
          h('div', { class: `pz-port ${diag.lanOk ? 'ok' : 'bad'}` }, h('span', {}, P.switchTarget), h('code', {}, s.auxDockIp)),
        ),
        h('div', { class: 'pz-chips' },
          ...presets.map(ip => h('button', { class: `pz-chip${s.auxDockIp === ip ? ' on' : ''}`, onclick: () => applyIp(ip) }, ip)),
        ),
        h('div', { class: 'pz-custom' },
          customInput,
          h('button', { class: 'btn-secondary', onclick: () => applyIp(customInput.value) }, 'Apply IP'),
        ),
        h('div', { class: `pz-status ${diag.lanOk ? 'ok' : 'bad'}` }, statusText),
      );
    } else if (kind === 'router') {
      title = P.routerTitle;
      desc = P.routerDesc;
      const gwChoices = ['0.0.0.0', '127.0.0.1', '192.168.2.1', GATEWAY_IP];
      content = h('div', { class: 'pz-body' },
        h('button', {
          class: `reactor-toggle${s.routerPowered ? ' on' : ''}`,
          onclick: () => {
            this.cb.mutateNetwork(() => this.networkSim.configureGateway(s.switchGateway, !s.routerPowered));
            this.renderConsole();
          },
        }, s.routerPowered ? P.routerPowerBtnOn : P.routerPowerBtnOff),
        h('label', { class: 'pz-lbl' }, P.routerGwLabel),
        h('div', { class: 'pz-chips' },
          ...gwChoices.map(ip => h('button', {
            class: `pz-chip${s.switchGateway === ip ? ' on' : ''}`,
            onclick: () => {
              this.cb.mutateNetwork(() => this.networkSim.configureGateway(ip, s.routerPowered));
              this.renderConsole();
            },
          }, ip)),
        ),
        h('div', { class: `pz-status ${diag.gatewayOk ? 'ok' : 'warn'}` }, diag.gatewayOk ? P.routerStatusOk : P.routerStatusWait),
      );
    } else if (kind === 'dns') {
      title = P.dnsTitle;
      desc = P.dnsDesc;
      const ipChoices = ['0.0.0.0', '172.16.0.9', SANCTUM_IP, '192.168.1.10'];
      content = h('div', { class: 'pz-body' },
        h('label', { class: 'pz-lbl' }, P.dnsAimLabel),
        h('div', { class: 'pz-stack' },
          ...['void', 'relay', 'sanctum'].map(target => h('button', {
            class: `pz-row-btn${s.dnsDishTarget === target ? ' on' : ''}`,
            onclick: () => {
              this.cb.mutateNetwork(() => this.networkSim.configureDns(target, s.dnsRecordIp));
              this.renderConsole();
            },
          }, P.dnsTargets[target])),
        ),
        h('label', { class: 'pz-lbl' }, `${P.dnsRecordLabel} (${SANCTUM_DOMAIN})`),
        h('div', { class: 'pz-chips' },
          ...ipChoices.map(ip => h('button', {
            class: `pz-chip${s.dnsRecordIp === ip ? ' on' : ''}`,
            onclick: () => {
              this.cb.mutateNetwork(() => this.networkSim.configureDns(s.dnsDishTarget, ip));
              this.renderConsole();
            },
          }, `A → ${ip}`)),
        ),
        h('div', { class: `pz-status ${diag.dnsOk ? 'ok' : 'warn'}` }, diag.dnsOk ? P.dnsStatusOk : P.dnsStatusErr),
      );
    } else if (kind === 'relay') {
      title = P.relayTitle;
      desc = P.relayDesc;
      const hopRow = (label, nodeKey, options) => h('div', { class: 'hop-row' },
        h('span', {}, label),
        h('div', { class: 'pz-chips' },
          ...options.map(([val, text]) => h('button', {
            class: `pz-chip${s.routes[nodeKey] === val ? ' on' : ''}`,
            onclick: () => {
              this.cb.mutateNetwork(() => this.networkSim.setRouteHop(nodeKey, val));
              this.renderConsole();
            },
          }, text)),
        ),
      );

      const traceStr = diag.hops.join(' → ');
      const statusTxt = diag.routeOk
        ? P.relayStatusOk(diag.ttlRemaining)
        : diag.packetOutcome === 'link_severed'
          ? P.relayStatusBroken
          : P.relayStatusLoop;

      content = h('div', { class: 'pz-body' },
        hopRow(P.relayHop1, 'router', [['alpha', 'Relay Alpha'], ['beta', 'Relay Beta']]),
        hopRow(P.relayHop2, 'alpha', [['beta', 'Relay Beta'], ['gamma', 'Relay Gamma']]),
        hopRow(P.relayHop3, 'beta', [['alpha', 'Relay Alpha (Loop)'], ['broken_direct', 'Direct Server (Severed ✕)']]),
        hopRow(P.relayHop4, 'gamma', [['sanctum', 'Cloud Server ✓'], ['alpha', 'Relay Alpha']]),
        h('div', { class: 'trace-box' }, h('small', {}, P.relayPathLabel), h('code', {}, traceStr)),
        h('div', { class: `pz-status ${diag.routeOk ? 'ok' : 'bad'}` }, statusTxt),
      );
    } else if (kind === 'sanctum') {
      title = P.sanctumTitle;
      desc = P.sanctumDesc;
      content = h('div', { class: 'pz-body' },
        h('div', { class: 'tcp-steps' },
          ...P.tcpSteps.map(([stTitle, stSub], idx) => {
            const stepNum = idx + 1;
            const done = s.handshakeStep >= stepNum;
            const ready = diag.routeOk && s.handshakeStep === idx;
            return h('button', {
              class: `tcp-btn${done ? ' done' : ready ? ' ready' : ' locked'}`,
              disabled: !ready && !done,
              onclick: () => {
                if (!ready) return;
                this.cb.mutateNetwork(() => this.networkSim.advanceHandshake(stepNum));
                this.renderConsole();
              },
            },
            h('div', { class: 'tcp-top' }, h('b', {}, stTitle), h('span', {}, done ? '✓' : ready ? '▶' : '🔒')),
            h('small', {}, stSub));
          }),
        ),
        diag.connected ? h('div', { class: 'pz-status ok' }, P.sanctumDone) : '',
      );
    } else if (kind === 'cpu_sched') {
      title = CP.schedTitle;
      desc = CP.schedDesc;
      const cs = this.cpuSim.state;
      const cd = this.cpuSim.diagnose();
      const cores = ['p0', 'p1', 'p2', 'p3', 'e4', 'e5', 'e6', 'e7'];

      const coreBarGrid = h('div', { class: 'core-grid' },
        ...cores.map(cid => {
          const load = cd.coreLoads[cid] ?? 0;
          const isP = cid.startsWith('p');
          return h('div', { class: `core-cell ${isP ? 'pcore' : 'ecore'}${load >= 95 ? ' overload' : ''}` },
            h('b', {}, cid.toUpperCase()),
            h('div', { class: 'core-meter' }, h('i', { style: `height:${Math.max(8, load)}%` })),
            h('small', {}, `${load}%`),
          );
        }),
      );

      const taskRows = Object.entries(CP.tasks).map(([tKey, [tName, tHint]]) => h('div', { class: 'sched-row' },
        h('div', { class: 'sched-meta' }, h('b', {}, tName), h('small', {}, tHint)),
        h('div', { class: 'core-chips' },
          ...cores.map(cid => {
            const isP = cid.startsWith('p');
            return h('button', {
              class: `core-chip ${isP ? 'p' : 'e'}${cs.taskCores[tKey] === cid ? ' on' : ''}`,
              onclick: () => {
                this.cb.mutateCpu(() => this.cpuSim.assignTaskCore(tKey, cid));
                this.renderConsole();
              },
            }, cid.toUpperCase());
          }),
        ),
      ));

      const statusMsg = cd.schedulerOk
        ? CP.schedOk
        : cd.schedulerReason === 'vrm_unstable'
          ? this.CT.vrmShockToast
          : cd.schedulerReason === 'bg_on_pcore'
            ? CP.schedErrBg
            : cd.schedulerReason === 'heavy_on_ecore'
              ? CP.schedErrHeavy
              : CP.schedErrCollision;

      content = h('div', { class: 'pz-body' },
        coreBarGrid,
        ...taskRows,
        h('div', { class: `pz-status ${cd.schedulerOk ? 'ok' : cd.schedulerReason === 'core_collision_bottleneck' ? 'bad' : 'warn'}` }, statusMsg),
      );
    } else if (kind === 'cpu_cooler') {
      title = CP.coolerTitle;
      desc = CP.coolerDesc;
      const cs = this.cpuSim.state;
      const cd = this.cpuSim.diagnose();

      content = h('div', { class: 'pz-body' },
        h('div', { class: `therm-banner${cd.throttling ? ' hot' : ''}` },
          h('span', {}, `🌡 CPU DIE: ${cd.tempC}°C`),
          h('span', {}, `⚡ CLOCK: ${cd.ghz.toFixed(1)} GHz`),
          h('span', {}, cd.throttling ? '⚠ THERMAL THROTTLING' : '✓ BOOST UNLOCKED'),
        ),
        h('div', { class: 'pz-stack' },
          ...['off', 'silent', 'turbo'].map(mode => h('button', {
            class: `pz-row-btn${cs.coolerMode === mode ? ' on' : ''}`,
            onclick: () => {
              this.cb.mutateCpu(() => this.cpuSim.setCoolerMode(mode));
              this.renderConsole();
            },
          }, CP.coolerModes[mode])),
        ),
        h('div', { class: `pz-status ${cd.thermalOk ? 'ok' : 'warn'}` }, cd.thermalOk ? CP.coolerOk : CP.coolerWarn),
      );
    } else if (kind === 'cpu_cache') {
      title = CP.cacheTitle;
      desc = CP.cacheDesc;
      const cs = this.cpuSim.state;
      const cd = this.cpuSim.diagnose();

      const onStageClick = idx => {
        if (this.selectedPipeIdx === null) {
          this.selectedPipeIdx = idx;
          this.audio.playClick();
          this.renderConsole();
        } else if (this.selectedPipeIdx === idx) {
          this.selectedPipeIdx = null;
          this.renderConsole();
        } else {
          const a = this.selectedPipeIdx;
          this.selectedPipeIdx = null;
          this.cb.mutateCpu(() => this.cpuSim.swapPipelineStage(a, idx));
          this.renderConsole();
        }
      };

      const pipeCards = cs.pipeline.map((stKey, idx) => {
        const isMatch = PIPELINE_ORDER[idx] === stKey;
        const isSel = this.selectedPipeIdx === idx;
        return h('div', {
          class: `pipe-stage${isSel ? ' sel' : isMatch ? ' match' : ''}`,
          onclick: () => onStageClick(idx),
        },
        h('small', {}, `STAGE ${idx + 1} ${isMatch ? '✓' : ''}`),
        h('b', {}, CP.pipeNames[stKey] ?? stKey.toUpperCase()),
        h('div', { class: 'pipe-nudges' },
          idx > 0 ? h('button', {
            class: 'pipe-nudge',
            onclick: e => {
              e.stopPropagation();
              this.selectedPipeIdx = null;
              this.cb.mutateCpu(() => this.cpuSim.swapPipelineStage(idx, idx - 1));
              this.renderConsole();
            },
          }, '◀') : '',
          idx < 3 ? h('button', {
            class: 'pipe-nudge',
            onclick: e => {
              e.stopPropagation();
              this.selectedPipeIdx = null;
              this.cb.mutateCpu(() => this.cpuSim.swapPipelineStage(idx, idx + 1));
              this.renderConsole();
            },
          }, '▶') : '',
        ));
      });

      content = h('div', { class: 'pz-body' },
        h('button', {
          class: `reactor-toggle${cs.cachePrefetch ? ' on' : ''}`,
          onclick: () => {
            this.cb.mutateCpu(() => this.cpuSim.setCachePrefetch(!cs.cachePrefetch));
            this.renderConsole();
          },
        }, cs.cachePrefetch ? CP.cacheToggleOn : CP.cacheToggleOff),
        h('label', { class: 'pz-lbl' }, CP.pipeLabel),
        h('div', { class: 'pipe-grid' }, ...pipeCards),
        h('div', { class: 'trace-box' },
          h('small', {}, 'CPU THROUGHPUT TELEMETRY:'),
          h('code', {}, `${cd.ghz.toFixed(1)} GHz  ·  ${cd.ipc} IPC  ·  L3 SRAM Hit Rate: ${cd.cacheHitPct}%`),
        ),
        h('div', { class: `pz-status ${cd.pipelineOk ? 'ok' : 'warn'}` }, cd.pipelineOk ? CP.cacheOk : CP.cacheWarn),
      );
    } else if (kind === 'ram_alloc') {
      title = RP.allocTitle;
      desc = RP.allocDesc;
      const rs = this.ramSim.state;
      const rd = this.ramSim.diagnose();

      const ownersByAddr = {};
      for (const [stKey, addr] of Object.entries(rs.pointers)) {
        ownersByAddr[addr] = ownersByAddr[addr] ? `${ownersByAddr[addr]} + ${stKey}` : stKey.toUpperCase();
      }

      const heapMapGrid = h('div', { class: 'heap-map' },
        ...MEM_BLOCKS.map(blk => {
          const isBad = blk.kind !== 'free';
          const owner = ownersByAddr[blk.addr];
          return h('div', { class: `heap-blk${isBad ? ' bad' : owner ? ' used' : ''}` },
            h('code', {}, RP.blockLabels[blk.addr] ?? blk.addr),
            h('small', {}, owner ? `↳ PTR: ${owner}` : (isBad ? '—' : 'Available')),
          );
        }),
      );

      const streamRows = Object.entries(RP.streams).map(([stKey, [stName, stHint]]) => h('div', { class: 'sched-row' },
        h('div', { class: 'sched-meta' }, h('b', {}, stName), h('small', {}, stHint)),
        h('div', { class: 'core-chips' },
          ...MEM_BLOCKS.map(blk => h('button', {
            class: `core-chip ${blk.kind === 'free' ? 'e' : 'p'}${rs.pointers[stKey] === blk.addr ? ' on' : ''}`,
            onclick: () => {
              this.cb.mutateRam(() => this.ramSim.assignPointer(stKey, blk.addr));
              this.renderConsole();
            },
          }, blk.addr)),
        ),
      ));

      const statusMsg = rd.allocOk
        ? RP.allocOk
        : rd.allocReason === 'dimm_unlatched'
          ? this.RT.latchShockToast
          : rd.allocReason === 'null_pointer'
            ? RP.allocErrNull
            : rd.allocReason === 'corrupt_sector'
              ? RP.allocErrCorrupt
              : rd.allocReason === 'address_collision'
                ? RP.allocErrCollision
                : RP.allocErrSmall;

      content = h('div', { class: 'pz-body' },
        heapMapGrid,
        ...streamRows,
        h('div', { class: `pz-status ${rd.allocOk ? 'ok' : 'bad'}` }, statusMsg),
      );
    } else if (kind === 'ram_gc') {
      title = RP.gcTitle;
      desc = RP.gcDesc;
      const rs = this.ramSim.state;
      const rd = this.ramSim.diagnose();
      const sweptSet = new Set(rs.sweptLeaks);
      const markedSet = new Set(rs.markedGc);

      const usageBox = h('div', { class: `ram-usage-box${rd.oomRisk ? ' oom' : ''}` },
        h('div', { class: 'ram-usage-top' },
          h('span', {}, `DDR5 HEAP USAGE: ${rd.usedGb} / ${rd.totalGb} GB (${rd.usedPct}%)`),
          h('span', {}, rd.oomRisk ? '⚠ OUT-OF-MEMORY RISK' : '✓ CLEAN HEAP'),
        ),
        h('div', { class: 'ram-usage-bar' }, h('i', { style: `width:${rd.usedPct}%` })),
      );

      const objCards = HEAP_OBJECTS.map(obj => {
        const isSwept = sweptSet.has(obj.id);
        const isMarked = markedSet.has(obj.id);
        return h('button', {
          class: `gc-card${obj.leak ? ' leak' : ''}${isMarked ? ' marked' : ''}${isSwept ? ' swept' : ''}`,
          disabled: isSwept,
          onclick: () => {
            if (isSwept) return;
            this.cb.mutateRam(() => this.ramSim.toggleMarkGc(obj.id));
            this.renderConsole();
          },
        },
        h('div', { class: 'gc-card-top' },
          h('b', {}, `${isSwept ? '✓ ' : isMarked ? '☑ ' : '☐ '}${RP.gcObjects[obj.id]}`),
          h('code', {}, `${obj.gb} GB`),
        ),
        h('small', {}, isSwept ? 'FREED (0 GB)' : RP.gcRefBadge(obj.refs)));
      });

      const gcStatus = rd.gcOk
        ? RP.gcOk
        : rd.gcLastError === 'active_ref_protected'
          ? RP.gcErrActive
          : rd.gcLastError === 'nothing_marked'
            ? RP.gcErrNone
            : RP.gcWarnRemain(rd.remainingLeaks);

      content = h('div', { class: 'pz-body' },
        usageBox,
        h('div', { class: 'gc-grid' }, ...objCards),
        !rd.gcOk ? h('button', {
          class: 'reactor-toggle on',
          onclick: () => {
            this.cb.mutateRam(() => this.ramSim.runGarbageCollector());
            this.renderConsole();
          },
        }, RP.gcSweepBtn) : '',
        h('div', { class: `pz-status ${rd.gcOk ? 'ok' : rd.gcLastError === 'active_ref_protected' ? 'bad' : 'warn'}` }, gcStatus),
      );
    } else if (kind === 'ram_xmp') {
      title = RP.xmpTitle;
      desc = RP.xmpDesc;
      const rs = this.ramSim.state;
      const rd = this.ramSim.diagnose();

      content = h('div', { class: 'pz-body' },
        h('button', {
          class: `reactor-toggle${rs.xmpEnabled ? ' on' : ''}`,
          onclick: () => {
            this.cb.mutateRam(() => this.ramSim.setXmp(!rs.xmpEnabled));
            this.renderConsole();
          },
        }, rs.xmpEnabled ? RP.xmpToggleOn : RP.xmpToggleOff),
        h('button', {
          class: `reactor-toggle${rs.autoRefresh ? ' on' : ''}`,
          onclick: () => {
            this.cb.mutateRam(() => this.ramSim.setAutoRefresh(!rs.autoRefresh));
            this.renderConsole();
          },
        }, rs.autoRefresh ? RP.refreshToggleOn : RP.refreshToggleOff),
        h('label', { class: 'pz-lbl' }, RP.swapLabel),
        h('div', { class: 'pz-stack' },
          ...[0, 4, 8].map(gb => h('button', {
            class: `pz-row-btn${rs.swapGb === gb ? ' on' : ''}`,
            onclick: () => {
              this.cb.mutateRam(() => this.ramSim.setSwapGb(gb));
              this.renderConsole();
            },
          }, RP.swapChoices[gb])),
        ),
        h('div', { class: 'trace-box' },
          h('small', {}, 'DDR5 MEMORY CONTROLLER TELEMETRY:'),
          h('code', {}, `${rd.mts} MT/s  ·  ${rd.bandwidthGBs} GB/s  ·  ${rd.busBits}-Bit Bus  ·  Swap: ${rd.swapGb} GB`),
        ),
        h('div', { class: `pz-status ${rd.ramRestored ? 'ok' : 'warn'}` }, rd.ramRestored ? RP.xmpOk : RP.xmpWarn),
      );
    }

    const card = h('div', { class: `console-card${isWideConsole ? ' cpu-wide' : ''}`, onclick: e => e.stopPropagation() },
      h('header', { class: 'modal-head' },
        h('h2', {}, title),
        h('button', { class: 'bar-icon', onclick: () => this.closeModals() }, icon('close')),
      ),
      h('p', { class: 'pz-desc' }, desc),
      content,
      h('footer', { class: 'modal-foot' },
        h('button', { class: 'btn-primary', onclick: () => this.closeModals() }, this.T.close),
      ),
    );
    wrap.replaceChildren(card);
    wrap.onclick = () => this.closeModals();
  }

  // ------------------------------------------------------------------ Explorer Codex Modal (All 16 Artifacts Across Districts!)
  toggleCodex() {
    if (this.codexOpen) { this.closeModals(); return; }
    this.briefingNpcId = null;
    $('briefing-modal').hidden = true;
    this.activeConsole = null;
    $('console-modal').hidden = true;
    this.victoryDistrict = null;
    $('victory-modal').hidden = true;
    this.codexOpen = true;
    this.renderChrome();
    this.renderCodex();
  }

  renderCodex() {
    const wrap = $('codex-modal');
    if (!this.codexOpen) { wrap.hidden = true; return; }
    wrap.hidden = false;

    const cards = ALL_ARTIFACTS.map(art => {
      const unlocked = this.hasArtifact(art.id);
      const distBadge = art.district === 'ram' ? '03·RAM' : art.district === 'cpu' ? '02·CPU' : '01·NIC';
      return h('div', { class: `codex-card${unlocked ? ' unlocked' : ' locked'}` },
        h('div', { class: 'cx-top' },
          h('span', { class: 'cx-gem' }, unlocked ? '◆' : '◇'),
          h('b', {}, unlocked ? art.title[this.lang] : '???'),
          h('span', { class: `cx-dist ${art.district}` }, distBadge),
          h('small', {}, `+${art.xp} XP`),
        ),
        h('p', {}, unlocked ? art.body[this.lang] : this.T.codexLocked),
      );
    });

    const modal = h('div', { class: 'console-card wide', onclick: e => e.stopPropagation() },
      h('header', { class: 'modal-head' },
        h('div', {},
          h('h2', {}, this.T.codexTitle),
          h('small', { class: 'cx-sub' }, this.T.codexSub),
        ),
        h('button', { class: 'bar-icon', onclick: () => this.closeModals() }, icon('close')),
      ),
      h('div', { class: 'codex-grid' }, ...cards),
      h('footer', { class: 'modal-foot' },
        h('button', { class: 'btn-primary', onclick: () => this.closeModals() }, this.T.close),
      ),
    );
    wrap.replaceChildren(modal);
    wrap.onclick = () => this.closeModals();
  }

  openVictory(district = this.activeDistrict) {
    this.briefingNpcId = null;
    $('briefing-modal').hidden = true;
    this.activeConsole = null;
    $('console-modal').hidden = true;
    this.codexOpen = false;
    $('codex-modal').hidden = true;

    this.victoryDistrict = district === 'ram' ? 'ram' : district === 'cpu' ? 'cpu' : 'nic';
    this.renderChrome();
    this.renderVictory();
  }

  renderVictory() {
    const wrap = $('victory-modal');
    if (!this.victoryDistrict) { wrap.hidden = true; return; }
    wrap.hidden = false;

    const dKey = this.victoryDistrict;
    const baseV = this.T.victory;
    const { q: activeQ, missions: activeMissions, DT } = this.districtBundle(dKey);
    const V = dKey === 'nic' ? baseV : { ...baseV, ...DT.victory };

    const rk = QuestManager.rankForXp(this.totalXp(), this.lang);
    const artGot = this.collectedArtifactCount();
    const artTotal = ALL_ARTIFACTS.length;
    const fullArts = artGot >= artTotal;

    const nextCta = dKey === 'nic'
      ? h('button', { class: 'btn-primary', onclick: () => { this.closeModals(); this.cb.switchDistrict?.('cpu'); } }, this.CT.enterCpuBtn)
      : dKey === 'cpu'
        ? h('button', { class: 'btn-primary', onclick: () => { this.closeModals(); this.cb.switchDistrict?.('ram'); } }, this.RT.enterRamBtn)
        : '';

    const modal = h('div', { class: 'console-card victory-card', onclick: e => e.stopPropagation() },
      h('div', { class: 'vic-hero' },
        h('div', { class: 'vic-trophy' }, '🏆'),
        h('span', { class: 'vic-kicker' }, V.kicker),
        h('h1', {}, V.title),
        h('p', {}, V.sub),
      ),
      h('div', { class: 'vic-stats' },
        h('div', { class: 'vic-stat' }, h('small', {}, baseV.statRank), h('strong', {}, rk.title)),
        h('div', { class: 'vic-stat' }, h('small', {}, baseV.statXp), h('strong', { class: 'cyan' }, `${rk.xp} XP`)),
        h('div', { class: 'vic-stat' }, h('small', {}, baseV.statMissions), h('strong', { class: 'mint' }, `${activeQ.completedMissions.size} / ${activeMissions.length}`)),
        h('div', { class: 'vic-stat' },
          h('small', {}, baseV.statArtifacts),
          h('strong', { class: 'gold' }, `${artGot} / ${artTotal}`),
          fullArts ? h('em', { class: 'vic-master' }, baseV.allArtifactsBadge) : '',
        ),
      ),
      h('div', { class: 'vic-chain' },
        h('small', {}, V.chainTitle),
        h('code', {}, V.chainFlow),
      ),
      h('div', { class: 'vic-teaser' }, '⚡ ', V.nextDistrictTeaser),
      h('div', { class: 'vic-actions' },
        nextCta,
        h('button', { class: dKey === 'ram' ? 'btn-primary' : 'btn-secondary', onclick: () => this.closeModals() }, baseV.btnRoam),
        h('button', { class: 'btn-secondary', onclick: () => { this.closeModals(); this.cb.resetGame(); } }, baseV.btnReplay),
        h('button', { class: 'btn-secondary danger-btn', onclick: () => this.cb.action('quit') }, baseV.btnQuit),
      ),
    );
    wrap.replaceChildren(modal);
    wrap.onclick = () => this.closeModals();
  }

  closeModals() {
    this.briefingNpcId = null;
    this.activeConsole = null;
    this.selectedPipeIdx = null;
    this.codexOpen = false;
    this.victoryDistrict = null;
    $('briefing-modal').hidden = true;
    $('console-modal').hidden = true;
    $('codex-modal').hidden = true;
    $('victory-modal').hidden = true;
    this.cb.onModalClosed?.();
    this.renderChrome();
  }
}
