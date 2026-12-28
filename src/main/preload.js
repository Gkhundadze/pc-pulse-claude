'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pulse', {
  init: () => ipcRenderer.invoke('init'),
  on: (channel, fn) => {
    if (!['snapshot', 'state', 'notice'].includes(channel)) throw new Error(`unknown channel ${channel}`);
    ipcRenderer.on(channel, (_e, data) => fn(data));
  },
  action: (name, value) => ipcRenderer.invoke('action', name, value),
  saveGame: data => ipcRenderer.invoke('save-game', data),
  loadGame: () => ipcRenderer.invoke('load-game'),
  setLiveTelemetry: on => ipcRenderer.invoke('live-telemetry', !!on),
});
