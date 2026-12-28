import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PhysicsWorld } from '../src/game/engine/Physics.js';
import { QuestManager } from '../src/game/engine/QuestManager.js';
import { GATEWAY_IP, NetworkSim, SANCTUM_IP } from '../src/game/sim/NetworkSim.js';
import { ARTIFACTS, MISSIONS, NPCS, UI_TEXT } from '../src/game/worlds/network-sector/missions.js';

test('NetworkSim enforces real subnet/IP collisions, Gateway, DNS, TTL routing loops, and TCP Handshake', () => {
  const sim = new NetworkSim();

  // 1. Initial broken state: IP conflict on 192.168.1.10
  let d = sim.diagnose();
  assert.equal(d.lanOk, false);
  assert.equal(d.lanError, 'ip_conflict_origin');
  assert.equal(d.bridges.switch_router, false);

  // Wrong subnet & Gateway collision rejected
  assert.equal(sim.setAuxDockIp('10.0.0.25').lanError, 'wrong_subnet');
  assert.equal(sim.setAuxDockIp(GATEWAY_IP).lanError, 'ip_conflict_gateway');

  // Unique IP on 192.168.1.0/24 unlocks Switch -> Router bridge
  d = sim.setAuxDockIp('192.168.1.24');
  assert.equal(d.lanOk, true);
  assert.equal(d.bridges.switch_router, true);
  assert.equal(d.gatewayOk, false);

  // 2. Power on Router Spire & configure Default Gateway
  d = sim.configureGateway(GATEWAY_IP, true);
  assert.equal(d.gatewayOk, true);
  assert.equal(d.bridges.router_dns, true);
  assert.equal(d.dnsOk, false);

  // 3. Aim DNS Observatory dish & commit A-record
  assert.equal(sim.configureDns('relay', SANCTUM_IP).dnsOk, false);
  d = sim.configureDns('sanctum', SANCTUM_IP);
  assert.equal(d.dnsOk, true);
  assert.equal(d.bridges.router_relay, true);

  // 4. Before fixing routes, Alpha <-> Beta loops until TTL = 0!
  assert.equal(d.routeOk, false);
  assert.equal(d.packetOutcome, 'ttl_loop_expired');

  // Severed Beta -> Sanctum direct link fails cleanly
  assert.equal(sim.setRouteHop('beta', 'broken_direct').packetOutcome, 'link_severed');

  // Routing Alpha -> Gamma -> Sanctum delivers packet with TTL = 1 remaining!
  d = sim.setRouteHop('alpha', 'gamma');
  assert.equal(d.routeOk, true);
  assert.equal(d.ttlRemaining, 1);
  assert.equal(d.bridges.relay_sanctum, true);
  assert.equal(d.connected, false);

  // 5. Complete 3-Way TCP Handshake (SYN -> SYN-ACK -> ACK)
  sim.advanceHandshake(1);
  sim.advanceHandshake(2);
  assert.equal(sim.diagnose().connected, false);
  d = sim.advanceHandshake(3);
  assert.equal(d.connected, true);
});

test('PhysicsWorld handles orbital decks, toggleable Hard-Light Bridges, Jetpack flight, collectibles, and space rescue', () => {
  const phys = new PhysicsWorld();
  phys.addDiscDeck({ id: 'origin', x: 0, y: 0, z: 0, radius: 5 });
  phys.addDiscDeck({ id: 'next', x: 0, y: 0, z: -16, radius: 5 });
  phys.addBridge({ id: 'br', ax: 0, ay: 0, az: -4.5, bx: 0, by: 0, bz: -11.5, width: 3, enabled: false });
  phys.addCollectible({ id: 'shard_1', x: 0, y: 1.0, z: -2.0, radius: 1.2 });

  phys.setSpawn(0, 0.5, 0, Math.PI);
  for (let i = 0; i < 15; i++) phys.step(0.03, {});
  assert.equal(phys.player.grounded, true);
  assert.ok(Math.abs(phys.player.y) < 0.05);

  // Move toward collectible at z = -2 and verify pickup
  let pickedIds = [];
  for (let i = 0; i < 20; i++) {
    const res = phys.step(0.03, { moveX: 0, moveZ: -1 });
    pickedIds.push(...res.picked.map(c => c.id));
  }
  assert.ok(pickedIds.includes('shard_1'));

  // Jetpack lifts player into space and burns fuel
  const yBefore = phys.player.y;
  for (let i = 0; i < 15; i++) phys.step(0.03, { jetHeld: true });
  assert.ok(phys.player.y > yBefore + 0.8);
  assert.ok(phys.player.fuel < phys.player.maxFuel);

  // Walking onto disabled bridge drops into void and triggers safe autopilot rescue
  phys.player.x = 0; phys.player.y = 0.1; phys.player.z = -8;
  for (let i = 0; i < 80; i++) phys.step(0.04, {});
  assert.equal(phys.player.rescuedCount, 1);
  assert.ok(phys.player.y >= 0);

  // Enabling the Hard-Light Bridge makes z = -8 solid walkable ground!
  phys.setSurfaceEnabled('br', true);
  phys.player.x = 0; phys.player.y = 0.4; phys.player.z = -8; phys.player.vy = 0;
  for (let i = 0; i < 20; i++) phys.step(0.03, {});
  assert.equal(phys.player.grounded, true);
  assert.equal(phys.player.surfaceId, 'br');
});

test('QuestManager advances all 5 Lost Packet missions, awards XP/Ranks, and bilingual tables match', () => {
  const sim = new NetworkSim();
  const q = new QuestManager(MISSIONS, ARTIFACTS);

  assert.equal(q.currentMission().id, 'm1_lan_ip');
  sim.setAuxDockIp('192.168.1.24');
  assert.equal(q.evaluate(sim.diagnose())[0].id, 'm1_lan_ip');
  assert.equal(q.currentMission().id, 'm2_gateway');

  sim.configureGateway(GATEWAY_IP, true);
  sim.configureDns('sanctum', SANCTUM_IP);
  sim.setRouteHop('alpha', 'gamma');
  sim.advanceHandshake(3);

  const rest = q.evaluate(sim.diagnose());
  assert.equal(rest.length, 4);
  assert.equal(q.allCompleted(), true);
  for (const a of ARTIFACTS) q.collectArtifact(a.id);
  assert.ok(q.xp >= 1000);
  assert.equal(q.rank('ka').title, 'ციფრული კოსმოსის მაგისტრი');

  // Verify 100% Georgian / English UI schema parity
  const shape = (v, at = '') => (typeof v === 'object' && v !== null
    ? Object.entries(v).flatMap(([k, x]) => shape(x, `${at}.${k}`))
    : [`${at}:${typeof v}`]);
  assert.deepEqual(shape(UI_TEXT.en), shape(UI_TEXT.ka));
  for (const npc of Object.values(NPCS)) {
    assert.ok(npc.name.ka && npc.name.en);
    assert.equal(npc.pages.ka.length, npc.pages.en.length);
  }
});
