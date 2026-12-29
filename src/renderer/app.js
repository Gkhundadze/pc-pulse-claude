import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { Astronaut } from '../game/engine/Astronaut.js';
import { CosmicAudio } from '../game/engine/Audio.js';
import { CameraRig } from '../game/engine/CameraRig.js';
import { PhysicsWorld } from '../game/engine/Physics.js';
import { QuestManager } from '../game/engine/QuestManager.js';
import { SaveStore } from '../game/engine/SaveStore.js';
import { TelemetryBus } from '../game/engine/TelemetryBus.js';
import { CpuSim } from '../game/sim/CpuSim.js';
import { NetworkSim } from '../game/sim/NetworkSim.js';
import { RamSim } from '../game/sim/RamSim.js';
import { GameHud } from '../game/ui/GameHud.js';
import { CPU_ARTIFACTS, CPU_MISSIONS } from '../game/worlds/cpu-citadel/cpuMissions.js';
import { CPU_STATIONS, CpuDistrictBuilder } from '../game/worlds/cpu-citadel/CpuDistrictBuilder.js';
import { ARTIFACTS, MISSIONS } from '../game/worlds/network-sector/missions.js';
import { SectorBuilder, STATIONS } from '../game/worlds/network-sector/SectorBuilder.js';
import { RAM_STATIONS, RamDistrictBuilder } from '../game/worlds/ram-canyon/RamDistrictBuilder.js';
import { RAM_ARTIFACTS, RAM_MISSIONS } from '../game/worlds/ram-canyon/ramMissions.js';

const pulse = window.pulse ?? null;
const $ = id => document.getElementById(id);

async function main() {
  const init = pulse ? await pulse.init() : { state: { lang: 'ka', muted: false, livePulse: false }, earth: null };
  document.documentElement.lang = init.state.lang === 'en' ? 'en' : 'ka';
  await Promise.all(['400', '500', '600'].flatMap(w => [
    document.fonts.load(`${w} 20px FiraGO`, 'ა'),
    document.fonts.load(`${w} 20px FiraGO`, 'a1'),
  ])).catch(() => {});

  // 1. Three.js Cosmic Renderer + Post-Processing Bloom
  const canvas = $('scene');
  const worldEl = $('world');
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: false });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 460);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight(0x8ec8f2, 0x081120, 0.58));
  const sunLight = new THREE.DirectionalLight(0xd2ebff, 1.15);
  sunLight.position.set(18, 28, 16);
  scene.add(sunLight);

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.34, 0.58, 0.88);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // 2. Game Core Modules (District 01: NIC + District 02: CPU Citadel + District 03: DDR5 Memory Valley!)
  const physics = new PhysicsWorld();
  const networkSim = new NetworkSim();
  const cpuSim = new CpuSim();
  const ramSim = new RamSim();
  const questMgr = new QuestManager(MISSIONS, ARTIFACTS);
  const cpuQuestMgr = new QuestManager(CPU_MISSIONS, CPU_ARTIFACTS);
  const ramQuestMgr = new QuestManager(RAM_MISSIONS, RAM_ARTIFACTS);
  const telemetry = new TelemetryBus();
  const audio = new CosmicAudio();
  const saveStore = new SaveStore(pulse, !!init.state?.shotsMode);

  const sector = new SectorBuilder(scene, physics);
  const cpuDistrict = new CpuDistrictBuilder(scene, physics, sector.waypointPos);
  const ramDistrict = new RamDistrictBuilder(scene, physics, sector.waypointPos);
  if (init.earth) sector.loadEarthTextures(init.earth, Math.min(8, renderer.capabilities.getMaxAnisotropy()));

  const astronaut = new Astronaut();
  astronaut.attachToScene(scene);

  const cameraRig = new CameraRig(camera, worldEl);

  const detectDistrictAt = (x, z) => {
    if (x < -111.5 || (x < -97.5 && z < 4.5)) return 'ram';
    if (x < -30.5) return 'cpu';
    return 'nic';
  };

  // Restore saved progress (seamlessly upgrades District 01 & District 02 saves to 3-District World!)
  const saved = await saveStore.load();
  let activeDistrict = 'nic';
  if (saved && saved.districtVersion >= 2) {
    networkSim.hydrate(saved.network);
    questMgr.hydrate(saved.quests);
    if (saved.cpuSim) cpuSim.hydrate(saved.cpuSim);
    if (saved.cpuQuests) cpuQuestMgr.hydrate(saved.cpuQuests);
    if (saved.ramSim) ramSim.hydrate(saved.ramSim);
    if (saved.ramQuests) ramQuestMgr.hydrate(saved.ramQuests);
    if (saved.cameraMode) cameraRig.setMode(saved.cameraMode);

    if (cpuQuestMgr.allCompleted() && !saved.ramQuests) {
      // Returning explorer who completed District 02: greet them right at the IMC Highway Gateway into District 03!
      activeDistrict = 'ram';
      physics.setSpawn(-99.2, 0.25, -6.0, -Math.PI * 0.5);
      cameraRig.yaw = Math.PI * 0.5;
    } else if (questMgr.allCompleted() && !saved.cpuQuests) {
      activeDistrict = 'cpu';
      physics.setSpawn(-32.2, 0.25, 6.0, -Math.PI * 0.5);
      cameraRig.yaw = Math.PI * 0.5;
    } else {
      if (saved.activeDistrict) activeDistrict = ['nic', 'cpu', 'ram'].includes(saved.activeDistrict) ? saved.activeDistrict : 'nic';
      if (saved.player && Number.isFinite(saved.player.x)) {
        physics.setSpawn(saved.player.x, saved.player.y + 0.25, saved.player.z, saved.player.yaw ?? Math.PI);
        activeDistrict = detectDistrictAt(saved.player.x, saved.player.z);
      }
    }
  }

  const updateOverviewCenter = dist => {
    if (dist === 'ram') {
      cameraRig.overviewCenter.set(-136, 4, 14);
      cameraRig.overviewDist = 74;
    } else if (dist === 'cpu') {
      cameraRig.overviewCenter.set(-72, 4, 18);
      cameraRig.overviewDist = 72;
    } else {
      cameraRig.overviewCenter.set(-4, 2, -26);
      cameraRig.overviewDist = 78;
    }
  };
  updateOverviewCenter(activeDistrict);
  cameraRig.snapToPlayer(physics.player);

  let prevNetBridges = { ...networkSim.diagnose().bridges };
  let prevCpuBridges = { ...cpuSim.diagnose().bridges };
  let prevRamBridges = { ...ramSim.diagnose().bridges };
  let seenVictory = !!saved?.seenVictory;
  let seenCpuVictory = !!saved?.seenCpuVictory;
  let seenRamVictory = !!saved?.seenRamVictory;

  const persistProgress = () => saveStore.save({
    districtVersion: 4,
    activeDistrict,
    seenVictory,
    seenCpuVictory,
    seenRamVictory,
    network: networkSim.serialize(),
    quests: questMgr.serialize(),
    cpuSim: cpuSim.serialize(),
    cpuQuests: cpuQuestMgr.serialize(),
    ramSim: ramSim.serialize(),
    ramQuests: ramQuestMgr.serialize(),
    cameraMode: cameraRig.mode,
    player: { x: physics.player.x, y: physics.player.y, z: physics.player.z, yaw: physics.player.yaw },
  });

  const refreshActiveWaypoint = (netDiag, cpuDiag, ramDiag) => {
    if (activeDistrict === 'ram') {
      const rm = ramQuestMgr.currentMission();
      sector.setActiveWaypoint(rm && !ramDiag.ramRestored ? rm.waypoint : null);
    } else if (activeDistrict === 'cpu') {
      const cm = cpuQuestMgr.currentMission();
      sector.setActiveWaypoint(cm && !cpuDiag.cpuRestored ? cm.waypoint : null);
    } else {
      const nm = questMgr.currentMission();
      sector.setActiveWaypoint(nm && !netDiag.connected ? nm.waypoint : null);
    }
  };

  const syncWorldAndQuests = (playFeedback = false) => {
    const netDiag = networkSim.diagnose();
    const cpuDiag = cpuSim.diagnose();
    const ramDiag = ramSim.diagnose();
    const newlyNet = questMgr.evaluate(netDiag);
    const newlyCpu = cpuQuestMgr.evaluate(cpuDiag);
    const newlyRam = ramQuestMgr.evaluate(ramDiag);

    sector.syncNetworkState(netDiag, networkSim.state.dnsDishTarget, questMgr.collectedArtifacts, questMgr.currentMission());
    cpuDistrict.syncCpuState(cpuDiag, cpuSim.state.coolerMode, cpuQuestMgr.collectedArtifacts);
    ramDistrict.syncRamState(ramDiag, ramSim.state, ramQuestMgr.collectedArtifacts);
    refreshActiveWaypoint(netDiag, cpuDiag, ramDiag);

    if (playFeedback) {
      let bridgeJustLit = false;
      for (const [k, on] of Object.entries(netDiag.bridges)) if (on && !prevNetBridges[k]) bridgeJustLit = true;
      for (const [k, on] of Object.entries(cpuDiag.bridges)) if (on && !prevCpuBridges[k]) bridgeJustLit = true;
      for (const [k, on] of Object.entries(ramDiag.bridges)) if (on && !prevRamBridges[k]) bridgeJustLit = true;

      if (ramDiag.ramRestored && newlyRam.some(m => m.id === 'r4_xmp_refresh_swap')) {
        seenRamVictory = true;
        audio.playVictory();
        hud.toast(hud.RT.allDoneTitle, '+230 XP', 'mint');
        setTimeout(() => {
          cameraRig.setFocus(null);
          astronaut.setScanTarget(null);
          hud.openVictory('ram');
        }, 750);
      } else if (cpuDiag.cpuRestored && newlyCpu.some(m => m.id === 'c4_cache_pipeline')) {
        seenCpuVictory = true;
        audio.playVictory();
        hud.toast(hud.CT.allDoneTitle, '+220 XP', 'mint');
        setTimeout(() => {
          cameraRig.setFocus(null);
          astronaut.setScanTarget(null);
          hud.openVictory('cpu');
        }, 750);
      } else if (netDiag.connected && newlyNet.some(m => m.id === 'm6_tcp_sanctum')) {
        seenVictory = true;
        audio.playVictory();
        hud.toast(hud.T.allDoneTitle, '+220 XP', 'mint');
        setTimeout(() => {
          cameraRig.setFocus(null);
          astronaut.setScanTarget(null);
          hud.openVictory('nic');
        }, 750);
      } else if (newlyRam.length || newlyCpu.length || newlyNet.length) {
        audio.playBridgeIgnite();
        const m = (newlyRam.length ? newlyRam : newlyCpu.length ? newlyCpu : newlyNet).at(-1);
        hud.toast(`${hud.T.missionComplete} ${m.title[hud.lang]}`, `+${m.xp} XP · ${hud.T.bridgeUnlocked}`, 'mint');
      } else if (bridgeJustLit) {
        audio.playBridgeIgnite();
        hud.toast(hud.T.bridgeUnlocked, '', 'cyan');
      }
      hud.renderChrome();
      persistProgress();
    }
    prevNetBridges = { ...netDiag.bridges };
    prevCpuBridges = { ...cpuDiag.bridges };
    prevRamBridges = { ...ramDiag.bridges };
    return { netDiag, cpuDiag, ramDiag };
  };

  const setActiveDistrict = dist => {
    const next = dist === 'ram' ? 'ram' : dist === 'cpu' ? 'cpu' : 'nic';
    if (next === activeDistrict) return;
    activeDistrict = next;
    updateOverviewCenter(activeDistrict);
    hud.setDistrict(activeDistrict);
    refreshActiveWaypoint(networkSim.diagnose(), cpuSim.diagnose(), ramSim.diagnose());
  };

  const warpToDistrictCheckpoint = (targetDist = activeDistrict) => {
    setActiveDistrict(targetDist);
    if (targetDist === 'ram') {
      const rd = ramSim.diagnose();
      if (rd.gcOk && !rd.ramRestored) {
        const st = RAM_STATIONS.ram_xmp;
        physics.setSpawn(st.pos.x + 2.6, st.pos.y + 0.35, st.pos.z, -Math.PI * 0.5);
      } else if (rd.allocOk && !rd.gcOk) {
        const st = RAM_STATIONS.ram_gc;
        physics.setSpawn(st.pos.x, st.pos.y + 0.35, st.pos.z - 2.4, 0);
      } else if (rd.dualChannelOk) {
        physics.setSpawn(-128.5, 3.75, 12.0, -Math.PI * 0.5);
      } else {
        physics.setSpawn(-99.2, 0.25, -6.0, -Math.PI * 0.5);
      }
      cameraRig.yaw = Math.PI * 0.5;
      hud.toast(hud.RT.warpedRamToast, RAM_STATIONS.ram_heap.title, 'cyan');
    } else if (targetDist === 'cpu') {
      const cd = cpuSim.diagnose();
      if (cd.thermalOk && !cd.cpuRestored) {
        const st = CPU_STATIONS.cpu_cache;
        physics.setSpawn(st.pos.x + 2.6, st.pos.y + 0.35, st.pos.z, -Math.PI * 0.5);
      } else if (cd.schedulerOk && !cd.thermalOk) {
        const st = CPU_STATIONS.cpu_cooler;
        physics.setSpawn(st.pos.x, st.pos.y + 0.35, st.pos.z - 2.4, 0);
      } else if (cd.vrmOk) {
        physics.setSpawn(-66.5, 3.95, 14.0, -Math.PI * 0.5);
      } else {
        physics.setSpawn(-32.5, 0.25, 6.0, -Math.PI * 0.5);
      }
      cameraRig.yaw = Math.PI * 0.5;
      hud.toast(hud.CT.warpedCpuToast, CPU_STATIONS.cpu_die.title, 'gold');
    } else {
      const diag = networkSim.diagnose();
      const targetId = diag.routeOk ? 'relay' : diag.dnsOk ? 'relay' : diag.gatewayOk ? 'dns' : diag.boardExitOk ? 'router' : 'pcb_spawn';
      const st = STATIONS[targetId] ?? STATIONS.pcb_spawn;
      physics.setSpawn(st.pos.x, st.pos.y + 0.35, st.pos.z + 1.8, Math.PI);
      cameraRig.yaw = 0;
      hud.toast(hud.T.warpedToast, st.title, 'cyan');
    }
    physics.player.fuel = physics.player.maxFuel;
    hud.closeModals();
    cameraRig.snapToPlayer(physics.player);
    persistProgress();
  };

  const hud = new GameHud({
    cameraRig,
    networkSim,
    cpuSim,
    ramSim,
    questMgr,
    cpuQuestMgr,
    ramQuestMgr,
    audio,
    callbacks: {
      action: name => pulse?.action(name),
      warpToStation: () => warpToDistrictCheckpoint(activeDistrict),
      switchDistrict: dist => warpToDistrictCheckpoint(dist),
      toggleLive: async on => {
        if (pulse?.setLiveTelemetry) {
          const st = await pulse.setLiveTelemetry(on);
          telemetry.setLiveFlag(st.livePulse);
          hud.setAppState(st);
        }
      },
      mutateNetwork: fn => {
        const before = networkSim.diagnose();
        const after = fn();
        syncWorldAndQuests(true);
        if (!after.lanOk && !before.lanOk && hud.activeConsole === 'switch') audio.playError();
        else audio.playClick();
      },
      mutateCpu: fn => {
        fn();
        syncWorldAndQuests(true);
        audio.playClick();
      },
      mutateRam: fn => {
        const after = fn();
        syncWorldAndQuests(true);
        if (after.gcLastError === 'active_ref_protected') audio.playError();
        else audio.playClick();
      },
      resetGame: async () => {
        await saveStore.clear();
        seenVictory = false;
        seenCpuVictory = false;
        seenRamVictory = false;
        networkSim.reset();
        cpuSim.reset();
        ramSim.reset();
        questMgr.reset();
        cpuQuestMgr.reset();
        ramQuestMgr.reset();
        activeDistrict = 'nic';
        updateOverviewCenter('nic');
        hud.setDistrict('nic');
        physics.setSpawn(0, 0.2, 13.5, Math.PI);
        cameraRig.yaw = 0;
        cameraRig.setFocus(null);
        cameraRig.setMode('chase');
        cameraRig.snapToPlayer(physics.player);
        prevNetBridges = { ...networkSim.diagnose().bridges };
        prevCpuBridges = { ...cpuSim.diagnose().bridges };
        prevRamBridges = { ...ramSim.diagnose().bridges };
        syncWorldAndQuests(false);
        hud.closeModals();
        hud.renderChrome();
      },
      onModalClosed: () => {
        cameraRig.setFocus(null);
        astronaut.setScanTarget(null);
      },
    },
  });

  hud.setDistrict(activeDistrict);
  hud.setAppState(init.state);
  const { netDiag: initNetDiag, cpuDiag: initCpuDiag, ramDiag: initRamDiag } = syncWorldAndQuests(false);
  if (initRamDiag.ramRestored && !seenRamVictory) {
    seenRamVictory = true;
    persistProgress();
    setTimeout(() => { audio.playVictory(); hud.openVictory('ram'); }, 500);
  } else if (initCpuDiag.cpuRestored && !seenCpuVictory) {
    seenCpuVictory = true;
    persistProgress();
    setTimeout(() => { audio.playVictory(); hud.openVictory('cpu'); }, 500);
  } else if (initNetDiag.connected && !seenVictory) {
    seenVictory = true;
    persistProgress();
    setTimeout(() => { audio.playVictory(); hud.openVictory('nic'); }, 500);
  }

  if (pulse) {
    pulse.on('state', st => {
      telemetry.setLiveFlag(st.livePulse);
      hud.setAppState(st);
    });
    pulse.on('snapshot', snap => telemetry.ingestLive(snap));
    pulse.on('notice', msg => hud.toast(msg, '', 'gold'));
  }

  // 3. Resize
  const resize = () => {
    const pr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(pr);
    renderer.setSize(innerWidth, innerHeight, false);
    composer.setPixelRatio(pr);
    composer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  resize();

  // 4. Keyboard & Interaction Controls
  const keys = new Set();
  let jumpQueued = false;

  const interactWithNearest = () => {
    if (hud.isModalOpen()) { hud.closeModals(); return; }
    const it = physics.nearestInteractable();
    if (!it) return;
    const focusVec = new THREE.Vector3(it.x, it.y, it.z);
    const astroVec = new THREE.Vector3(physics.player.x, physics.player.y, physics.player.z);

    if (it.kind === 'npc') {
      cameraRig.setFocus(focusVec, astroVec);
      astronaut.setScanTarget(focusVec);
      hud.openBriefing(it.data);
    } else if (it.kind === 'field_switch' && it.data === 'surge_filter') {
      networkSim.toggleSurgeFilter(true);
      audio.playBridgeIgnite();
      hud.toast(hud.T.surgeFixedToast, '', 'mint');
      syncWorldAndQuests(true);
    } else if (it.kind === 'field_switch' && it.data === 'vrm_balance') {
      cpuSim.toggleVrm(true);
      audio.playBridgeIgnite();
      hud.toast(hud.CT.vrmFixedToast, '', 'mint');
      syncWorldAndQuests(true);
    } else if (it.kind === 'field_switch' && it.data === 'dimm_latch') {
      ramSim.toggleDimmLatch(true);
      audio.playBridgeIgnite();
      hud.toast(hud.RT.latchFixedToast, '', 'mint');
      syncWorldAndQuests(true);
    } else if (it.kind === 'console') {
      cameraRig.setFocus(focusVec, astroVec);
      astronaut.setScanTarget(focusVec);
      hud.openConsole(it.data);
    } else if (it.kind === 'portal_to_cpu') {
      audio.playBridgeIgnite();
      warpToDistrictCheckpoint('cpu');
    } else if (it.kind === 'portal') {
      if (questMgr.allCompleted()) {
        audio.playVictory();
        hud.openVictory('nic');
      } else {
        audio.playClick();
        hud.toast(hud.T.portalToast, '', 'gold');
      }
    }
  };

  window.addEventListener('keydown', e => {
    audio.ensure();
    if (e.target.tagName === 'INPUT') {
      if (e.key === 'Escape') hud.closeModals();
      return;
    }
    if (e.code === 'Escape') {
      if (hud.isModalOpen()) { e.preventDefault(); hud.closeModals(); return; }
      if (document.pointerLockElement) { document.exitPointerLock?.(); return; }
    }
    if (e.code === 'KeyE' || (e.code === 'Enter' && hud.briefingNpcId)) {
      e.preventDefault();
      interactWithNearest();
      return;
    }
    if (e.code === 'KeyM') {
      e.preventDefault();
      audio.playClick();
      hud.toggleBriefing();
      return;
    }
    if (e.code === 'KeyJ' || e.code === 'Tab') {
      e.preventDefault();
      hud.toggleCodex();
      return;
    }
    if (e.code === 'KeyT') {
      e.preventDefault();
      audio.playJump();
      warpToDistrictCheckpoint(activeDistrict);
      return;
    }
    if (e.code === 'KeyV') {
      e.preventDefault();
      audio.playClick();
      cameraRig.cycleMode();
      hud.renderChrome();
      persistProgress();
      return;
    }
    if (e.key === 'F11') { e.preventDefault(); pulse?.action('fullscreen'); return; }

    if (!keys.has(e.code) && e.code === 'Space' && !hud.isModalOpen()) {
      jumpQueued = true;
      if (physics.player.grounded || physics.player.coyote > 0) audio.playJump();
    }
    keys.add(e.code);
  });

  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  // 5. Main 60 FPS Cosmic Game Loop
  let prevTime = performance.now();
  let clock = 0;
  let lastRescueCount = physics.player.rescuedCount;
  let autoSaveAcc = 0;

  const loop = now => {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
    prevTime = now;
    clock += dt;

    if (!hud.isModalOpen()) {
      const turn = (keys.has('KeyQ') ? 1 : 0) - (keys.has('KeyR') ? 1 : 0);
      if (turn) cameraRig.yaw += turn * dt * 1.9;
    }

    let moveX = 0, moveZ = 0;
    if (!hud.isModalOpen()) {
      const fwd = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
      const strafe = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const basis = cameraRig.movementBasis();
      moveX = basis.fwdX * fwd + basis.rightX * strafe;
      moveZ = basis.fwdZ * fwd + basis.rightZ * strafe;
    }

    const stepRes = physics.step(dt, {
      moveX,
      moveZ,
      jumpPressed: jumpQueued,
      jumpHeld: !hud.isModalOpen() && keys.has('Space'),
      jetHeld: !hud.isModalOpen() && keys.has('KeyF'),
      sprint: !hud.isModalOpen() && (keys.has('ShiftLeft') || keys.has('ShiftRight')),
    });
    jumpQueued = false;

    // Seamless Motherboard District Border Detection across Districts 01, 02 & 03!
    const zoneNow = detectDistrictAt(physics.player.x, physics.player.z);
    if (zoneNow !== activeDistrict) {
      // Hysteresis buffer of 0.8m around x = -30 and x = -96/-111 so standing on border never flickers!
      if (zoneNow === 'ram' && (physics.player.x < -112.2 || (physics.player.x < -98.2 && physics.player.z < 4.5))) {
        setActiveDistrict('ram');
      } else if (zoneNow === 'cpu' && physics.player.x < -30.6 && (physics.player.x > -96.5 || (physics.player.x > -110.8 && physics.player.z >= 4.5))) {
        setActiveDistrict('cpu');
      } else if (zoneNow === 'nic' && physics.player.x > -29.2) {
        setActiveDistrict('nic');
      }
    }

    if (stepRes.launched) {
      audio.playBridgeIgnite();
      hud.toast(hud.T.jumpPadToast, '', 'mint');
    }
    if (stepRes.shocked) {
      audio.playError();
      const shockMsg = activeDistrict === 'ram' ? hud.RT.latchShockToast : activeDistrict === 'cpu' ? hud.CT.vrmShockToast : hud.T.surgeHitToast;
      hud.toast(shockMsg, '', 'gold');
    }

    // Handle newly picked Codex Artifacts across ALL 3 Districts!
    if (stepRes.picked.length) {
      for (const col of stepRes.picked) {
        const art = questMgr.collectArtifact(col.id)
          ?? cpuQuestMgr.collectArtifact(col.id)
          ?? ramQuestMgr.collectArtifact(col.id);
        if (art) {
          audio.playArtifact();
          hud.toast(hud.T.artifactFound, `${art.title[hud.lang]} (+${art.xp} XP)`, 'gold');
        }
      }
      syncWorldAndQuests(false);
      hud.renderChrome();
      persistProgress();
    }

    if (physics.player.rescuedCount !== lastRescueCount) {
      lastRescueCount = physics.player.rescuedCount;
      audio.playJump();
      hud.toast(hud.T.rescuedToast, '', 'cyan');
    }

    const nearest = physics.nearestInteractable();
    if (!hud.isModalOpen()) {
      astronaut.setScanTarget(nearest ? new THREE.Vector3(nearest.x, nearest.y, nearest.z) : null);
    }

    const telem = telemetry.tick(dt, sector.lastDiag);
    astronaut.update(clock, dt, physics.player);
    cameraRig.update(dt, physics.player, physics);
    sector.update(clock, dt, camera, telem);
    cpuDistrict.update(clock, dt);
    ramDistrict.update(clock, dt);
    audio.updateFrame(dt, physics.player);
    hud.updateFrame(physics.player, nearest, telem, camera, innerWidth, innerHeight);

    autoSaveAcc += dt;
    if (autoSaveAcc > 15) {
      autoSaveAcc = 0;
      persistProgress();
    }

    composer.render(dt);
  };

  // Expose full debug/test harness for automated verification & gameplay testing
  window.pulseDebug = {
    physics,
    networkSim,
    cpuSim,
    ramSim,
    questMgr,
    cpuQuestMgr,
    ramQuestMgr,
    cameraRig,
    sector,
    cpuDistrict,
    ramDistrict,
    astronaut,
    hud,
    telemetry,
    syncWorldAndQuests,
    interactWithNearest,
    warpToDistrictCheckpoint,
  };

  requestAnimationFrame(loop);
}

main().catch(e => {
  console.error(e.stack);
  document.body.innerHTML = `<div style="padding:3rem;color:#eef7fd;font-family:sans-serif"><h1>Failed to launch Digital Worlds</h1><pre>${e.message}</pre></div>`;
});
