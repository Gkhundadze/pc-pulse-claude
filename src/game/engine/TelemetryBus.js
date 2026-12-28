// Telemetry Bus: Seamlessly switches between standalone Simulation Mode (default, no admin, no collector needed)
// and Live PC Pulse Link (real CPU, RAM, GPU, Temps & active Windows apps streaming from pulse-collector.exe).

const SIM_APPS = [
  { id: 'navigator', title: 'StarMap Navigator', cpu: 6 },
  { id: 'telemetry', title: 'Orbital Relay Daemon', cpu: 4 },
  { id: 'shield', title: 'Aegis Packet Guard', cpu: 3 },
  { id: 'codex', title: 'Explorer Codex Sync', cpu: 2 },
];

export class TelemetryBus {
  constructor() {
    this.live = false;
    this.clock = 0;
    this.lastLive = null;
    this.metrics = {
      source: 'sim', // 'sim' | 'live'
      cpu: 18,
      ramPct: 42,
      gpu: 24,
      cpuTemp: 46,
      gpuTemp: 41,
      pkts: 28,
      down: 48000,
      up: 14000,
      apps: SIM_APPS,
    };
  }

  ingestLive(snap) {
    this.lastLive = snap;
    this.live = true;
    Object.assign(this.metrics, {
      source: 'live',
      cpu: Math.round(snap.cpu ?? 15),
      ramPct: Math.round(snap.ramPct ?? 45),
      gpu: Math.round(snap.gpu ?? 18),
      cpuTemp: snap.cpuTemp ? Math.round(snap.cpuTemp) : 48,
      gpuTemp: snap.gpuTemp ? Math.round(snap.gpuTemp) : 42,
      pkts: snap.pkts ?? 20,
      down: snap.down ?? 0,
      up: snap.up ?? 0,
      apps: snap.apps?.length ? snap.apps : SIM_APPS,
    });
  }

  setLiveFlag(on) {
    this.live = !!on;
    if (!this.live) this.metrics.source = 'sim';
  }

  tick(dt, networkDiag) {
    this.clock += dt;
    if (this.live && this.lastLive) return this.metrics;

    // Standalone deterministic cosmic simulation telemetry (responds to how much of Network Sector is restored!)
    const t = this.clock;
    const bonus = networkDiag?.connected ? 26 : networkDiag?.routeOk ? 18 : networkDiag?.dnsOk ? 12 : networkDiag?.lanOk ? 6 : 0;
    this.metrics.source = 'sim';
    this.metrics.cpu = Math.round(16 + bonus * 0.4 + 6 * Math.sin(t * 0.7));
    this.metrics.ramPct = Math.round(38 + 4 * Math.sin(t * 0.25));
    this.metrics.gpu = Math.round(24 + 7 * Math.cos(t * 0.52));
    this.metrics.cpuTemp = Math.round(43 + this.metrics.cpu * 0.34);
    this.metrics.gpuTemp = Math.round(39 + this.metrics.gpu * 0.30);
    this.metrics.pkts = Math.round((networkDiag?.routeOk ? 84 : 16) + 12 * Math.abs(Math.sin(t * 1.1)));
    this.metrics.apps = SIM_APPS;
    return this.metrics;
  }
}
