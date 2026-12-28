// Persistent Save/Load Store supporting Electron IPC disk saves + browser localStorage fallback.

const LS_KEY = 'pc_pulse_digital_worlds_save_v1';

export class SaveStore {
  constructor(bridge = null) {
    this.bridge = bridge; // window.pulse if running in Electron
  }

  async load() {
    if (this.bridge?.loadGame) {
      try {
        const d = await this.bridge.loadGame();
        if (d) return d;
      } catch {}
    }
    if (typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(LS_KEY);
        if (raw) return JSON.parse(raw);
      } catch {}
    }
    return null;
  }

  async save(payload) {
    const data = { version: 1, savedAt: Date.now(), ...payload };
    if (typeof localStorage !== 'undefined') {
      try { localStorage.setItem(LS_KEY, JSON.stringify(data)); } catch {}
    }
    if (this.bridge?.saveGame) {
      try { await this.bridge.saveGame(data); } catch {}
    }
    return data;
  }

  async clear() {
    if (typeof localStorage !== 'undefined') {
      try { localStorage.removeItem(LS_KEY); } catch {}
    }
    if (this.bridge?.saveGame) {
      try { await this.bridge.saveGame(null); } catch {}
    }
  }
}
