import { h, icon } from '../../renderer/format.js';
import { CAMERA_MODES } from '../engine/CameraRig.js';
import { GATEWAY_IP, ORIGIN_IP, SANCTUM_DOMAIN, SANCTUM_IP } from '../sim/NetworkSim.js';
import { ARTIFACTS, MISSIONS, NPCS, UI_TEXT } from '../worlds/network-sector/missions.js';
import { STATIONS } from '../worlds/network-sector/SectorBuilder.js';

const $ = id => document.getElementById(id);

export class GameHud {
  constructor({ cameraRig, networkSim, questMgr, audio, callbacks }) {
    this.cameraRig = cameraRig;
    this.networkSim = networkSim;
    this.questMgr = questMgr;
    this.audio = audio;
    this.cb = callbacks;

    this.lang = 'ka';
    this.muted = false;
    this.livePulse = false;
    this.briefingNpcId = null; // null = closed, or 'aria' | 'hop' | 'echo' | 'overview'
    this.activeConsole = null;
    this.codexOpen = false;
    this.victoryOpen = false;
    this.stationMarkers = new Map();

    this.buildStationMarkers();
    this.renderChrome();
  }

  get T() { return UI_TEXT[this.lang] ?? UI_TEXT.ka; }

  isModalOpen() {
    return !!(this.briefingNpcId || this.activeConsole || this.codexOpen || this.victoryOpen);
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
      if (this.victoryOpen) this.renderVictory();
    }
  }

  buildStationMarkers() {
    const box = $('world-markers');
    box.replaceChildren();
    this.stationMarkers.clear();
    for (const st of Object.values(STATIONS)) {
      const el = h('div', { class: 'st-marker gone', style: `--st:${st.color}` }, h('b', {}, st.title));
      box.append(el);
      this.stationMarkers.set(st.id, { el, st });
    }
  }

  renderChrome() {
    const T = this.T;
    const rk = this.questMgr.rank(this.lang);
    const curM = this.questMgr.currentMission();
    const allDone = this.questMgr.allCompleted();
    const artCount = `${this.questMgr.collectedArtifacts.size}/${ARTIFACTS.length}`;

    this.fuelFill = h('i', {});
    this.telemLine = h('small', { class: 'telem-line' }, '');

    // Clicking the Mission Card opens the full-screen single-view Mission Briefing Modal!
    const missionBlock = allDone
      ? h('button', { class: 'mission-card done', onclick: () => this.openVictory() },
          h('div', { class: 'mc-tag' }, '🏆 ', T.finaleBtn),
          h('h2', {}, T.allDoneTitle),
          h('p', {}, T.allDoneSub),
        )
      : h('button', { class: 'mission-card', onclick: () => this.openBriefing('overview') },
          h('div', { class: 'mc-tag' }, icon('compass'), ' ', T.missionTag, ` (${this.questMgr.completedMissions.size + 1}/${MISSIONS.length})`),
          h('h2', {}, curM.title[this.lang]),
          h('p', {}, curM.objective[this.lang]),
        );

    $('hud-left').replaceChildren(
      h('div', { class: 'explorer-card' },
        h('div', { class: 'ex-head' },
          h('div', {},
            h('span', { class: 'sector-kicker' }, T.sectorName),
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
      onclick: () => { this.audio.playVictory(); this.openVictory(); },
    }, T.finaleBtn) : null;

    $('hud-bar').replaceChildren(camGroup, ...(finaleBtn ? [finaleBtn] : []), briefBtn, liveBtn, warpBtn, codexBtn, resetBtn, muteBtn, langBtn, fullBtn, minBtn, quitBtn);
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
      p3.project(camera);
      const onScreen = p3.z < 1 && Math.abs(p3.x) < 0.94 && Math.abs(p3.y) < 0.90 && (this.cameraRig.mode !== 'chase' || dist > 10);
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
    this.openBriefing('overview');
  }

  openBriefing(npcIdOrOverview = 'overview') {
    this.activeConsole = null;
    $('console-modal').hidden = true;
    this.codexOpen = false;
    $('codex-modal').hidden = true;

    this.briefingNpcId = npcIdOrOverview;
    if (NPCS[npcIdOrOverview]) this.questMgr.recordNpcTalk(npcIdOrOverview);
    this.audio.playClick();
    this.renderChrome();
    this.renderBriefing();
  }

  renderBriefing() {
    const wrap = $('briefing-modal');
    if (!this.briefingNpcId) { wrap.hidden = true; return; }
    wrap.hidden = false;

    const npc = NPCS[this.briefingNpcId] ?? NPCS.aria;
    const curM = this.questMgr.currentMission();

    const missionRows = MISSIONS.map(m => {
      const done = this.questMgr.completedMissions.has(m.id);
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
            h('span', { class: 'sector-kicker' }, this.T.sectorName),
            h('h2', {}, npc.name[this.lang]),
          ),
        ),
        h('button', { class: 'bar-icon', onclick: () => this.closeModals() }, icon('close')),
      ),
      h('div', { class: 'br-grid' },
        h('div', { class: 'br-story' },
          h('p', { class: 'br-lead' }, npc.summary[this.lang]),
          h('div', { class: 'br-note' }, this.T.briefingDistrictNote),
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

  // ------------------------------------------------------------------ Hologram Puzzle Consoles
  openConsole(kind) {
    this.briefingNpcId = null;
    $('briefing-modal').hidden = true;
    this.codexOpen = false;
    $('codex-modal').hidden = true;

    this.activeConsole = kind;
    this.audio.playClick();
    this.renderConsole();
  }

  renderConsole() {
    const wrap = $('console-modal');
    const kind = this.activeConsole;
    if (!kind) { wrap.hidden = true; return; }
    wrap.hidden = false;

    const P = this.T.puzzles;
    const s = this.networkSim.state;
    const diag = this.networkSim.diagnose();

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
    }

    const card = h('div', { class: 'console-card', onclick: e => e.stopPropagation() },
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

  // ------------------------------------------------------------------ Explorer Codex Modal
  toggleCodex() {
    if (this.codexOpen) { this.closeModals(); return; }
    this.briefingNpcId = null;
    $('briefing-modal').hidden = true;
    this.activeConsole = null;
    $('console-modal').hidden = true;
    this.codexOpen = true;
    this.renderChrome();
    this.renderCodex();
  }

  renderCodex() {
    const wrap = $('codex-modal');
    if (!this.codexOpen) { wrap.hidden = true; return; }
    wrap.hidden = false;

    const cards = ARTIFACTS.map(art => {
      const unlocked = this.questMgr.collectedArtifacts.has(art.id);
      return h('div', { class: `codex-card${unlocked ? ' unlocked' : ' locked'}` },
        h('div', { class: 'cx-top' },
          h('span', { class: 'cx-gem' }, unlocked ? '◆' : '◇'),
          h('b', {}, unlocked ? art.title[this.lang] : '???'),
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

  openVictory() {
    this.briefingNpcId = null;
    $('briefing-modal').hidden = true;
    this.activeConsole = null;
    $('console-modal').hidden = true;
    this.codexOpen = false;
    $('codex-modal').hidden = true;

    this.victoryOpen = true;
    this.renderChrome();
    this.renderVictory();
  }

  renderVictory() {
    const wrap = $('victory-modal');
    if (!this.victoryOpen) { wrap.hidden = true; return; }
    wrap.hidden = false;

    const V = this.T.victory;
    const rk = this.questMgr.rank(this.lang);
    const artGot = this.questMgr.collectedArtifacts.size;
    const artTotal = ARTIFACTS.length;
    const fullArts = artGot >= artTotal;

    const modal = h('div', { class: 'console-card victory-card', onclick: e => e.stopPropagation() },
      h('div', { class: 'vic-hero' },
        h('div', { class: 'vic-trophy' }, '🏆'),
        h('span', { class: 'vic-kicker' }, V.kicker),
        h('h1', {}, V.title),
        h('p', {}, V.sub),
      ),
      h('div', { class: 'vic-stats' },
        h('div', { class: 'vic-stat' }, h('small', {}, V.statRank), h('strong', {}, rk.title)),
        h('div', { class: 'vic-stat' }, h('small', {}, V.statXp), h('strong', { class: 'cyan' }, `${rk.xp} XP`)),
        h('div', { class: 'vic-stat' }, h('small', {}, V.statMissions), h('strong', { class: 'mint' }, `${this.questMgr.completedMissions.size} / ${MISSIONS.length}`)),
        h('div', { class: 'vic-stat' },
          h('small', {}, V.statArtifacts),
          h('strong', { class: 'gold' }, `${artGot} / ${artTotal}`),
          fullArts ? h('em', { class: 'vic-master' }, V.allArtifactsBadge) : '',
        ),
      ),
      h('div', { class: 'vic-chain' },
        h('small', {}, V.chainTitle),
        h('code', {}, V.chainFlow),
      ),
      h('div', { class: 'vic-teaser' }, '⚡ ', V.nextDistrictTeaser),
      h('div', { class: 'vic-actions' },
        h('button', { class: 'btn-primary', onclick: () => this.closeModals() }, V.btnRoam),
        h('button', { class: 'btn-secondary', onclick: () => { this.closeModals(); this.cb.resetGame(); } }, V.btnReplay),
        h('button', { class: 'btn-secondary danger-btn', onclick: () => this.cb.action('quit') }, V.btnQuit),
      ),
    );
    wrap.replaceChildren(modal);
    wrap.onclick = () => this.closeModals();
  }

  closeModals() {
    this.briefingNpcId = null;
    this.activeConsole = null;
    this.codexOpen = false;
    this.victoryOpen = false;
    $('briefing-modal').hidden = true;
    $('console-modal').hidden = true;
    $('codex-modal').hidden = true;
    $('victory-modal').hidden = true;
    this.cb.onModalClosed?.();
    this.renderChrome();
  }
}
