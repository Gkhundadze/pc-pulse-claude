import * as THREE from 'three';

// 4-Mode Cosmic Camera System:
//   1. 'chase'    — 3rd-Person Space Explorer (over-the-shoulder / behind astronaut, spring-arm obstacle collision, Jetpack FOV punch)
//   2. 'tactical' — 3/4 Orbital Adventure View (elevated Tunic/Bastion style, super readable bridges & packet routes)
//   3. 'overview' — Cosmic Sector Star-Map (zoomed-out rotatable diorama of all 6 orbital stations)
//   4. 'focus'    — Automatic cinematic dialogue & hologram console framing (returns smoothly to user mode when closed)

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const CAMERA_MODES = ['chase', 'tactical', 'overview'];

export class CameraRig {
  constructor(camera, surfaceEl) {
    this.camera = camera;
    this.surface = surfaceEl;
    this.mode = 'chase';
    this.focusTarget = null; // { pos: Vector3, lookAt: Vector3 }

    this.yaw = 0;           // camera sits at +Z looking -Z across the entire orbital archipelago & Earth!
    this.pitch = 0.30;
    this.zoomScale = 1.0;

    this.overviewCenter = new THREE.Vector3(-4, 2, -26);
    this.overviewYaw = 0.28;
    this.overviewPitch = 0.54;
    this.overviewDist = 78;

    this.curPos = new THREE.Vector3(0, 6, 12);
    this.curLook = new THREE.Vector3(0, 1.4, 0);
    this.dragging = false;
    this.lastPtr = { x: 0, y: 0 };

    this.bindInput();
  }

  bindInput() {
    if (!this.surface) return;
    this.surface.addEventListener('pointerdown', e => {
      if (e.button === 2 || e.button === 0) {
        this.dragging = true;
        this.lastPtr = { x: e.clientX, y: e.clientY };
      }
    });
    window.addEventListener('pointerup', () => { this.dragging = false; });
    window.addEventListener('pointermove', e => {
      const locked = document.pointerLockElement === this.surface;
      if (!locked && !this.dragging) return;
      const dx = locked ? e.movementX : e.clientX - this.lastPtr.x;
      const dy = locked ? e.movementY : e.clientY - this.lastPtr.y;
      this.lastPtr = { x: e.clientX, y: e.clientY };
      if (this.focusTarget) return;

      const sens = locked ? 0.0024 : 0.0052;
      if (this.mode === 'overview') {
        this.overviewYaw -= dx * sens;
        this.overviewPitch = clamp(this.overviewPitch + dy * sens, 0.14, 1.38);
      } else {
        this.yaw -= dx * sens;
        const minP = this.mode === 'tactical' ? 0.35 : -0.18;
        const maxP = this.mode === 'tactical' ? 1.18 : 1.12;
        this.pitch = clamp(this.pitch + dy * sens, minP, maxP);
      }
    });

    this.surface.addEventListener('wheel', e => {
      e.preventDefault();
      if (this.mode === 'overview') {
        this.overviewDist = clamp(this.overviewDist + Math.sign(e.deltaY) * 4.5, 22, 115);
      } else {
        this.zoomScale = clamp(this.zoomScale + Math.sign(e.deltaY) * 0.11, 0.58, 1.75);
      }
    }, { passive: false });

    this.surface.addEventListener('dblclick', () => {
      if (this.mode === 'chase' && !this.focusTarget) {
        if (document.pointerLockElement === this.surface) document.exitPointerLock?.();
        else this.surface.requestPointerLock?.();
      }
    });
  }

  setMode(mode) {
    if (!CAMERA_MODES.includes(mode)) return this.mode;
    this.mode = mode;
    this.zoomScale = 1.0;
    if (mode !== 'chase' && document.pointerLockElement === this.surface) {
      document.exitPointerLock?.();
    }
    if (mode === 'tactical') this.pitch = clamp(this.pitch, 0.58, 0.95);
    if (mode === 'chase') this.pitch = clamp(this.pitch, 0.22, 0.55);
    return this.mode;
  }

  cycleMode() {
    const idx = (CAMERA_MODES.indexOf(this.mode) + 1) % CAMERA_MODES.length;
    return this.setMode(CAMERA_MODES[idx]);
  }

  setFocus(targetPos, astronautPos) {
    if (!targetPos) {
      this.focusTarget = null;
      return;
    }
    if (document.pointerLockElement === this.surface) document.exitPointerLock?.();
    const mid = new THREE.Vector3().addVectors(targetPos, astronautPos).multiplyScalar(0.5);
    mid.y += 1.05;
    const toAstro = new THREE.Vector3().subVectors(astronautPos, targetPos);
    toAstro.y = 0;
    if (toAstro.lengthSq() < 0.01) toAstro.set(0, 0, 1);
    toAstro.normalize();
    const side = new THREE.Vector3(-toAstro.z, 0, toAstro.x);
    const camPos = mid.clone().addScaledVector(toAstro, 3.6).addScaledVector(side, 2.5).add(new THREE.Vector3(0, 1.45, 0));
    this.focusTarget = { pos: camPos, lookAt: mid };
  }

  // Forward/Right movement basis vectors on XZ plane so WASD always matches what the player sees!
  movementBasis() {
    const activeYaw = this.mode === 'overview' ? this.overviewYaw : this.yaw;
    // Camera sits at +sin(yaw), +cos(yaw) relative to target, so camera looks along (-sin(yaw), -cos(yaw))
    const fwdX = -Math.sin(activeYaw), fwdZ = -Math.cos(activeYaw);
    const rightX = Math.cos(activeYaw), rightZ = -Math.sin(activeYaw);
    return { fwdX, fwdZ, rightX, rightZ };
  }

  snapToPlayer(player) {
    this.curLook.set(player.x, player.y + 1.35, player.z);
    const d = 6.6;
    this.curPos.set(
      player.x + Math.sin(this.yaw) * Math.cos(this.pitch) * d,
      player.y + 1.5 + Math.sin(this.pitch) * d,
      player.z + Math.cos(this.yaw) * Math.cos(this.pitch) * d,
    );
    this.camera.position.copy(this.curPos);
    this.camera.lookAt(this.curLook);
  }

  update(dt, player, physics) {
    let wantPos = new THREE.Vector3();
    let wantLook = new THREE.Vector3();
    let wantFov = 52;

    if (this.focusTarget) {
      wantPos.copy(this.focusTarget.pos);
      wantLook.copy(this.focusTarget.lookAt);
      wantFov = 45;
    } else if (this.mode === 'overview') {
      wantLook.copy(this.overviewCenter);
      const cp = Math.cos(this.overviewPitch), sp = Math.sin(this.overviewPitch);
      wantPos.set(
        wantLook.x + Math.sin(this.overviewYaw) * cp * this.overviewDist,
        wantLook.y + sp * this.overviewDist,
        wantLook.z + Math.cos(this.overviewYaw) * cp * this.overviewDist,
      );
      wantFov = 46;
    } else if (this.mode === 'tactical') {
      const dist = 15.8 * this.zoomScale;
      const pitch = clamp(this.pitch, 0.52, 1.08);
      wantLook.set(player.x, player.y + 1.1, player.z);
      wantPos.set(
        wantLook.x + Math.sin(this.yaw) * Math.cos(pitch) * dist,
        wantLook.y + Math.sin(pitch) * dist,
        wantLook.z + Math.cos(this.yaw) * Math.cos(pitch) * dist,
      );
      wantFov = 47;
    } else {
      // 'chase': 3rd-Person Space Explorer with subtle over-shoulder framing & spring-arm collision
      const dist = 6.2 * this.zoomScale;
      const shoulderX = Math.cos(this.yaw) * 0.42;
      const shoulderZ = -Math.sin(this.yaw) * 0.42;
      wantLook.set(player.x + shoulderX * 0.65, player.y + 1.42, player.z + shoulderZ * 0.65);

      const rawX = wantLook.x + Math.sin(this.yaw) * Math.cos(this.pitch) * dist;
      const rawY = wantLook.y + Math.sin(this.pitch) * dist;
      const rawZ = wantLook.z + Math.cos(this.yaw) * Math.cos(this.pitch) * dist;

      const frac = physics ? physics.raycastFraction(wantLook.x, wantLook.y, wantLook.z, rawX, rawY, rawZ) : 1;
      wantPos.set(
        wantLook.x + (rawX - wantLook.x) * frac,
        wantLook.y + (rawY - wantLook.y) * frac,
        wantLook.z + (rawZ - wantLook.z) * frac,
      );
      const speed = Math.hypot(player.vx, player.vz);
      wantFov = 52 + (player.jetpacking ? 6.5 : 0) + Math.min(4.5, speed * 0.35);
    }

    const smoothPos = Math.min(1, dt * (this.focusTarget ? 6.5 : this.mode === 'chase' ? 12.5 : 8.0));
    const smoothLook = Math.min(1, dt * 14.0);
    this.curPos.lerp(wantPos, smoothPos);
    this.curLook.lerp(wantLook, smoothLook);

    this.camera.position.copy(this.curPos);
    this.camera.lookAt(this.curLook);

    if (Math.abs(this.camera.fov - wantFov) > 0.05) {
      this.camera.fov += (wantFov - this.camera.fov) * Math.min(1, dt * 7.0);
      this.camera.updateProjectionMatrix();
    }
  }
}
