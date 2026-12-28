import { findNode, getWorld } from '../data/worlds.js';
import { SimEngine } from '../sim/engine.js';
import { Hud } from './hud.js';
import { LANG, T, setLang } from './i18n.js';
import { LessonDrawer } from './lessonDrawer.js';
import { Stage } from './scene/stage.js';
import { SearchPalette } from './search.js';

const pulse = window.pulse;
const $ = id => document.getElementById(id);

async function main() {
  const init = await pulse.init();
  setLang(init.state.lang);
  await Promise.all(['400', '500', '600'].flatMap(w => [
    document.fonts.load(`${w} 20px FiraGO`, 'ა'),
    document.fonts.load(`${w} 20px FiraGO`, 'a1'),
  ]));

  let state = init.state;
  const worldEl = $('world');
  const stage = new Stage($('scene'), worldEl);
  const sim = new SimEngine();

  stage.loadEarth(init.earth).catch(e => console.error('earth textures:', e.message));

  // Smooth Zoom-Through-Clouds World Entry (swaps HUD & scene seamlessly at midpoint cloud veil!)
  const enterWorld = (worldId, fromNodeId = null, afterSelectId = null) => {
    if (sim.worldId === worldId && !stage.portal) {
      if (afterSelectId) hud.select(afterSelectId);
      return;
    }
    const portalFrom = fromNodeId ? stage.worldMgr.anchor(fromNodeId).clone() : null;
    const nextW = getWorld(worldId);
    stage.enterWorld(nextW, portalFrom, {
      isExit: false,
      onSwap: () => {
        sim.setWorld(worldId);
        hud.onWorldChanged(afterSelectId);
      },
    });
  };

  const exitWorld = () => {
    const parent = sim.world().parent;
    if (!parent) { hud.select(null); stage.home(); return; }
    const childId = sim.worldId;
    const nextW = getWorld(parent);
    const portalNode = nextW.nodes.find(n => n.enterWorld === childId);
    stage.enterWorld(nextW, null, {
      isExit: true,
      onSwap: () => {
        sim.setWorld(parent);
        // Highlight the parent portal node in the HUD without launching a conflicting camera jump!
        hud.onWorldChanged(portalNode ? portalNode.id : null);
      },
    });
  };

  const drawer = new LessonDrawer($('drawer'), {
    onPickAcademy: async () => {
      const info = await pulse.pickAcademy();
      drawer.setAvailable(info?.available);
    },
  });
  drawer.setAvailable(state.academy?.available);

  const search = new SearchPalette($('search'), {
    onSelectWorld: wid => enterWorld(wid),
    onSelectNode: (wid, nid) => {
      if (sim.worldId !== wid) enterWorld(wid, null, nid);
      else hud.select(nid);
    },
    onSelectScenario: (wid, scId) => {
      if (sim.worldId !== wid) {
        const nextW = getWorld(wid);
        stage.enterWorld(nextW, null, {
          onSwap: () => {
            sim.setWorld(wid);
            sim.setScenario(scId);
            hud.onWorldChanged();
          },
        });
      } else {
        sim.setScenario(scId);
        hud.renderLeft();
        hud.renderConsoleChrome();
        hud.renderSide();
      }
    },
    onOpenLesson: (file, hash) => drawer.openLesson(file, hash),
    onOpenProject: file => drawer.openProject(file),
  });

  const hud = new Hud(stage, sim, {
    action: name => pulse.action(name),
    enterWorld,
    exitWorld,
    openSearch: () => search.open(),
    openLesson: (file, hash) => drawer.openLesson(file, hash),
    openProject: file => drawer.openProject(file),
    setDepth: d => {
      sim.setDepth(d);
      hud.renderCrumb();
      hud.renderLeft();
      hud.renderConsoleChrome();
      hud.renderSide();
      hud.hello(...(d === 'pro' ? T.proToast : T.coreToast));
    },
    step: dir => {
      if (dir > 0) sim.nextStep(); else sim.prevStep();
      const focus = sim.scenario()?.steps[sim.stepIndex]?.focus;
      if (focus) stage.focusNode(focus);
      hud.renderSide();
    },
  });

  stage.setMode(state.mode);
  stage.morph = 1;
  stage.setChill(state.chill);
  stage.enterWorld(sim.world());
  hud.setState(state);
  hud.onWorldChanged();
  if (!state.seenHelp) hud.help();

  const resize = () => { hud.insets(); stage.resize(innerWidth, innerHeight); };
  addEventListener('resize', resize);
  resize();

  pulse.on('state', st => {
    state = st;
    stage.setMode(st.mode);
    stage.setChill(st.chill);
    drawer.setAvailable(st.academy?.available);
    drawer.refreshStrings();
    hud.setState(st);
  });
  pulse.on('notice', text => hud.notice(text));

  // ---- pointer interaction: single click focuses, double click dives smoothly through clouds!
  let idle, down = null, lastClick = { id: null, at: 0 };
  const wake = () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.add('idle'), 4500); };
  wake();
  addEventListener('pointermove', wake);

  const target = e => {
    const tag = e.target.closest?.('[data-sel]')?.dataset.sel;
    if (!tag) return stage.pick(e.clientX, e.clientY);
    const i = tag.indexOf(':');
    return { type: tag.slice(0, i), id: tag.slice(i + 1) };
  };

  worldEl.addEventListener('pointerdown', e => {
    down = { x: e.clientX, y: e.clientY, button: e.button, hit: target(e) };
    hud.tip();
  });

  worldEl.addEventListener('pointermove', e => {
    if (e.buttons) {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) { down.moved = true; worldEl.className = 'drag'; }
      return;
    }
    const p = target(e);
    stage.worldMgr.hovered = p?.type === 'node' ? p.id : null;
    if (p?.boardPart) stage.laptop.setHighlight(p.boardPart);
    else if (p?.type === 'bit') stage.laptop.setHighlight(p.id.replace(/^line-/, ''));
    else if (!hud.selId && !hud.specialSel) stage.laptop.setHighlight(null);

    worldEl.className = p ? 'point' : '';
    if (p?.type === 'node') {
      const def = findNode(sim.worldId, p.id);
      if (def) hud.tip(e.clientX, e.clientY, def.title[LANG], def.enterWorld ? T.doubleClickHint : T.clickInspect);
    } else if (p?.type === 'space' && T.spaceObjects[p.id]) {
      hud.tip(e.clientX, e.clientY, T.spaceObjects[p.id][0], T.clickInspect);
    } else if (p?.type === 'bit' && T.bits[p.id]) {
      hud.tip(e.clientX, e.clientY, ...T.bits[p.id]);
    } else {
      hud.tip();
    }
  });

  addEventListener('pointerup', () => {
    if (down && !down.moved && down.button === 0 && !stage.portal) {
      const h = down.hit;
      if (h?.type === 'node') {
        const def = findNode(sim.worldId, h.id);
        const now = performance.now();
        if (def?.enterWorld && lastClick.id === h.id && now - lastClick.at < 420) {
          lastClick = { id: null, at: 0 };
          enterWorld(def.enterWorld, h.id);
        } else {
          lastClick = { id: h.id, at: now };
          hud.select(h.id);
          if (h.boardPart) stage.laptop.setHighlight(h.boardPart);
        }
      } else if (h?.type === 'space') {
        hud.selectSpecial('space', h.id);
      } else if (h?.type === 'bit') {
        hud.selectSpecial('bit', h.id);
      }
    }
    down = null;
    worldEl.className = '';
  });

  worldEl.addEventListener('pointerleave', () => { stage.worldMgr.hovered = null; hud.tip(); });
  worldEl.addEventListener('contextmenu', e => e.preventDefault());

  // ---- keyboard shortcuts
  const MOVE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE']);
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); search.isOpen() ? search.close() : search.open(); return; }
    if (search.isOpen()) return;
    if (e.key === 'Escape') {
      if (drawer.isOpen()) { drawer.close(); return; }
      if (!$('help').hidden) { $('help').hidden = true; pulse.action('helpSeen'); return; }
      if (hud.selId || hud.specialSel) { hud.select(null); stage.home(); return; }
      if (sim.world().parent) { exitWorld(); return; }
      stage.home();
      return;
    }
    if (drawer.isOpen()) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;

    if (e.key === '/') { e.preventDefault(); search.open(); }
    else if (MOVE.has(e.code)) { stage.keys.add(e.code); e.preventDefault(); }
    else if (e.code === 'Space') { e.preventDefault(); sim.togglePlay(); hud.updateTransportUI(); }
    else if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); sim.nextStep(); hud.renderSide(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); sim.prevStep(); hud.renderSide(); }
    else if (e.key === 'Backspace') { e.preventDefault(); exitWorld(); }
    else if (e.key === 'Enter' && hud.selId) {
      const def = findNode(sim.worldId, hud.selId);
      if (def?.enterWorld) { e.preventDefault(); enterWorld(def.enterWorld, def.id); }
    }
    else if (e.key === 'F11') { e.preventDefault(); pulse.action('fullscreen'); }
    else if (e.code === 'KeyH') hud.togglePanels();
    else if (e.code === 'KeyC') pulse.action('chill');
    else if (e.code === 'KeyP') {
      const next = sim.depth === 'core' ? 'pro' : 'core';
      sim.setDepth(next);
      hud.renderCrumb(); hud.renderLeft(); hud.renderConsoleChrome(); hud.renderSide();
      hud.hello(...(next === 'pro' ? T.proToast : T.coreToast));
    }
    else if (/^(Digit|Numpad)[123]$/.test(e.code)) pulse.action(`mode:${Object.keys(T.modes)[e.code.at(-1) - 1]}`);
  });
  addEventListener('keyup', e => stage.keys.delete(e.code));
  addEventListener('blur', () => stage.keys.clear());

  let prev = performance.now(), slow = 0, meter = { n: 0, at: prev, cost: 0 };
  const loop = now => {
    requestAnimationFrame(loop);
    const cap = state.chill ? 30 : 60, dt = now - prev;
    if (dt < 800 / cap) return;
    prev = now;
    const a = performance.now();
    const stepDt = Math.min(0.1, dt / 1000);
    const frameSim = sim.tick(stepDt);
    const cpuVal = frameSim.metrics[0]?.value ?? 24;
    stage.frame(stepDt, frameSim, hud.selId, [T.load, T.screen(cpuVal)]);
    hud.updateSim(frameSim);
    hud.frameLabels(frameSim);
    meter.cost += performance.now() - a;
    meter.n++;
    if (now - meter.at > 2000) {
      const fps = meter.n / (now - meter.at) * 1000;
      window.pulseDebug.fps = Math.round(fps);
      window.pulseDebug.cost = +(meter.cost / meter.n).toFixed(2);
      slow = fps < cap * 0.75 && now - meter.at < 3000 ? slow + 1 : 0;
      if (slow >= 3 && stage.quality > 0.6) { stage.quality -= 0.15; slow = 0; resize(); }
      meter = { n: 0, at: now, cost: 0 };
    }
  };

  // Helper for automated screenshot testing & instant transition skipping when needed
  const enterWorldInstant = (worldId, selId = null) => {
    sim.setWorld(worldId);
    stage.portal = null;
    stage.world = null;
    stage.enterWorld(sim.world());
    hud.onWorldChanged(selId);
  };

  window.pulseDebug = { stage, sim, hud, drawer, search, enterWorld, enterWorldInstant, exitWorld, getWorld };
  requestAnimationFrame(loop);
}

main().catch(e => {
  console.error(e.stack);
  document.body.innerHTML = `<div style="padding:3rem;color:#f1f7fb;font-family:sans-serif"><h1>${T.failed}</h1><pre>${e.message}</pre></div>`;
});
