'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pulse', {
  init: () => ipcRenderer.invoke('init'),
  on: (channel, fn) => {
    if (!['snapshot', 'icon', 'state', 'notice', 'stress'].includes(channel)) throw new Error(`unknown channel ${channel}`);
    ipcRenderer.on(channel, (_e, data) => fn(data));
  },
  action: (name, value) => ipcRenderer.invoke('action', name, value),
  stress: kind => ipcRenderer.invoke('stress', kind),
});
