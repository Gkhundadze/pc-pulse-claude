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
import { NetworkSim } from '../game/sim/NetworkSim.js';
import { GameHud } from '../game/ui/GameHud.js';
import { ARTIFACTS, MISSIONS } from '../game/worlds/network-sector/missions.js';
import { SectorBuilder, STATIONS } from '../game/worlds/network-sector/SectorBuilder.js';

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
  const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 420);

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

  // 2. Game Core Modules
  const physics = new PhysicsWorld();
  const networkSim = new NetworkSim();
  const questMgr = new QuestManager(MISSIONS, ARTIFACTS);
  const telemetry = new TelemetryBus();
  const audio = new CosmicAudio();
  const saveStore = new SaveStore(pulse);

  const sector = new SectorBuilder(scene, physics);
  if (init.earth) sector.loadEarthTextures(init.earth, Math.min(8, renderer.capabilities.getMaxAnisotropy()));

  const astronaut = new Astronaut();
  astronaut.attachToScene(scene);

  const cameraRig = new CameraRig(camera, worldEl);

  // Restore saved progress if available
  const saved = await saveStore.load();
  if (saved && saved.districtVersion === 2) {
    networkSim.hydrate(saved.network);
    questMgr.hydrate(saved.quests);
    if (saved.cameraMode) cameraRig.setMode(saved.cameraMode);
    if (saved.player && Number.isFinite(saved.player.x)) {
      physics.setSpawn(saved.player.x, saved.player.y + 0.25, saved.player.z, saved.player.yaw ?? Math.PI);
    }
  }
  cameraRig.snapToPlayer(physics.player);

  let prevBridges = { ...networkSim.diagnose().bridges };

  let seenVictory = !!saved?.seenVictory;

  const persistProgress = () => saveStore.save({
    districtVersion: 2,
    seenVictory,
    network: networkSim.serialize(),
    quests: questMgr.serialize(),
    cameraMode: cameraRig.mode,
    player: { x: physics.player.x, y: physics.player.y, z: physics.player.z, yaw: physics.player.yaw },
  });

  const syncWorldAndQuests = (playFeedback = false) => {
    const diag = networkSim.diagnose();
    const newlyDone = questMgr.evaluate(diag);
    sector.syncNetworkState(diag, networkSim.state.dnsDishTarget, questMgr.collectedArtifacts, questMgr.currentMission());

    if (playFeedback) {
      let bridgeJustLit = false;
      for (const [k, on] of Object.entries(diag.bridges)) {
        if (on && !prevBridges[k]) bridgeJustLit = true;
      }
      if (diag.connected && newlyDone.some(m => m.id === 'm6_tcp_sanctum')) {
        seenVictory = true;
        audio.playVictory();
        hud.toast(hud.T.allDoneTitle, '+220 XP', 'mint');
        setTimeout(() => {
          cameraRig.setFocus(null);
          astronaut.setScanTarget(null);
          hud.openVictory();
        }, 750);
      } else if (newlyDone.length) {
        audio.playBridgeIgnite();
        const m = newlyDone.at(-1);
        hud.toast(`${hud.T.missionComplete} ${m.title[hud.lang]}`, `+${m.xp} XP · ${hud.T.bridgeUnlocked}`, 'mint');
      } else if (bridgeJustLit) {
        audio.playBridgeIgnite();
        hud.toast(hud.T.bridgeUnlocked, '', 'cyan');
      }
      hud.renderChrome();
      persistProgress();
    }
    prevBridges = { ...diag.bridges };
    return diag;
  };

  const warpToActiveStation = () => {
    const diag = networkSim.diagnose();
    const targetId = diag.routeOk ? 'relay' : diag.dnsOk ? 'relay' : diag.gatewayOk ? 'dns' : diag.boardExitOk ? 'router' : 'pcb_spawn';
    const st = STATIONS[targetId] ?? STATIONS.pcb_spawn;
    physics.setSpawn(st.pos.x, st.pos.y + 0.35, st.pos.z + 1.8, Math.PI);
    physics.player.fuel = physics.player.maxFuel;
    hud.closeModals();
    cameraRig.snapToPlayer(physics.player);
    hud.toast(hud.T.warpedToast, st.title, 'cyan');
    persistProgress();
  };

  const hud = new GameHud({
    cameraRig,
    networkSim,
    questMgr,
    audio,
    callbacks: {
      action: name => pulse?.action(name),
      warpToStation: warpToActiveStation,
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
      resetGame: async () => {
        await saveStore.clear();
        seenVictory = false;
        networkSim.reset();
        questMgr.reset();
        physics.setSpawn(0, 0.2, 13.5, Math.PI);
        cameraRig.setFocus(null);
        cameraRig.setMode('chase');
        cameraRig.snapToPlayer(physics.player);
        prevBridges = { ...networkSim.diagnose().bridges };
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

  hud.setAppState(init.state);
  const initDiag = syncWorldAndQuests(false);
  if (initDiag.connected && !seenVictory) {
    seenVictory = true;
    persistProgress();
    setTimeout(() => { audio.playVictory(); hud.openVictory(); }, 500);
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
    } else if (it.kind === 'console') {
      cameraRig.setFocus(focusVec, astroVec);
      astronaut.setScanTarget(focusVec);
      hud.openConsole(it.data);
    } else if (it.kind === 'portal') {
      if (questMgr.allCompleted()) {
        audio.playVictory();
        hud.openVictory();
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
      warpToActiveStation();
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

    // Smooth keyboard yaw rotation with Q / E when not near interactable? Keep Q/ArrowLeft/Right for camera orbit!
    if (!hud.isModalOpen()) {
      const turn = (keys.has('KeyQ') ? 1 : 0) - (keys.has('KeyR') ? 1 : 0);
      if (turn) cameraRig.yaw += turn * dt * 1.9;
    }

    // Build camera-relative movement vector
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

    if (stepRes.launched) {
      audio.playBridgeIgnite();
      hud.toast(hud.T.jumpPadToast, '', 'mint');
    }
    if (stepRes.shocked) {
      audio.playError();
      hud.toast(hud.T.surgeHitToast, '', 'gold');
    }

    // Handle newly picked Codex Artifacts!
    if (stepRes.picked.length) {
      for (const col of stepRes.picked) {
        const art = questMgr.collectArtifact(col.id);
        if (art) {
          audio.playArtifact();
          hud.toast(hud.T.artifactFound, `${art.title[hud.lang]} (+${art.xp} XP)`, 'gold');
        }
      }
      syncWorldAndQuests(false);
      hud.renderChrome();
      persistProgress();
    }

    // Handle Space Autopilot Rescue notification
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
    questMgr,
    cameraRig,
    sector,
    astronaut,
    hud,
    telemetry,
    syncWorldAndQuests,
    interactWithNearest,
  };

  requestAnimationFrame(loop);
}

main().catch(e => {
  console.error(e.stack);
  document.body.innerHTML = `<div style="padding:3rem;color:#eef7fd;font-family:sans-serif"><h1>Failed to launch Digital Worlds</h1><pre>${e.message}</pre></div>`;
});
