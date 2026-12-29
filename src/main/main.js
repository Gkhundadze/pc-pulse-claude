'use strict';
const { app, BrowserWindow, Menu, Tray, ipcMain, nativeImage, screen } = require('electron');
const { Resolver } = require('node:dns').promises;
const fs = require('node:fs');
const path = require('node:path');
const { Collector } = require('./collector');
const { Geo } = require('./geo');
const { Model } = require('./model');
const { Narrator } = require('./narrator');
const { Chill } = require('./chill');
const { describe, FINISHES, lidName } = require('./macs');
const { MacWindow } = require('./macWindow');
const { StressRunner } = require('./stress');
const { strings } = require('./strings');

const root = path.resolve(__dirname, '..', '..');
const nativeDir = app.isPackaged ? process.resourcesPath : path.join(root, 'build');
const settingsFile = path.join(app.getPath('userData'), 'settings.json');
const MAC = process.platform === 'darwin';
const MODES = ['road', 'galaxy', 'circuit'];
const defaults = { finish: null, lidName: null, lidShown: true, displayId: null, seenHelp: 0, lang: 'ka', mode: 'road', chill: false, trace: true };

const STR = strings(MAC);
const HELP_VERSION = 5; // bump when the help says something new

if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(start);

let win, mac, tray, settings, collector, model, narrator, geo, stress, closing = false;
let which = null, account = ''; // the description of this Mac, and the first name of the account: it goes only onto the drawn lid
let told;
let chill = new Chill();
const asked = new Promise(r => { told = r; });
const icons = new Map(); // exe path -> data URL, or null while loading

function loadSettings() {
  try { return { ...defaults, ...JSON.parse(fs.readFileSync(settingsFile, 'utf8')) }; } catch { return { ...defaults }; }
}
function save(patch) {
  Object.assign(settings, patch);
  fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2));
  pushState();
}

function targetDisplay() {
  const all = screen.getAllDisplays(), primary = screen.getPrimaryDisplay();
  return all.find(d => d.id === settings.displayId) ?? primary;
}

function place() {
  if (mac) { mac.go('full'); return; }
  const d = targetDisplay();
  win.setFullScreen(false);
  win.setBounds(d.bounds);
  win.setFullScreen(true);
}

// Chosen by hand, else what the computer says, else the first one of its colours, and then the app asks.
function macState() {
  const m = which ?? describe(null), chosen = FINISHES.includes(settings.finish) ? settings.finish : null;
  return { mac: m, finish: chosen ?? m.finish ?? m.finishes[0], askFinish: !!which && !chosen && !m.finish && m.finishes.length > 1, lidShown: settings.lidShown !== false, lidName: lidName(settings.lidName) || account };
}
function state() {
  return {
    platform: process.platform, lang: settings.lang, ...(MAC ? macState() : {}), mode: MODES.includes(settings.mode) ? settings.mode : 'road', chill: chill.on, chillAuto: chill.auto, trace: settings.trace !== false, seenHelp: settings.seenHelp === HELP_VERSION, exact: collector.exactState, fullscreen: win?.isFullScreen() ?? true,
    autostart: app.getLoginItemSettings().openAtLogin, displays: screen.getAllDisplays().length,
  };
}
// The helper's last messages can arrive when the window is already gone.
function tell(channel, data) {
  if (!closing && win && !win.isDestroyed()) win.webContents.send(channel, data);
}
function pushState() {
  if (closing) return;
  tell('state', state());
  buildTray();
  if (MAC) buildMenu();
}

function nextDisplay() {
  const all = screen.getAllDisplays();
  const i = all.findIndex(d => d.id === targetDisplay().id);
  save({ displayId: all[(i + 1) % all.length].id });
  place();
}

const actions = {
  exact: () => (collector.exactState === 'on' ? collector.stopExact() : collector.startExact()),
  display: nextDisplay,
  chill: () => { const keep = chill.toggle(); if (keep === null) pushState(); else save({ chill: keep }); },
  ...Object.fromEntries(MODES.map(m => [`mode:${m}`, () => save({ mode: m })])),
  ...Object.fromEntries(FINISHES.map(f => [`finish:${f}`, () => save({ finish: f })])), // the colour of the Mac
  lidName: v => save({ lidName: lidName(v) || null }), // an empty one brings back the name of the account
  lidShown: () => save({ lidShown: settings.lidShown === false }),
  lang: () => { save({ lang: settings.lang === 'ka' ? 'en' : 'ka' }); model.lang = settings.lang; },
  helpSeen: () => save({ seenHelp: HELP_VERSION }),
  fullscreen: () => {
    if (mac) { mac.go(mac.goal === 'full' ? 'window' : 'full'); return; }
    if (win.isFullScreen()) {
      const b = targetDisplay().workArea;
      win.setFullScreen(false);
      win.setBounds({ x: b.x + Math.round(b.width * 0.12), y: b.y + Math.round(b.height * 0.1), width: Math.round(b.width * 0.76), height: Math.round(b.height * 0.8) });
    } else place();
    pushState();
  },
  minimize: () => (mac ? mac.go('min') : win.minimize()),
  quit: () => app.quit(),
};

function show() {
  if (mac) { mac.back(); return; }
  win.show();
  win.focus();
}

// The menu at the top of the screen, which only a Mac has.
function buildMenu() {
  const t = STR[settings.lang], m = t.mac;
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'PC Pulse', submenu: [
      { label: m.about, role: 'about' }, { type: 'separator' },
      { label: m.hideApp, role: 'hide' }, { label: m.others, role: 'hideOthers' }, { label: m.all, role: 'unhide' }, { type: 'separator' },
      { id: 'quit', label: m.quitApp, accelerator: 'Cmd+Q', click: () => app.quit() },
    ] },
    { label: m.view, submenu: [
      ...MODES.map(x => ({ label: t.modes[x], type: 'radio', checked: state().mode === x, click: actions[`mode:${x}`] })), { type: 'separator' },
      { label: t.chill, type: 'checkbox', checked: state().chill, click: actions.chill },
      { label: m.finish, visible: state().mac.finishes.length > 1, submenu: state().mac.finishes.map(f => ({ label: m.finishes[f], type: 'radio', checked: state().finish === f, click: actions[`finish:${f}`] })) },
      { label: m.lidShown, type: 'checkbox', checked: settings.lidShown !== false, click: actions.lidShown },
      { label: m.lang, click: actions.lang }, { type: 'separator' },
      { id: 'full', label: m.full, accelerator: 'Ctrl+Cmd+F', click: actions.fullscreen },
    ] },
    { label: m.window, submenu: [
      { id: 'close', label: m.close, accelerator: 'Cmd+W', click: () => mac.go('hidden') },
      { id: 'min', label: m.min, accelerator: 'Cmd+M', click: actions.minimize },
    ] },
  ]));
}

function buildTray() {
  if (!tray) return;
  const cur = targetDisplay().id, t = STR[settings.lang];
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: t.show, click: show },
    { label: t.hide, click: () => (mac ? mac.go('hidden') : win.hide()) },
    { type: 'separator' },
    { label: t.screen, submenu: screen.getAllDisplays().map((d, i) => ({ label: `${i + 1}: ${d.size.width}×${d.size.height}${d.id === screen.getPrimaryDisplay().id ? ` (${t.main})` : ''}`, type: 'radio', checked: d.id === cur, click: () => { save({ displayId: d.id }); place(); } })) },
    ...(MAC ? [] : [{ label: t.exact, type: 'checkbox', checked: collector.exactState === 'on', enabled: collector.exactState !== 'starting', click: actions.exact }]),
    { label: t.anim, submenu: MODES.map(m => ({ label: t.modes[m], type: 'radio', checked: state().mode === m, click: actions[`mode:${m}`] })) },
    { label: t.chill, type: 'checkbox', checked: state().chill, click: actions.chill },
    { label: t.trace, type: 'checkbox', checked: settings.trace !== false, click: () => { save({ trace: settings.trace === false }); model.paths.enabled = settings.trace; } },
    { label: t.boot, type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, enabled: app.isPackaged, click: i => { app.setLoginItemSettings({ openAtLogin: i.checked }); pushState(); } },
    { type: 'separator' },
    { label: t.quit, click: () => app.quit() },
  ]));
}

function onMessage(m) {
  if (m.type === 'icon') {
    if (!m.png) return;
    icons.set(m.path, `data:image/png;base64,${m.png}`);
    tell('icon', { path: m.path, url: icons.get(m.path) });
    return;
  }
  if (m.type === 'error') { console.error('collector:', m.where, m.message); return; }
  if (MAC && m.type === 'static') {
    account = lidName(m.account);
    delete m.account; delete m.housing;
    which = describe(m);
    told();
    if (tray) pushState();
  }
  model.ingest(m);
  if (m.type !== 'tick') return;
  if (MAC && chill.plug(m.battery)) pushState();
  const s = model.snapshot(m);
  if (which && s.energy?.source === 'magsafe' && !which.magsafe) s.energy.source = which.battery ? 'usb1' : 'mains';
  if (which) s.fans = m.fans ?? null;
  s.stress = stress ? stress.status() : { active: false, kind: null };
  s.story = narrator.story(s, (cc, lang) => geo.countryName(cc, lang));
  s.health = narrator.health(s);
  s.notes = narrator.notes(s);
  delete s.groups; delete s.left;
  for (const a of s.apps) { delete a.name; delete a.about; }
  for (const a of s.apps) if (a.path && !icons.has(a.path)) { icons.set(a.path, null); collector.requestIcon(a.path); }
  if (!win.isDestroyed() && win.isVisible()) tell('snapshot', s);
}

function start() {
  settings = loadSettings();
  chill = new Chill(settings.chill === true);
  geo = new Geo(path.join(nativeDir, 'geo'));
  const names = new Resolver({ timeout: 1500, tries: 2 }); // routers carry their city in their names
  model = new Model({ geo, selfPid: process.pid, mac: MAC, ask: ip => collector.requestTrace(ip), resolve: ip => names.reverse(ip) });
  model.paths.enabled = settings.trace !== false;
  model.lang = settings.lang;
  model.region = app.getLocaleCountryCode() || null;
  narrator = new Narrator();
  stress = new StressRunner(st => tell('stress', st), MAC ? path.join(nativeDir, 'pulse-collector') : null);
  collector = new Collector(path.join(nativeDir, MAC ? 'pulse-collector' : 'pulse-collector.exe'));
  collector.on('message', onMessage);
  collector.on('exact-state', pushState);
  collector.on('exact-error', text => tell('notice', STR[settings.lang].errors[text.split(':')[0]] + (text.split(':')[1] ?? '')));
  collector.on('fatal', text => tell('notice', `${STR[settings.lang].errors.fatal} ${text}`));

  const icon = nativeImage.createFromPath(path.join(root, 'assets', 'icon.png'));
  const d = targetDisplay();
  win = new BrowserWindow({
    ...d.bounds, frame: false, show: false, backgroundColor: '#060912', title: 'PC Pulse', icon,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: true },
  });
  if (MAC) {
    mac = new MacWindow(win, targetDisplay, pushState);
    win.on('close', e => { if (!closing) { e.preventDefault(); mac.go('hidden'); } }); // only Cmd+Q ends the app
    if (!app.isPackaged) app.dock.setIcon(icon); // the ready-made app brings its own
  }
  win.once('ready-to-show', () => {
    if (process.env.PULSE_SHOTS) {
      win.setBounds({ x: d.workArea.x + 40, y: d.workArea.y + 40, width: 1440, height: 900 });
      win.showInactive();
    } else if (mac) {
      mac.go('full');
    } else {
      win.show();
      place();
      win.focus();
    }
  });
  if (MAC) win.webContents.session.setPermissionRequestHandler((_w, _what, answer) => answer(false)); // no microphone, camera or anything else is ever needed
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.on('console-message', e => { if (e.level === 'error' || e.level === 'warning') console.error('renderer:', e.message); });

  // the scene is built for one Mac, so the window waits for its description, but not for long
  ipcMain.handle('init', async () => { if (MAC) await Promise.race([asked, new Promise(r => setTimeout(r, 4000))]); return {
    state: state(), icons: [...icons].filter(([, u]) => u).map(([p, url]) => ({ path: p, url })),
    earth: Object.fromEntries(['day', 'night', 'bump_roughness_clouds'].map(n => [n, fs.readFileSync(path.join(root, 'assets', 'earth', `earth_${n}_4096.jpg`))])),
  }; });
  ipcMain.handle('action', (_e, name, value) => { if (Object.hasOwn(actions, name)) actions[name](name === 'lidName' ? value : undefined); });
  ipcMain.handle('stress', (_e, kind) => (kind ? stress.start(kind) : (stress.stop(), stress.status())));

  win.loadFile(path.join(root, 'dist', 'index.html'));
  tray = new Tray(icon.resize({ width: 16, height: 16 }));
  tray.setToolTip('PC Pulse');
  // on a Mac a click already opens the menu of the icon
  if (!MAC) tray.on('click', () => (win.isVisible() ? win.hide() : win.showInactive()));
  buildTray();
  if (MAC) buildMenu();

  screen.on('display-removed', () => { if (win.isFullScreen()) place(); pushState(); });
  screen.on('display-added', () => { if (win.isFullScreen()) place(); pushState(); });
  app.on('second-instance', show);
  app.on('activate', () => { if (mac?.away) show(); }); // a click on the icon in the Dock
  collector.start();

  if (process.env.PULSE_SHOTS) require(path.join(root, 'test', 'shots.js')).run(win, app);
}

app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => { closing = true; stress?.stop(false); collector?.stop(); });
