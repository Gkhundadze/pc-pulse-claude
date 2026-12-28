'use strict';
const { app, BrowserWindow, Menu, Tray, ipcMain, nativeImage, screen, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { AcademyBridge, registerScheme } = require('./academy');

registerScheme();

const root = path.resolve(__dirname, '..', '..');
const settingsFile = path.join(app.getPath('userData'), 'frontend-world-settings.json');
const MODES = ['road', 'galaxy', 'circuit'];
const defaults = { displayId: null, seenHelp: 0, lang: 'ka', mode: 'road', chill: false, academyPath: null };

const STR = {
  ka: {
    show: 'ჩვენება', hide: 'დამალვა', screen: 'ეკრანი / პროექტორი', main: 'მთავარი',
    chill: 'ჩილ რეჟიმი (ნაკლები დატვირთვა)', anim: 'ვიზუალური სტილი',
    modes: { road: 'მაგისტრალი', galaxy: 'გალაქტიკა', circuit: 'მიკროსქემა' },
    academy: 'Frontend Academy საქაღალდის არჩევა…', quit: 'გამოსვლა',
  },
  en: {
    show: 'Show', hide: 'Hide', screen: 'Screen / Projector', main: 'main',
    chill: 'Chill mode (lighter load)', anim: 'Visual style',
    modes: { road: 'Highway', galaxy: 'Galaxy', circuit: 'Circuit' },
    academy: 'Select Frontend Academy folder…', quit: 'Quit',
  },
};
const HELP_VERSION = 1;

if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(start);

let win, tray, settings, academy, closing = false;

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
  const d = targetDisplay();
  win.setFullScreen(false);
  win.setBounds(d.bounds);
  win.setFullScreen(true);
}

function state() {
  return {
    lang: settings.lang,
    mode: MODES.includes(settings.mode) ? settings.mode : 'road',
    chill: settings.chill === true,
    seenHelp: settings.seenHelp === HELP_VERSION,
    fullscreen: win?.isFullScreen() ?? true,
    displays: screen.getAllDisplays().length,
    academy: academy ? academy.info() : { available: false, dir: null },
  };
}

function tell(channel, data) {
  if (!closing && win && !win.isDestroyed()) win.webContents.send(channel, data);
}
function pushState() {
  if (closing) return;
  tell('state', state());
  buildTray();
}

function nextDisplay() {
  const all = screen.getAllDisplays();
  const i = all.findIndex(d => d.id === targetDisplay().id);
  save({ displayId: all[(i + 1) % all.length].id });
  place();
}

const actions = {
  display: nextDisplay,
  chill: () => save({ chill: !settings.chill }),
  ...Object.fromEntries(MODES.map(m => [`mode:${m}`, () => save({ mode: m })])),
  lang: () => save({ lang: settings.lang === 'ka' ? 'en' : 'ka' }),
  helpSeen: () => save({ seenHelp: HELP_VERSION }),
  fullscreen: () => {
    if (win.isFullScreen()) {
      const b = targetDisplay().workArea;
      win.setFullScreen(false);
      win.setBounds({ x: b.x + Math.round(b.width * 0.08), y: b.y + Math.round(b.height * 0.08), width: Math.round(b.width * 0.84), height: Math.round(b.height * 0.84) });
    } else place();
    pushState();
  },
  minimize: () => win.minimize(),
  quit: () => app.quit(),
};

function buildTray() {
  if (!tray) return;
  const cur = targetDisplay().id, t = STR[settings.lang];
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: t.show, click: () => { win.show(); win.focus(); } },
    { label: t.hide, click: () => win.hide() },
    { type: 'separator' },
    {
      label: t.screen,
      submenu: screen.getAllDisplays().map((d, i) => ({
        label: `${i + 1}: ${d.size.width}×${d.size.height}${d.id === screen.getPrimaryDisplay().id ? ` (${t.main})` : ''}`,
        type: 'radio', checked: d.id === cur,
        click: () => { save({ displayId: d.id }); place(); },
      })),
    },
    { label: t.anim, submenu: MODES.map(m => ({ label: t.modes[m], type: 'radio', checked: state().mode === m, click: actions[`mode:${m}`] })) },
    { label: t.chill, type: 'checkbox', checked: settings.chill === true, click: actions.chill },
    { label: t.academy, click: async () => { await academy.pickDir(win); pushState(); } },
    { type: 'separator' },
    { label: t.quit, click: () => app.quit() },
  ]));
}

function start() {
  settings = loadSettings();
  academy = new AcademyBridge(() => settings.academyPath, dir => save({ academyPath: dir }));
  academy.install();

  const icon = nativeImage.createFromPath(path.join(root, 'assets', 'icon.png'));
  const d = targetDisplay();
  win = new BrowserWindow({
    ...d.bounds, frame: false, show: false, backgroundColor: '#060912', title: 'Frontend Pulse 3D', icon,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false },
  });
  win.once('ready-to-show', () => {
    if (process.env.PULSE_SHOTS) {
      win.setBounds({ x: d.workArea.x + 40, y: d.workArea.y + 40, width: 1440, height: 900 });
      win.showInactive();
    } else {
      win.show();
      place();
      win.focus();
    }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.on('did-fail-load', (_e, code, desc, url, isMain) => console.error('fail-load:', isMain, code, desc, url));
  win.webContents.on('console-message', e => { if (e.level === 'error' || e.level === 'warning') console.error('renderer:', e.message); });

  ipcMain.handle('init', () => ({
    state: state(),
    earth: Object.fromEntries(['day', 'night', 'bump_roughness_clouds'].map(n => [n, fs.readFileSync(path.join(root, 'assets', 'earth', `earth_${n}_4096.jpg`))])),
  }));
  ipcMain.handle('action', (_e, name) => { if (Object.hasOwn(actions, name)) actions[name](); });
  ipcMain.handle('pick-academy', async () => {
    const info = await academy.pickDir(win);
    pushState();
    return info;
  });

  win.loadFile(path.join(root, 'dist', 'index.html'));
  tray = new Tray(icon.resize({ width: 16, height: 16 }));
  tray.setToolTip('Frontend Pulse 3D');
  tray.on('click', () => (win.isVisible() ? win.hide() : win.show()));
  buildTray();

  screen.on('display-removed', () => { if (win.isFullScreen()) place(); pushState(); });
  screen.on('display-added', () => { if (win.isFullScreen()) place(); pushState(); });
  app.on('second-instance', () => { win.show(); win.focus(); });

  if (process.env.PULSE_SHOTS) require(path.join(root, 'test', 'shots.js')).run(win, app);
}

app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => { closing = true; });
