// True deterministic DRAM / Memory Architecture Simulator driving District 03: DDR5 RAM Monolith Canyon!
// Simulates:
//   1. Dual-Channel DDR5 DIMM Slot Latching (A2 + B2 128-bit bus vs Single-Channel 64-bit + Capacitor Discharge)
//   2. Hexadecimal Heap Address & Pointer Allocation (NULL 0x0000, Corrupt ECC block, Address Collision, Buffer Overflow)
//   3. Memory Leak Crisis & Mark-and-Sweep Garbage Collector (0-Ref Orphan Leaks vs Active Root-Referenced Objects)
//   4. DDR5-6400 XMP/EXPO Profile, 64ms Volatile Capacitor Auto-Refresh & Emergency NVMe Swap Pagefile

export const MEM_BLOCKS = [
  { addr: '0x0000', kind: 'reserved', mb: 128 },
  { addr: '0x1A00', kind: 'free',     mb: 1024 },
  { addr: '0x2B00', kind: 'corrupt',  mb: 512 },
  { addr: '0x3C00', kind: 'free',     mb: 512 },
  { addr: '0x4D00', kind: 'free',     mb: 256 },
  { addr: '0x5E00', kind: 'free',     mb: 512 },
];

export const STREAM_REQS = {
  world: 512,
  textures: 512,
  audio: 256,
};

export const HEAP_OBJECTS = [
  { id: 'app_core',      refs: 4, gb: 2.2, leak: false },
  { id: 'leak_events',   refs: 0, gb: 5.8, leak: true },
  { id: 'net_buffers',   refs: 2, gb: 1.6, leak: false },
  { id: 'leak_textures', refs: 0, gb: 6.9, leak: true },
  { id: 'player_state',  refs: 3, gb: 1.6, leak: false },
  { id: 'leak_dom',      refs: 0, gb: 4.9, leak: true },
];

export const TOTAL_RAM_GB = 24.0;

export class RamSim {
  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      dimmLatched: false, // Fault 1: DIMM B2 unlatched -> Single-Channel 64-bit & capacitor discharge surges
      // Fault 2: Dangling / NULL / Corrupt pointers -> lost data streams!
      pointers: {
        world: '0x0000',    // NULL pointer! Needs >= 512 MB free block
        textures: '0x2B00', // Pointing into corrupted DRAM sector! Needs >= 512 MB free block
        audio: '0x0000',    // NULL & colliding! Needs >= 256 MB free block
      },
      // Fault 3: 3 detached 0-ref Memory Leaks filling 23.0 / 24.0 GB (96% RAM!)
      markedGc: [],
      sweptLeaks: [],
      gcLastError: null,
      // Fault 4: Stuck at JEDEC 3200 MT/s, volatile auto-refresh desynced, 0 GB emergency swap
      xmpEnabled: false,
      autoRefresh: false,
      swapGb: 0,
    };
  }

  serialize() {
    return JSON.parse(JSON.stringify(this.state));
  }

  hydrate(saved) {
    if (!saved || typeof saved !== 'object') return;
    if (typeof saved.dimmLatched === 'boolean') this.state.dimmLatched = saved.dimmLatched;
    if (saved.pointers) this.state.pointers = { ...this.state.pointers, ...saved.pointers };
    if (Array.isArray(saved.markedGc)) this.state.markedGc = [...saved.markedGc];
    if (Array.isArray(saved.sweptLeaks)) this.state.sweptLeaks = [...saved.sweptLeaks];
    if (typeof saved.xmpEnabled === 'boolean') this.state.xmpEnabled = saved.xmpEnabled;
    if (typeof saved.autoRefresh === 'boolean') this.state.autoRefresh = saved.autoRefresh;
    if (typeof saved.swapGb === 'number') this.state.swapGb = saved.swapGb;
  }

  toggleDimmLatch(force) {
    this.state.dimmLatched = force !== undefined ? !!force : !this.state.dimmLatched;
    return this.diagnose();
  }

  assignPointer(streamId, addr) {
    if (Object.hasOwn(this.state.pointers, streamId) && MEM_BLOCKS.some(b => b.addr === addr)) {
      this.state.pointers[streamId] = addr;
    }
    return this.diagnose();
  }

  toggleMarkGc(objId) {
    if (this.state.sweptLeaks.includes(objId)) return this.diagnose();
    this.state.gcLastError = null;
    const idx = this.state.markedGc.indexOf(objId);
    if (idx >= 0) this.state.markedGc.splice(idx, 1);
    else this.state.markedGc.push(objId);
    return this.diagnose();
  }

  runGarbageCollector() {
    const marked = this.state.markedGc;
    if (!marked.length) {
      this.state.gcLastError = 'nothing_marked';
      return this.diagnose();
    }
    // Check if any marked object still has active root references (refs > 0)!
    const hasActiveRef = marked.some(id => {
      const def = HEAP_OBJECTS.find(o => o.id === id);
      return def && def.refs > 0;
    });
    if (hasActiveRef) {
      this.state.gcLastError = 'active_ref_protected';
      return this.diagnose();
    }
    for (const id of marked) {
      if (!this.state.sweptLeaks.includes(id)) this.state.sweptLeaks.push(id);
    }
    this.state.markedGc = [];
    this.state.gcLastError = null;
    return this.diagnose();
  }

  setXmp(on) {
    this.state.xmpEnabled = !!on;
    return this.diagnose();
  }

  setAutoRefresh(on) {
    this.state.autoRefresh = !!on;
    return this.diagnose();
  }

  setSwapGb(gb) {
    if ([0, 4, 8].includes(gb)) this.state.swapGb = gb;
    return this.diagnose();
  }

  diagnose() {
    const s = this.state;

    // 1. Dual-Channel DIMM Latch
    const dualChannelOk = !!s.dimmLatched;
    const busBits = dualChannelOk ? 128 : 64;

    // 2. Heap Pointer Allocation
    const blockByAddr = Object.fromEntries(MEM_BLOCKS.map(b => [b.addr, b]));
    const vals = Object.values(s.pointers);
    let allocReason = null;
    if (!dualChannelOk) {
      allocReason = 'dimm_unlatched';
    } else if (vals.includes('0x0000')) {
      allocReason = 'null_pointer';
    } else if (vals.some(a => blockByAddr[a]?.kind === 'corrupt')) {
      allocReason = 'corrupt_sector';
    } else if (new Set(vals).size < vals.length) {
      allocReason = 'address_collision';
    } else {
      for (const [st, reqMb] of Object.entries(STREAM_REQS)) {
        const blk = blockByAddr[s.pointers[st]];
        if (!blk || blk.kind !== 'free' || blk.mb < reqMb) {
          allocReason = 'block_too_small';
          break;
        }
      }
    }
    const allocOk = dualChannelOk && allocReason === null;

    // 3. Memory Leak & Garbage Collection
    const swept = new Set(s.sweptLeaks);
    let usedGb = 0;
    let remainingLeaks = 0;
    for (const obj of HEAP_OBJECTS) {
      if (swept.has(obj.id)) continue;
      usedGb += obj.gb;
      if (obj.leak) remainingLeaks++;
    }
    usedGb = Math.round(usedGb * 10) / 10;
    const usedPct = Math.min(100, Math.round((usedGb / TOTAL_RAM_GB) * 100));
    const oomRisk = remainingLeaks > 0;
    const gcOk = allocOk && remainingLeaks === 0;

    // 4. DDR5-6400 XMP, 64ms Auto-Refresh & Emergency Swap
    const mts = !dualChannelOk ? 2400 : s.xmpEnabled ? 6400 : 3200;
    const bandwidthGBs = !dualChannelOk ? 19.2 : s.xmpEnabled ? 102.4 : 51.2;
    const ramRestored = gcOk && s.xmpEnabled && s.autoRefresh && s.swapGb >= 8;

    return {
      dualChannelOk,
      busBits,
      allocOk,
      allocReason,
      usedGb,
      totalGb: TOTAL_RAM_GB,
      usedPct,
      remainingLeaks,
      oomRisk,
      gcLastError: s.gcLastError,
      gcOk,
      xmpEnabled: s.xmpEnabled,
      autoRefresh: s.autoRefresh,
      swapGb: s.swapGb,
      mts,
      bandwidthGBs,
      ramRestored,
      bridges: {
        heap_ramp: dualChannelOk,
        gc_bridge: allocOk,
        swap_bridge: gcOk,
      },
    };
  }
}
