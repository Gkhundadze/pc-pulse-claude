'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pulse', {
  init: () => ipcRenderer.invoke('init'),
  on: (channel, fn) => {
    if (!['state', 'notice'].includes(channel)) throw new Error(`unknown channel ${channel}`);
    ipcRenderer.on(channel, (_e, data) => fn(data));
  },
  action: (name, value) => ipcRenderer.invoke('action', name, value),
  pickAcademy: () => ipcRenderer.invoke('pick-academy'),
});
