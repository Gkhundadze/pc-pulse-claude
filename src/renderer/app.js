import { Frames } from './frames.js';
import { Gestures } from './gestures.js';
import { Hud } from './hud.js';
import { MAC, T, setLang, setPlatform } from './i18n.js';
import { dress } from './palette.js';
import { Relief } from './relief.js';
import { Stage } from './scene/stage.js';

const pulse = window.pulse;
const $ = id => document.getElementById(id);

async function main() {
  const init = await pulse.init();
  setPlatform(init.state.platform, init.state.mac);
  setLang(init.state.lang);
  await Promise.all(['400', '500', '600'].flatMap(w => [document.fonts.load(`${w} 20px FiraGO`, 'ა'), document.fonts.load(`${w} 20px FiraGO`, 'a1')]));
  let frames = null, state = init.state, selected = null, spot = null, last = null, eco = false;
  const relief = new Relief();
  const calm = () => stage.setChill(state.chill || eco);
  const world = $('world'), stage = new Stage($('scene'), world, init.state.mac);
  const hud = new Hud(
    stage,
    (name, value) => pulse.action(name, value),
    sel => { selected = sel?.type === 'app' ? sel.id : null; stage.focus(sel); },
    id => { spot = id; stage.orbs.hovered = id; },
    async kind => {
      const st = await pulse.stress(kind);
      hud.setStress(st);
    },
  );
  stage.load(init.earth).catch(e => console.error('earth textures:', e.message));

  const addIcon = ({ path, url }) => {
    hud.icons.set(path, url);
    stage.orbs.addImage(path, url);
    stage.laptop.setIconImage(path, url);
  };
  init.icons.forEach(addIcon);
  const dressMac = st => { if (MAC) { stage.setFinish(st.finish); stage.setName(st.lidShown ? st.lidName : ''); } };
  stage.setMode(state.mode); dressMac(state); stage.morph = 1;
  calm();
  hud.setState(state);
  const greet = () => { if (!state.seenHelp) hud.help(); };
  if (state.askFinish) hud.askFinish(greet); else greet();

  const resize = () => { hud.insets(); stage.resize(innerWidth, innerHeight); if (last) for (const m of Object.values(hud.m)) hud.drawMetric(m); };
  addEventListener('resize', resize);
  resize();

  pulse.on('icon', addIcon);
  pulse.on('state', st => { state = st; stage.setMode(st.mode); dressMac(st); calm(); hud.setState(st); });
  pulse.on('notice', text => hud.notice(text));
  pulse.on('stress', st => hud.setStress(st));
  const show = (s, news = s.story) => {
    last = s;
    dress(s.apps);
    stage.set(s, [T.load, T.screen(s.cpu.total)]);
    hud.set(news === s.story ? s : { ...s, story: news });
    eco = relief.tick(s.gpu?.util ?? 0, performance.now(), stage.gpuStress.active);
    calm();
  };
  pulse.on('snapshot', s => {
    if (window.pulseDebug.patch) s = window.pulseDebug.patch(s);
    if (!frames?.keep(s)) show(s);
  });

  // ---- pointer: a drag moves the camera, a click without a drag chooses any part, micro-chip, satellite, or app
  let idle, down = null;
  const wake = () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.add('idle'), 3500); };
  wake();
  addEventListener('pointermove', wake);
  const target = e => {
    const tag = e.target.closest?.('[data-sel]')?.dataset.sel;
    if (!tag) return stage.pick(e.clientX, e.clientY);
    const i = tag.indexOf(':');
    return { type: tag.slice(0, i), id: tag.slice(i + 1) };
  };
  world.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, button: e.button, hit: target(e) }; hud.tip(); });
  world.addEventListener('pointermove', e => {
    if (e.buttons) { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) { down.moved = true; world.className = 'drag'; } return; }
    const p = target(e), app = p?.type === 'app' && last?.apps.find(a => a.id === p.id);
    stage.orbs.hovered = p?.type === 'app' ? p.id : null;
    if (!hud.sel) {
      const hoverChip = p?.type === 'part' ? p.id : p?.type === 'bit' ? p.id.replace(/^line-/, '') : null;
      stage.laptop.setHighlight(hoverChip);
    }
    world.className = p && p.type !== 'star' ? 'point' : '';
    if (app) hud.tip(e.clientX, e.clientY, app.what, T.more);
    else if (p?.type === 'star') hud.tip(e.clientX, e.clientY, p.name, T.pid(p.pid));
    else if (p?.type === 'node') { const n = hud.nodes.get(p.id); if (n) hud.tip(e.clientX, e.clientY, T.roles[n.role][0], [n.org, hud.placeOf(n)].filter(Boolean).join(', ')); }
    else if (p?.type === 'space') { const sp = T.spaceObjects[p.id]; if (sp) hud.tip(e.clientX, e.clientY, sp[0], T.more); }
    else if (p?.type === 'globe') hud.tip(e.clientX, e.clientY, T.internet, T.all);
    else if (p?.type === 'bit') hud.tip(e.clientX, e.clientY, ...(T.bits[p.id] ?? [p.id, '']));
    else if (p?.type === 'part') hud.tip(e.clientX, e.clientY, T.parts[p.id][0], T.more);
    else hud.tip();
  });
  addEventListener('pointerup', () => {
    if (down && !down.moved && down.button === 0) {
      const h = down.hit;
      if (h && h.type !== 'star') hud.select(h);
    }
    down = null;
    world.className = '';
  });
  world.addEventListener('pointerleave', () => {
    stage.orbs.hovered = null;
    if (!hud.sel) stage.laptop.setHighlight(null);
    hud.tip();
  });
  if (MAC) { // before the camera controls see it: they know only the wheel and the pinch, and zoom with both
    const gestures = new Gestures();
    world.addEventListener('wheel', e => {
      const want = gestures.of(e, performance.now());
      if (want === 'zoom') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      hud.tip();
      if (gestures.share) stage.swipe(e.deltaX * gestures.share, e.deltaY * gestures.share, want === 'slide');
    }, { capture: true, passive: false });
  }
  world.addEventListener('contextmenu', e => e.preventDefault());

  // ---- keyboard
  const MOVE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.target.tagName === 'INPUT') return;
    if (MOVE.has(e.code)) { stage.keys.add(e.code); e.preventDefault(); }
    else if (e.key === 'Escape') { if (!$('help').hidden) $('help').click(); else { hud.select(null); stage.home(); } }
    else if (e.key === 'F11') { e.preventDefault(); pulse.action('fullscreen'); }
    else if (e.code === 'KeyH') hud.togglePanels();
    else if (e.code === 'KeyC') pulse.action('chill');
    else if (/^(Digit|Numpad)[123]$/.test(e.code)) pulse.action(`mode:${Object.keys(T.modes)[e.code.at(-1) - 1]}`);
    else if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.dataset.sel) { e.preventDefault(); hud.select(target({ target: document.activeElement })); }
  });
  addEventListener('keyup', e => stage.keys.delete(e.code));
  addEventListener('blur', () => stage.keys.clear());

  // ---- frames
  // Nobody has touched the app for a while: the same picture with half the frames, which is the largest saving there is.
  const ALONE = 20000;
  let touched = performance.now();
  for (const e of ['pointermove', 'pointerdown', 'wheel', 'keydown', 'focus']) addEventListener(e, () => { touched = performance.now(); }, { capture: true, passive: true });
  let prev = performance.now(), slow = 0, meter = { n: 0, at: prev, cost: 0 };
  const loop = now => {
    const cap = eco || state.chill ? 30 : MAC && !stage.flight && now - touched > ALONE ? 30 : 60, dt = now - prev;
    if (dt < 800 / cap) return;
    prev = now;
    const a = performance.now();
    stage.frame(Math.min(0.1, dt / 1000), selected ?? spot);
    hud.frame();
    meter.cost += performance.now() - a;
    meter.n++;
    if (now - meter.at > 2000) {
      const fps = meter.n / (now - meter.at) * 1000;
      window.pulseDebug.fps = Math.round(fps);
      window.pulseDebug.cost = +(meter.cost / meter.n).toFixed(2);
      slow = !stage.gpuStress.active && fps < cap * 0.75 && now - meter.at < 3000 ? slow + 1 : 0;
      if (slow >= 3 && stage.quality > 0.6) { stage.quality -= 0.15; slow = 0; resize(); }
      meter = { n: 0, at: now, cost: 0 };
    }
  };
  window.pulseDebug = { stage, hud, pulse, patch: null };
  // back in sight: the charts get what they missed, the scene only the present
  frames = new Frames(document, loop, { back: list => { prev = performance.now(); meter = { n: 0, at: prev, cost: 0 }; hud.catchUp(list.slice(0, -1)); show({ ...list.at(-1), story: [] }, list.flatMap(s => s.story)); } });
  window.pulseDebug.frames = frames;
}

main().catch(e => { console.error(e.stack); $('h-title').textContent = T.failed; $('h-text').textContent = e.message; });
