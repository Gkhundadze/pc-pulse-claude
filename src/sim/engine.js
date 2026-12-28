import { getWorld } from '../data/worlds.js';
import { SCENARIOS, WHAT_IF } from '../data/scenarios.js';

const HISTORY = 90;

// Deterministic, pauseable, steppable architectural simulation engine with instant-feedback What-If experiments.
export class SimEngine {
  constructor() {
    this.worldId = 'macro';
    this.depth = 'core'; // 'core' | 'pro'
    this.playing = true;
    this.speed = 1;
    this.whatIf = new Set();
    this.scenarioId = null;
    this.stepIndex = 0;
    this.stepTime = 0;
    this.sampleAcc = 0;
    this.metricsNow = {};
    this.history = {};
    this.setWorld('macro');
  }

  world() {
    return getWorld(this.worldId);
  }

  scenarios() {
    const all = SCENARIOS[this.worldId] ?? [];
    return this.depth === 'pro' ? all : all.filter(s => !s.pro);
  }

  whatIfs() {
    return WHAT_IF[this.worldId] ?? [];
  }

  scenario() {
    const list = this.scenarios();
    return list.find(s => s.id === this.scenarioId) ?? list[0] ?? null;
  }

  setDepth(depth) {
    if (depth !== 'core' && depth !== 'pro') return;
    this.depth = depth;
    const list = this.scenarios();
    if (!list.some(s => s.id === this.scenarioId)) {
      this.scenarioId = list[0]?.id ?? null;
      this.stepIndex = 0;
      this.stepTime = 0;
    }
  }

  setWorld(worldId) {
    const w = getWorld(worldId);
    this.worldId = w.id;
    this.whatIf.clear();
    const list = this.scenarios();
    this.scenarioId = list[0]?.id ?? null;
    this.stepIndex = 0;
    this.stepTime = 0;
    this.sampleAcc = 0;
    this.metricsNow = {};
    this.history = {};
    for (const m of w.metrics) {
      this.metricsNow[m.id] = m.base;
      this.history[m.id] = Array(20).fill(m.base);
    }
  }

  setScenario(id) {
    const list = this.scenarios();
    const found = list.find(s => s.id === id);
    if (!found) return;
    this.scenarioId = found.id;
    this.stepIndex = 0;
    this.stepTime = 0;
    this.playing = true;
  }

  togglePlay() { this.playing = !this.playing; }
  play() { this.playing = true; }
  pause() { this.playing = false; }
  setSpeed(s) { this.speed = Math.max(0.25, Math.min(2, Number(s) || 1)); }

  goToStep(i) {
    const sc = this.scenario();
    if (!sc?.steps.length) return;
    this.stepIndex = ((i % sc.steps.length) + sc.steps.length) % sc.steps.length;
    this.stepTime = 0;
  }
  nextStep() { this.goToStep(this.stepIndex + 1); }
  prevStep() { this.goToStep(this.stepIndex - 1); }
  reset() {
    this.whatIf.clear();
    this.stepIndex = 0;
    this.stepTime = 0;
    this.playing = true;
  }

  // Toggling a What-If ON immediately jumps to the scenario/step where that experiment manifests,
  // and returns the primary affected node ID so the 3D camera can highlight the reaction right away!
  toggleWhatIf(flagId) {
    if (this.whatIf.has(flagId)) {
      this.whatIf.delete(flagId);
      return null;
    }
    this.whatIf.add(flagId);

    const cur = this.scenario();
    if (cur && !cur.steps[this.stepIndex]?.whatIfHooks?.[flagId]) {
      const idx = cur.steps.findIndex(st => st.whatIfHooks?.[flagId]);
      if (idx >= 0) {
        this.stepIndex = idx;
        this.stepTime = 0;
      } else {
        // Check if another visible scenario in this world demonstrates this flag directly
        for (const sc of this.scenarios()) {
          const sIdx = sc.steps.findIndex(st => st.whatIfHooks?.[flagId]);
          if (sIdx >= 0) {
            this.scenarioId = sc.id;
            this.stepIndex = sIdx;
            this.stepTime = 0;
            break;
          }
        }
      }
    }
    const ev = this.evaluate();
    return [...ev.errorNodes][0] ?? [...ev.blockedNodes][0] ?? ev.step?.focus ?? null;
  }

  clearWhatIfs() {
    this.whatIf.clear();
    this.stepTime = 0;
  }

  // Look up a hook for flagId on the current step, or fallback to any step in the current scenario so effect persists!
  findHook(sc, step, flag) {
    if (step?.whatIfHooks?.[flag]) return step.whatIfHooks[flag];
    for (const st of sc?.steps ?? []) {
      if (st.whatIfHooks?.[flag]) return st.whatIfHooks[flag];
    }
    return null;
  }

  evaluate() {
    const w = this.world(), sc = this.scenario();
    const steps = sc?.steps ?? [];
    const step = steps[this.stepIndex] ?? null;
    let narration = step?.narration ?? w.summary;
    let flows = step?.flows ? step.flows.map(f => ({ ...f })) : [];
    const activeNodes = { ...(step?.activeNodes ?? {}) };
    const blockedNodes = new Set();
    const errorNodes = new Set();
    const targetMetrics = {};
    for (const m of w.metrics) targetMetrics[m.id] = step?.metrics?.[m.id] ?? m.base;
    let speedMult = 1;
    let isModified = false;
    const wfCatalog = new Map((WHAT_IF[w.id] ?? []).map(x => [x.id, x]));
    const activeWhatIfDefs = [];

    for (const flag of this.whatIf) {
      const def = wfCatalog.get(flag);
      if (def) activeWhatIfDefs.push(def);
      const hook = this.findHook(sc, step, flag);
      if (!hook) {
        if (def) { isModified = true; narration = def.desc; }
        continue;
      }
      isModified = true;
      if (hook.narration) narration = hook.narration;
      if (hook.flows && step?.whatIfHooks?.[flag]) flows = hook.flows.map(f => ({ ...f }));
      if (hook.activeNodes) Object.assign(activeNodes, hook.activeNodes);
      for (const id of hook.blockedNodes ?? []) blockedNodes.add(id);
      for (const id of hook.errorNodes ?? []) errorNodes.add(id);
      if (hook.metricsDelta) Object.assign(targetMetrics, hook.metricsDelta);
      if (hook.speedMult) speedMult *= hook.speedMult;
    }

    const duration = Math.max(1.4, (step?.duration ?? 3) / speedMult);
    return {
      world: w,
      scenario: sc,
      step,
      stepIndex: this.stepIndex,
      stepCount: steps.length,
      stepProgress: Math.min(1, this.stepTime / duration),
      duration,
      playing: this.playing,
      speed: this.speed,
      speedMult,
      depth: this.depth,
      whatIf: [...this.whatIf],
      activeWhatIfDefs,
      narration,
      flows,
      activeNodes,
      blockedNodes,
      errorNodes,
      targetMetrics,
      isModified,
    };
  }

  tick(realDt) {
    const ev = this.evaluate();
    const simDt = this.playing ? realDt * this.speed * ev.speedMult : 0;
    if (this.playing && ev.stepCount > 0) {
      this.stepTime += realDt * this.speed;
      if (this.stepTime >= ev.duration) {
        this.stepTime = 0;
        this.stepIndex = (this.stepIndex + 1) % ev.stepCount;
      }
    }

    const ease = Math.min(1, realDt * 4.5);
    const metrics = ev.world.metrics.map(m => {
      const target = ev.targetMetrics[m.id] ?? m.base;
      const prev = this.metricsNow[m.id] ?? target;
      const next = prev + (target - prev) * ease;
      this.metricsNow[m.id] = next;
      const bad = (m.warn !== undefined && next >= m.warn) || (m.warnBelow !== undefined && next <= m.warnBelow);
      return { ...m, value: next, status: bad ? 'bad' : 'ok', history: this.history[m.id] };
    });

    this.sampleAcc += realDt;
    if (this.sampleAcc >= 0.25) {
      this.sampleAcc = 0;
      for (const m of ev.world.metrics) {
        const arr = this.history[m.id];
        arr.push(this.metricsNow[m.id]);
        if (arr.length > HISTORY) arr.shift();
      }
    }

    return { ...ev, simDt, metrics };
  }
}
