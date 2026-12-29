'use strict';
const { app, BrowserWindow, Menu, Tray, ipcMain, nativeImage, screen } = require('electron');
const { Resolver } = require('node:dns').promises;
const fs = require('node:fs');
const path = require('node:path');
const { Collector } = require('./collector');
const { Geo } = require('./geo');
const { Model } = require('./model');

const root = path.resolve(__dirname, '..', '..');
const nativeDir = app.isPackaged ? process.resourcesPath : path.join(root, 'build');
const settingsFile = path.join(app.getPath('userData'), 'digital-worlds-settings.json');
const saveFile = path.join(app.getPath('userData'), 'digital-worlds-save.json');

const defaults = { displayId: null, lang: 'ka', muted: false, livePulse: false };

const STR = {
  ka: { show: 'თამაშის ჩვენება', hide: 'დამალვა', screen: 'ეკრანი', main: 'მთავარი', live: 'PC Pulse ცოცხალი კავშირი', quit: 'გამოსვლა' },
  en: { show: 'Show Game', hide: 'Hide', screen: 'Screen', main: 'main', live: 'PC Pulse Live Link', quit: 'Quit' },
};

if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(start);

let win, tray, settings, collector = null, model = null, geo = null, liveRunning = false, closing = false;

function loadSettings() {
  try { return { ...defaults, ...JSON.parse(fs.readFileSync(settingsFile, 'utf8')) }; } catch { return { ...defaults }; }
}
function saveSettings(patch) {
  Object.assign(settings, patch);
  try { fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2)); } catch {}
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
    lang: settings.lang === 'en' ? 'en' : 'ka',
    muted: !!settings.muted,
    livePulse: liveRunning,
    shotsMode: !!process.env.PULSE_SHOTS,
    collectorAvailable: fs.existsSync(path.join(nativeDir, 'pulse-collector.exe')),
    fullscreen: win?.isFullScreen() ?? true,
    displays: screen.getAllDisplays().length,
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

function setLiveCollector(want) {
  const exe = path.join(nativeDir, 'pulse-collector.exe');
  if (want && !liveRunning) {
    if (!fs.existsSync(exe)) {
      tell('notice', settings.lang === 'en' ? 'Live collector executable not found; staying in Simulation Mode.' : 'კოლექტორი ვერ მოიძებნა — ვრჩებით სიმულაციის რეჟიმში.');
      return state();
    }
    try {
      if (!geo && fs.existsSync(path.join(nativeDir, 'geo'))) geo = new Geo(path.join(nativeDir, 'geo'));
      const names = new Resolver({ timeout: 1500, tries: 1 });
      if (!model && geo) {
        model = new Model({ geo, selfPid: process.pid, ask: () => {}, resolve: ip => names.reverse(ip) });
        model.paths.enabled = false;
      }
      if (!collector) {
        collector = new Collector(exe);
        collector.on('message', m => {
          if (m.type === 'error' || m.type === 'icon') return;
          if (model) {
            model.lang = settings.lang;
            model.ingest(m);
            if (m.type === 'tick') {
              const s = model.snapshot(m);
              tell('snapshot', {
                cpu: s.cpu.total,
                cores: s.cpu.cores,
                ramPct: Math.round((s.mem.used / Math.max(1, s.mem.total)) * 100),
                gpu: s.gpu?.util ?? 0,
                cpuTemp: s.temps?.cpu ?? null,
                gpuTemp: s.gpu?.temp ?? s.temps?.gpu ?? null,
                down: s.net.down,
                up: s.net.up,
                pkts: Math.round((s.net.pktIn ?? 0) + (s.net.pktOut ?? 0)),
                apps: s.apps.slice(0, 6).map(a => ({ id: a.id, title: a.title, cpu: a.cpu, down: a.down, up: a.up })),
              });
            }
          }
        });
        collector.on('fatal', () => { liveRunning = false; pushState(); });
      }
      collector.start();
      liveRunning = true;
      saveSettings({ livePulse: true });
    } catch {
      liveRunning = false;
    }
  } else if (!want && liveRunning) {
    try { collector?.stop(); } catch {}
    collector = null;
    liveRunning = false;
    saveSettings({ livePulse: false });
  }
  return state();
}

function nextDisplay() {
  const all = screen.getAllDisplays();
  const i = all.findIndex(d => d.id === targetDisplay().id);
  saveSettings({ displayId: all[(i + 1) % all.length].id });
  place();
}

const actions = {
  display: nextDisplay,
  lang: () => saveSettings({ lang: settings.lang === 'ka' ? 'en' : 'ka' }),
  mute: () => saveSettings({ muted: !settings.muted }),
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
  const cur = targetDisplay().id, t = STR[settings.lang === 'en' ? 'en' : 'ka'];
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: t.show, click: () => { win.show(); win.focus(); } },
    { label: t.hide, click: () => win.hide() },
    { type: 'separator' },
    { label: t.screen, submenu: screen.getAllDisplays().map((d, i) => ({
      label: `${i + 1}: ${d.size.width}×${d.size.height}${d.id === screen.getPrimaryDisplay().id ? ` (${t.main})` : ''}`,
      type: 'radio', checked: d.id === cur, click: () => { saveSettings({ displayId: d.id }); place(); },
    })) },
    { label: t.live, type: 'checkbox', checked: liveRunning, click: () => setLiveCollector(!liveRunning) },
    { type: 'separator' },
    { label: t.quit, click: () => app.quit() },
  ]));
}

function start() {
  settings = loadSettings();
  const icon = nativeImage.createFromPath(path.join(root, 'assets', 'icon.png'));
  const d = targetDisplay();
  win = new BrowserWindow({
    ...d.bounds, frame: false, show: false, backgroundColor: '#040710', title: 'PC Pulse: Digital Worlds', icon,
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
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.on('console-message', e => { if (e.level === 'error' || e.level === 'warning') console.error('renderer:', e.message); });

  ipcMain.handle('init', () => {
    let earth = null;
    try {
      earth = Object.fromEntries(['day', 'night', 'bump_roughness_clouds'].map(n => [n, fs.readFileSync(path.join(root, 'assets', 'earth', `earth_${n}_4096.jpg`))]));
    } catch {}
    return { state: state(), earth };
  });
  ipcMain.handle('action', (_e, name) => { if (Object.hasOwn(actions, name)) actions[name](); });
  ipcMain.handle('live-telemetry', (_e, on) => setLiveCollector(on));
  ipcMain.handle('save-game', (_e, data) => {
    if (process.env.PULSE_SHOTS) return true;
    try { fs.writeFileSync(saveFile, JSON.stringify(data, null, 2)); return true; } catch { return false; }
  });
  ipcMain.handle('load-game', () => {
    if (process.env.PULSE_SHOTS) return null;
    try { return JSON.parse(fs.readFileSync(saveFile, 'utf8')); } catch { return null; }
  });

  win.loadFile(path.join(root, 'dist', 'index.html'));
  tray = new Tray(icon.resize({ width: 16, height: 16 }));
  tray.setToolTip('PC Pulse: Digital Worlds');
  tray.on('click', () => (win.isVisible() ? win.hide() : (win.show(), win.focus())));
  buildTray();

  if (settings.livePulse && !process.env.PULSE_SHOTS) setLiveCollector(true);

  screen.on('display-removed', () => { if (win.isFullScreen()) place(); pushState(); });
  screen.on('display-added', () => { if (win.isFullScreen()) place(); pushState(); });
  app.on('second-instance', () => { win.show(); win.focus(); });

  if (process.env.PULSE_SHOTS) require(path.join(root, 'test', 'shots.js')).run(win, app);
}

app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => { closing = true; try { collector?.stop(); } catch {} });
