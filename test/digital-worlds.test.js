import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PhysicsWorld } from '../src/game/engine/Physics.js';
import { QuestManager } from '../src/game/engine/QuestManager.js';
import { GATEWAY_IP, NetworkSim, SANCTUM_IP } from '../src/game/sim/NetworkSim.js';
import { ARTIFACTS, MISSIONS, NPCS, UI_TEXT } from '../src/game/worlds/network-sector/missions.js';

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
