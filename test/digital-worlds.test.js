import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PhysicsWorld } from '../src/game/engine/Physics.js';
import { QuestManager } from '../src/game/engine/QuestManager.js';
import { CpuSim, PIPELINE_ORDER } from '../src/game/sim/CpuSim.js';
import { GATEWAY_IP, NetworkSim, SANCTUM_IP } from '../src/game/sim/NetworkSim.js';
import { RamSim } from '../src/game/sim/RamSim.js';
import { CPU_ARTIFACTS, CPU_MISSIONS, CPU_NPCS, CPU_UI_TEXT } from '../src/game/worlds/cpu-citadel/cpuMissions.js';
import { ARTIFACTS, MISSIONS, NPCS, UI_TEXT } from '../src/game/worlds/network-sector/missions.js';
import { RAM_ARTIFACTS, RAM_MISSIONS, RAM_NPCS, RAM_UI_TEXT } from '../src/game/worlds/ram-canyon/ramMissions.js';

test('NetworkSim enforces LAN IP conflict, H5007NL Surge Isolation, Gateway, DNS, TTL loops, and TCP Handshake', () => {
  const sim = new NetworkSim();

  // 1. Initial LAN IP conflict on U12 LAN Controller IC
  let d = sim.diagnose();
  assert.equal(d.lanOk, false);
  assert.equal(d.bridges.rj45_router, false);

  d = sim.setAuxDockIp('192.168.1.24');
  assert.equal(d.lanOk, true);
  // RJ-45 exit still blocked until H5007NL Magnetics Surge Filter is engaged!
  assert.equal(d.boardExitOk, false);
  assert.equal(d.packetOutcome, 'voltage_surge');

  // 2. Engage H5007NL Magnetics Surge Isolation -> unlocks RJ-45 Port bridge to Cosmic Router Node!
  d = sim.toggleSurgeFilter(true);
  assert.equal(d.boardExitOk, true);
  assert.equal(d.bridges.rj45_router, true);

  // 3. Configure Router Node Default Gateway
  d = sim.configureGateway(GATEWAY_IP, true);
  assert.equal(d.gatewayOk, true);
  assert.equal(d.bridges.router_dns, true);

  // 4. Aim DNS Star-Node dish & commit A-record
  d = sim.configureDns('sanctum', SANCTUM_IP);
  assert.equal(d.dnsOk, true);
  assert.equal(d.bridges.router_relay, true);
  assert.equal(d.packetOutcome, 'ttl_loop_expired');

  // 5. Fix Transit Relay TTL loop via Relay Gamma
  d = sim.setRouteHop('alpha', 'gamma');
  assert.equal(d.routeOk, true);
  assert.equal(d.ttlRemaining, 1);
  assert.equal(d.bridges.relay_sanctum, true);

  // 6. Complete TCP 3-Way Handshake
  sim.advanceHandshake(1);
  sim.advanceHandshake(2);
  d = sim.advanceHandshake(3);
  assert.equal(d.connected, true);
});

test('PhysicsWorld supports PCB speed traces, Cooling Fan updrafts, Moving DMA Shuttles, Surge hazards, and Jump-Pads', () => {
  const phys = new PhysicsWorld();
  phys.addBoxDeck({ id: 'pcb', x: 0, y: 0, z: 0, w: 40, d: 40 });
  phys.addSpeedZone({ id: 'bus', ax: 0, az: 10, bx: 0, bz: -10, width: 3, y: 0 });
  phys.addUpdraft({ id: 'fan', x: -6, y: 0, z: 0, radius: 2, height: 6 });
  const shuttle = phys.addMovingDeck({ id: 'dma', ax: 5, ay: 1, az: 0, bx: 15, by: 1, bz: 0, w: 4, d: 4, speed: 1.0 });

  // 1. Speed-boost copper trace detection
  phys.setSpawn(0, 0.2, 5, Math.PI);
  for (let i = 0; i < 12; i++) phys.step(0.03, { moveX: 0, moveZ: -1 });
  assert.equal(phys.player.grounded, true);
  assert.equal(phys.player.onSpeedTrace, true);

  // 2. Cooling Fan Updraft lifts astronaut vertically onto chip rooftops
  phys.setSpawn(-6, 0.1, 0, 0);
  for (let i = 0; i < 20; i++) phys.step(0.03, {});
  assert.ok(phys.player.y > 2.0);

  // 3. Standing on Moving DMA Shuttle carries astronaut along X automatically
  phys.setSpawn(shuttle.x, 1.15, shuttle.z, 0);
  for (let i = 0; i < 5; i++) phys.step(0.02, {});
  const x0 = phys.player.x;
  for (let i = 0; i < 25; i++) phys.step(0.03, {});
  assert.ok(Math.abs(phys.player.x - x0) > 1.5);

  // 4. Stepped staircase: walking from front climbs up smoothly; walking into tall side from y=0 blocks solidly!
  const stPhys = new PhysicsWorld();
  stPhys.addBoxDeck({ id: 'ground', x: 0, y: 0, z: 0, w: 40, d: 40 });
  [
    { z: 6.5, y: 0.54 },
    { z: 5.1, y: 1.08 },
    { z: 3.7, y: 1.62 },
    { z: 2.3, y: 2.16 },
    { z: 0.9, y: 2.70 },
  ].forEach((s, i) => stPhys.addBoxDeck({ id: `st_${i}`, x: 0, y: s.y, z: s.z, w: 3.8, d: 1.55, thickness: s.y }));
  stPhys.addBoxDeck({ id: 'ic_roof', x: 0, y: 3.20, z: -4.8, w: 10.6, d: 10.6, thickness: 3.20 });

  // Side collision check: walking from x = -4 toward x = 0 at z = 2.3 (step height 2.16m) must be blocked at x <= -1.9 - 0.44
  stPhys.setSpawn(-3.6, 0.05, 2.3, 0);
  for (let i = 0; i < 35; i++) stPhys.step(0.03, { moveX: 1, moveZ: 0 });
  assert.ok(stPhys.player.x <= -1.9 - stPhys.player.radius + 0.05, `expected side block, got x=${stPhys.player.x}`);

  // Front climb check: walking from z = 8.2 toward z = -3 at x = 0 climbs all 5 steps onto the IC rooftop at y = 3.20!
  stPhys.setSpawn(0, 0.05, 8.2, Math.PI);
  for (let i = 0; i < 65; i++) stPhys.step(0.03, { moveX: 0, moveZ: -1 });
  assert.ok(stPhys.player.y >= 3.15, `expected stair climb to 3.20 rooftop, got y=${stPhys.player.y}`);
});

test('All 6 District Missions and Single-Screen Bilingual Briefings match 100%', () => {
  const sim = new NetworkSim();
  const q = new QuestManager(MISSIONS, ARTIFACTS);
  assert.equal(MISSIONS.length, 6);

  sim.setAuxDockIp('192.168.1.24');
  sim.toggleSurgeFilter(true);
  sim.configureGateway(GATEWAY_IP, true);
  sim.configureDns('sanctum', SANCTUM_IP);
  sim.setRouteHop('alpha', 'gamma');
  sim.advanceHandshake(3);

  q.evaluate(sim.diagnose());
  assert.equal(q.allCompleted(), true);

  const shape = (v, at = '') => (typeof v === 'object' && v !== null
    ? Object.entries(v).flatMap(([k, x]) => shape(x, `${at}.${k}`))
    : [`${at}:${typeof v}`]);
  assert.deepEqual(shape(UI_TEXT.en), shape(UI_TEXT.ka));
  for (const npc of Object.values(NPCS)) {
    assert.ok(npc.name.ka && npc.name.en);
    assert.ok(npc.summary.ka && npc.summary.en);
  }
});

test('District 02 CpuSim enforces 7-Phase VRM, P/E Core Scheduling, 98C Thermal Throttling, L3 Cache & 4-Stage Pipeline', () => {
  const cpu = new CpuSim();
  const cq = new QuestManager(CPU_MISSIONS, CPU_ARTIFACTS);
  assert.equal(CPU_MISSIONS.length, 4);
  assert.equal(CPU_ARTIFACTS.length, 5);

  // 1. Initial state: VRM unbalanced, Core P0 jammed at 100%, clock throttled
  let d = cpu.diagnose();
  assert.equal(d.vrmOk, false);
  assert.equal(d.coreLoads.p0, 100);
  assert.equal(d.schedulerOk, false);

  // Stabilize 7-phase VRM
  d = cpu.toggleVrm(true);
  assert.equal(d.vrmOk, true);
  assert.equal(d.bridges.socket_ramp, true);

  // 2. Putting background task on P-core warns bg_on_pcore; putting heavy task on E-core warns heavy_on_ecore
  cpu.assignTaskCore('ui', 'p0');
  cpu.assignTaskCore('physics', 'p1');
  cpu.assignTaskCore('encode', 'p2');
  d = cpu.assignTaskCore('bg', 'p3');
  assert.equal(d.schedulerOk, false);
  assert.equal(d.schedulerReason, 'bg_on_pcore');

  cpu.assignTaskCore('encode', 'e5');
  d = cpu.assignTaskCore('bg', 'e4');
  assert.equal(d.schedulerOk, false);
  assert.equal(d.schedulerReason, 'heavy_on_ecore');

  // Optimal P/E hybrid assignment -> parallel load heats die to 98C & triggers thermal throttling (2.1 GHz)!
  d = cpu.assignTaskCore('encode', 'p2');
  assert.equal(d.schedulerOk, true);
  assert.equal(d.bridges.heatpipe_walk, true);
  assert.equal(d.tempC, 98);
  assert.equal(d.throttling, true);
  assert.equal(d.ghz, 2.1);

  // 3. Engage Turbo PWM Cooler -> drops die temp to 56C & unlocks L3 Cache Bridge
  d = cpu.setCoolerMode('turbo');
  assert.equal(d.tempC, 56);
  assert.equal(d.throttling, false);
  assert.equal(d.thermalOk, true);
  assert.equal(d.bridges.cache_bridge, true);

  // 4. Enable L3 Cache Prefetcher & align Fetch -> Decode -> Execute -> Writeback pipeline
  cpu.setCachePrefetch(true);
  d = cpu.setPipelineOrder([...PIPELINE_ORDER]);
  assert.equal(d.cacheHitPct, 97);
  assert.equal(d.pipelineOk, true);
  assert.equal(d.cpuRestored, true);
  assert.equal(d.ghz, 5.2);
  assert.equal(d.ipc, 4.2);

  cq.evaluate(d);
  assert.equal(cq.allCompleted(), true);

  // Bilingual parity + high-tier rank check + LGA Socket 6-step staircase climb check
  const shape = (v, at = '') => (typeof v === 'object' && v !== null
    ? Object.entries(v).flatMap(([k, x]) => shape(x, `${at}.${k}`))
    : [`${at}:${typeof v}`]);
  assert.deepEqual(shape(CPU_UI_TEXT.en), shape(CPU_UI_TEXT.ka));
  assert.ok(CPU_NPCS.kronos.summary.ka && CPU_NPCS.kronos.summary.en);
  assert.equal(QuestManager.rankForXp(2250, 'en').title, 'Supreme Motherboard Architect');

  const cpuPhys = new PhysicsWorld();
  cpuPhys.addBoxDeck({ id: 'pcb_cpu', x: -63, y: 0, z: 10, w: 66, d: 52 });
  cpuPhys.addBoxDeck({ id: 'citadel', x: -76, y: 3.6, z: 14, w: 28, d: 28, thickness: 3.6 });
  for (let i = 0; i < 6; i++) {
    const sy = (i + 1) * 0.52;
    const sx = -54.35 - i * 1.40;
    cpuPhys.addBoxDeck({ id: `st_cpu_${i}`, x: sx, y: sy, z: 14, w: 1.75, d: 4.4, thickness: sy });
  }
  cpuPhys.setSpawn(-52.2, 0.05, 14, -Math.PI * 0.5);
  for (let i = 0; i < 80; i++) cpuPhys.step(0.03, { moveX: -1, moveZ: 0 });
  assert.ok(cpuPhys.player.y >= 3.55, `expected LGA staircase climb to y=3.60, got y=${cpuPhys.player.y}`);
});

test('District 03 RamSim enforces Dual-Channel DIMM Latch, Heap Pointer Allocation, Mark & Sweep GC, and DDR5-6400 XMP', () => {
  const ram = new RamSim();
  const rq = new QuestManager(RAM_MISSIONS, RAM_ARTIFACTS);
  assert.equal(RAM_MISSIONS.length, 4);
  assert.equal(RAM_ARTIFACTS.length, 5);

  // 1. Initial state: 64-bit Single-Channel, NULL/corrupt pointers, 96% RAM Memory Leak OOM
  let d = ram.diagnose();
  assert.equal(d.dualChannelOk, false);
  assert.equal(d.busBits, 64);
  assert.equal(d.usedPct, 96);

  // Lock DIMM A2/B2 Dual-Channel Latch
  d = ram.toggleDimmLatch(true);
  assert.equal(d.dualChannelOk, true);
  assert.equal(d.busBits, 128);
  assert.equal(d.bridges.heap_ramp, true);

  // 2. Pointer Allocator detects NULL, Corrupt Sector, Collision, and Buffer Overflow (256MB < 512MB)
  assert.equal(d.allocReason, 'null_pointer');
  ram.assignPointer('world', '0x1A00');
  d = ram.assignPointer('audio', '0x4D00');
  assert.equal(d.allocReason, 'corrupt_sector'); // textures still on 0x2B00

  d = ram.assignPointer('textures', '0x1A00');
  assert.equal(d.allocReason, 'address_collision');

  ram.assignPointer('world', '0x4D00'); // 256MB too small for 512MB world!
  ram.assignPointer('textures', '0x3C00');
  d = ram.assignPointer('audio', '0x5E00');
  assert.equal(d.allocReason, 'block_too_small');

  ram.assignPointer('world', '0x1A00');
  d = ram.assignPointer('audio', '0x4D00');
  assert.equal(d.allocOk, true);
  assert.equal(d.bridges.gc_bridge, true);

  // 3. Mark & Sweep Garbage Collector protects active root-referenced objects and frees 0-Ref Memory Leaks
  ram.toggleMarkGc('app_core'); // active refs = 4!
  ram.toggleMarkGc('leak_events');
  d = ram.runGarbageCollector();
  assert.equal(d.gcLastError, 'active_ref_protected');
  assert.equal(d.gcOk, false);

  ram.toggleMarkGc('app_core'); // unmark live object
  ram.toggleMarkGc('leak_textures');
  ram.toggleMarkGc('leak_dom');
  d = ram.runGarbageCollector();
  assert.equal(d.gcOk, true);
  assert.equal(d.usedPct, 23);
  assert.equal(d.bridges.swap_bridge, true);

  // 4. Enable DDR5-6400 XMP, 64ms Auto-Refresh, and 8 GB NVMe Swap
  ram.setXmp(true);
  ram.setAutoRefresh(true);
  d = ram.setSwapGb(8);
  assert.equal(d.mts, 6400);
  assert.equal(d.bandwidthGBs, 102.4);
  assert.equal(d.ramRestored, true);

  rq.evaluate(d);
  assert.equal(rq.allCompleted(), true);

  // Bilingual parity + capstone rank + Heap Terrace 6-step staircase climb check
  const shape = (v, at = '') => (typeof v === 'object' && v !== null
    ? Object.entries(v).flatMap(([k, x]) => shape(x, `${at}.${k}`))
    : [`${at}:${typeof v}`]);
  assert.deepEqual(shape(RAM_UI_TEXT.en), shape(RAM_UI_TEXT.ka));
  assert.ok(RAM_NPCS.memoria.summary.ka && RAM_NPCS.memoria.summary.en);
  assert.equal(QuestManager.rankForXp(3100, 'en').title, 'Legend of Digital Worlds');

  const ramPhys = new PhysicsWorld();
  ramPhys.addBoxDeck({ id: 'pcb_ram', x: -129, y: 0, z: 10, w: 66, d: 52 });
  ramPhys.addBoxDeck({ id: 'heap', x: -136, y: 3.4, z: 12, w: 22, d: 22, thickness: 3.4 });
  for (let i = 0; i < 6; i++) {
    const sy = (i + 1) * 0.49;
    const sx = -117.5 - i * 1.40;
    ramPhys.addBoxDeck({ id: `st_ram_${i}`, x: sx, y: sy, z: 12, w: 1.75, d: 4.2, thickness: sy });
  }
  ramPhys.setSpawn(-115.4, 0.05, 12, -Math.PI * 0.5);
  for (let i = 0; i < 80; i++) ramPhys.step(0.03, { moveX: -1, moveZ: 0 });
  assert.ok(ramPhys.player.y >= 3.35, `expected Heap Terrace staircase climb to y=3.40, got y=${ramPhys.player.y}`);
});
