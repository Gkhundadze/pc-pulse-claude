// True deterministic CPU Architecture Simulator driving District 02: CPU Socket Citadel on the Motherboard!
// Simulates:
//   1. VRM 7-Phase Power Delivery (Vcore droop & voltage ripple until all phases engaged)
//   2. Multi-Core Task Scheduler across 4 Performance Cores (P0..P3) & 4 Efficiency Cores (E4..E7)
//      (detects Single-Thread 100% Core-0 bottleneck vs balanced parallel throughput!)
//   3. Thermal Dissipation & Thermal Throttling (98°C throttles clock to 2.1 GHz until PWM Cooler Turbine runs!)
//   4. L3 SRAM Cache Prefetcher + 4-Stage Instruction Pipeline (FETCH -> DECODE -> EXECUTE -> WRITEBACK)

export const PIPELINE_ORDER = ['fetch', 'decode', 'execute', 'writeback'];

export class CpuSim {
  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      vrmBalanced: false, // Fault 1: Only 2/7 VRM phases active -> Vcore unstable, arcs across VRM canyon
      // Fault 2: All 4 heavy & background tasks pinned onto Core 0 (P0 = 100% bottleneck, Cores 1..7 = 0% idle!)
      taskCores: {
        ui: 'p0',      // Latency-critical UI thread -> best on P-Core (p0..p3)
        physics: 'p0', // Heavy 3D math -> best on a separate P-Core
        encode: 'p0',  // Parallel media worker -> best on a separate P-Core
        bg: 'p0',      // Background indexer -> best on E-Core (e4..e7) or its own core
      },
      coolerMode: 'off',     // Fault 3: 'off' (98°C thermal throttling!) | 'silent' (84°C) | 'turbo' (54°C, 5.2 GHz boost!)
      cachePrefetch: false,  // Fault 4A: L3 SRAM Cache bypassed (92% RAM stall!)
      pipeline: ['decode', 'fetch', 'writeback', 'execute'], // Fault 4B: Scrambled instruction pipeline stages!
    };
  }

  serialize() {
    return JSON.parse(JSON.stringify(this.state));
  }

  hydrate(saved) {
    if (!saved || typeof saved !== 'object') return;
    if (typeof saved.vrmBalanced === 'boolean') this.state.vrmBalanced = saved.vrmBalanced;
    if (saved.taskCores) this.state.taskCores = { ...this.state.taskCores, ...saved.taskCores };
    if (saved.coolerMode) this.state.coolerMode = saved.coolerMode;
    if (typeof saved.cachePrefetch === 'boolean') this.state.cachePrefetch = saved.cachePrefetch;
    if (Array.isArray(saved.pipeline) && saved.pipeline.length === 4) this.state.pipeline = [...saved.pipeline];
  }

  toggleVrm(force) {
    this.state.vrmBalanced = force !== undefined ? !!force : !this.state.vrmBalanced;
    return this.diagnose();
  }

  assignTaskCore(taskId, coreId) {
    if (Object.hasOwn(this.state.taskCores, taskId)) {
      this.state.taskCores[taskId] = coreId;
    }
    return this.diagnose();
  }

  setCoolerMode(mode) {
    if (['off', 'silent', 'turbo'].includes(mode)) {
      this.state.coolerMode = mode;
    }
    return this.diagnose();
  }

  setCachePrefetch(on) {
    this.state.cachePrefetch = !!on;
    return this.diagnose();
  }

  // Swaps or sets a stage in the 4-stage instruction pipeline
  swapPipelineStage(idxA, idxB) {
    const p = this.state.pipeline;
    if (idxA >= 0 && idxA < 4 && idxB >= 0 && idxB < 4) {
      [p[idxA], p[idxB]] = [p[idxB], p[idxA]];
    }
    return this.diagnose();
  }

  setPipelineOrder(arr) {
    if (Array.isArray(arr) && arr.length === 4) this.state.pipeline = [...arr];
    return this.diagnose();
  }

  diagnose() {
    const s = this.state;

    // 1. VRM Power stability
    const vrmOk = !!s.vrmBalanced;

    // 2. Per-core utilization across 8 cores: p0, p1, p2, p3, e4, e5, e6, e7
    const coreLoads = { p0: 0, p1: 0, p2: 0, p3: 0, e4: 0, e5: 0, e6: 0, e7: 0 };
    const weights = { ui: 56, physics: 68, encode: 62, bg: 34 };
    for (const [task, core] of Object.entries(s.taskCores)) {
      const isECore = core.startsWith('e');
      // Putting heavy P-core tasks onto compact E-cores saturates them near 100%!
      const mult = isECore && task !== 'bg' ? 1.72 : 1.0;
      if (Object.hasOwn(coreLoads, core)) {
        coreLoads[core] = Math.min(100, coreLoads[core] + Math.round(weights[task] * mult));
      }
    }

    const usedCores = new Set(Object.values(s.taskCores));
    const maxCoreLoad = Math.max(...Object.values(coreLoads));
    const bgOnECore = s.taskCores.bg.startsWith('e');
    const heavyOnPCores = ['ui', 'physics', 'encode'].every(t => s.taskCores[t].startsWith('p'));
    // Scheduler is optimal when all 4 tasks sit on distinct cores, heavy tasks use P-cores, and bg uses an E-core!
    const schedulerOk = vrmOk && usedCores.size === 4 && heavyOnPCores && bgOnECore && maxCoreLoad <= 85;
    const schedulerReason = !vrmOk
      ? 'vrm_unstable'
      : usedCores.size < 4
        ? 'core_collision_bottleneck'
        : !heavyOnPCores
          ? 'heavy_on_ecore'
          : !bgOnECore
            ? 'bg_on_pcore'
            : null;

    // 3. Thermals & Clock Frequency (GHz)
    // Parallel 8-core execution generates heat; without turbo PWM cooling, die hits 98°C and throttles!
    const baseTemp = !vrmOk ? 62 : !schedulerOk ? 78 : 98;
    const tempC = s.coolerMode === 'turbo'
      ? (schedulerOk ? 56 : 48)
      : s.coolerMode === 'silent'
        ? (schedulerOk ? 83 : 68)
        : baseTemp;
    const throttling = tempC >= 82;
    const thermalOk = schedulerOk && s.coolerMode === 'turbo' && !throttling;

    // 4. L3 Cache & 4-Stage Instruction Pipeline (FETCH -> DECODE -> EXECUTE -> WRITEBACK)
    const pipelineExact = PIPELINE_ORDER.every((st, i) => s.pipeline[i] === st);
    const cacheHitPct = s.cachePrefetch ? 97 : 14;
    const pipelineOk = thermalOk && s.cachePrefetch && pipelineExact;

    const ghz = !vrmOk ? 1.8 : throttling ? 2.1 : pipelineOk ? 5.2 : 4.6;
    const ipc = pipelineExact ? (s.cachePrefetch ? 4.2 : 1.9) : 0.8;

    return {
      vrmOk,
      coreLoads,
      schedulerOk,
      schedulerReason,
      tempC,
      throttling,
      thermalOk,
      cachePrefetch: s.cachePrefetch,
      cacheHitPct,
      pipelineExact,
      pipelineOk,
      cpuRestored: pipelineOk,
      ghz,
      ipc,
      bridges: {
        socket_ramp: vrmOk,        // VRM stabilization powers up Socket Access Ramp & Updraft!
        heatpipe_walk: schedulerOk, // Multi-core load unlocks Copper Heatpipe Sky-Walk to Cooler!
        cache_bridge: thermalOk,    // Cooling CPU below throttling unlocks L3 Cache SRAM Bridge!
      },
    };
  }
}
