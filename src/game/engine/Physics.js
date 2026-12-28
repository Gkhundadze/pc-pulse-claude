// Deterministic 3D cosmic platformer & exploration physics engine:
// Supports circular orbital decks, rectangular platforms, inclined 3D Hard-Light Bridges (toggleable),
// solid obstacle push-out, Jetpack flight & fuel, coyote-time jumps, camera raycasts, and space-fall rescue.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class PhysicsWorld {
  constructor() {
    this.surfaces = [];     // walkable decks & light-bridges
    this.obstacles = [];    // solid cylinders / boxes that push the capsule horizontally
    this.interactables = []; // NPCs, consoles, portals
    this.collectibles = []; // floating codex shards
    this.jumpPads = [];     // plasma launch pads that propel the astronaut to higher decks

    this.player = {
      x: 0, y: 1.2, z: 0,
      vx: 0, vy: 0, vz: 0,
      yaw: 0,
      radius: 0.44,
      height: 1.75,
      grounded: false,
      coyote: 0,
      surfaceId: null,
      floorY: 0,
      fuel: 100,
      maxFuel: 100,
      jetpacking: false,
      sprinting: false,
      justLanded: 0,
      rescuedCount: 0,
      rescueFlash: 0,
      lastSafe: { x: 0, y: 0.6, z: 0 },
    };

    // Tuned low-gravity space-station feel (responsive, zero floaty frustration, fun jetpack!)
    this.cfg = {
      gravity: 21.5,
      walkSpeed: 7.4,
      sprintSpeed: 11.2,
      accelGround: 28.0,
      accelAir: 13.5,
      frictionGround: 16.0,
      dragAir: 2.2,
      jumpVel: 10.2,
      jetAccel: 42.0,
      jetMaxVy: 11.8,
      jetBurnRate: 30.0,     // ~3.3 seconds of strong continuous climb
      jetRegenGround: 65.0,
      jetRegenAir: 10.0,
      stepHeight: 0.68,
      voidY: -13.5,
    };
  }

  clear() {
    this.surfaces.length = 0;
    this.obstacles.length = 0;
    this.interactables.length = 0;
    this.collectibles.length = 0;
    this.jumpPads.length = 0;
  }

  addJumpPad({ id, x, y, z, radius = 1.35, vx = 0, vy = 16.5, vz = 0 }) {
    const jp = { id, x, y, z, radius, vx, vy, vz, cooldown: 0 };
    this.jumpPads.push(jp);
    return jp;
  }

  setSpawn(x, y, z, yaw = 0) {
    const p = this.player;
    p.x = x; p.y = y; p.z = z;
    p.vx = p.vy = p.vz = 0;
    p.yaw = yaw;
    p.lastSafe = { x, y, z };
  }

  // Circular orbital station deck: top surface at `y`, thickness `thickness`
  addDiscDeck({ id, x, y, z, radius, thickness = 1.4, safe = true, enabled = true }) {
    const s = { kind: 'disc', id, x, y, z, radius, thickness, safe, enabled };
    this.surfaces.push(s);
    return s;
  }

  // Axis-aligned or yaw-rotated rectangular platform / secret ledge
  addBoxDeck({ id, x, y, z, w, d, yaw = 0, thickness = 1.2, safe = true, enabled = true }) {
    const c = Math.cos(-yaw), sn = Math.sin(-yaw);
    const s = { kind: 'box', id, x, y, z, hw: w * 0.5, hd: d * 0.5, c, sn, thickness, safe, enabled };
    this.surfaces.push(s);
    return s;
  }

  // 3D Hard-Light Data Bridge connecting two 3D points A -> B (supports slope/elevation change & live toggle!)
  addBridge({ id, ax, ay, az, bx, by, bz, width = 3.0, thickness = 0.7, enabled = true }) {
    const dx = bx - ax, dz = bz - az;
    const lenXZ = Math.max(0.001, Math.hypot(dx, dz));
    const s = {
      kind: 'bridge', id,
      ax, ay, az, bx, by, bz,
      ux: dx / lenXZ, uz: dz / lenXZ,
      lenXZ,
      hw: width * 0.5,
      thickness,
      safe: false, // rescues prefer solid station decks
      enabled,
    };
    this.surfaces.push(s);
    return s;
  }

  setSurfaceEnabled(id, enabled) {
    for (const s of this.surfaces) if (s.id === id) s.enabled = !!enabled;
  }

  // Solid cylinder obstacle (router spires, pillars, NPC pedestals, hologram consoles)
  addCylinderObstacle({ id, x, y, z, radius, height }) {
    const o = { kind: 'cyl', id, x, y, z, radius, height };
    this.obstacles.push(o);
    return o;
  }

  addInteractable({ id, kind, x, y, z, radius = 2.7, label, data = null, enabled = true }) {
    const it = { id, kind, x, y, z, radius, label, data, enabled };
    this.interactables.push(it);
    return it;
  }

  addCollectible({ id, x, y, z, radius = 1.25, collected = false, data = null }) {
    const c = { id, x, y, z, radius, collected, data };
    this.collectibles.push(c);
    return c;
  }

  // Evaluates surface top height at (px, pz) if (px, pz) lies within the surface footprint (expanded by pad)
  surfaceHeightAt(s, px, pz, pad = 0) {
    if (!s.enabled) return null;
    if (s.kind === 'disc') {
      const d2 = (px - s.x) ** 2 + (pz - s.z) ** 2;
      return d2 <= (s.radius + pad) ** 2 ? s.y : null;
    }
    if (s.kind === 'box') {
      const rx = (px - s.x) * s.c - (pz - s.z) * s.sn;
      const rz = (px - s.x) * s.sn + (pz - s.z) * s.c;
      return Math.abs(rx) <= s.hw + pad && Math.abs(rz) <= s.hd + pad ? s.y : null;
    }
    if (s.kind === 'bridge') {
      const rx = px - s.ax, rz = pz - s.az;
      const along = rx * s.ux + rz * s.uz;
      const perp = Math.abs(-rx * s.uz + rz * s.ux);
      if (along < -pad || along > s.lenXZ + pad || perp > s.hw + pad) return null;
      const t = clamp(along / s.lenXZ, 0, 1);
      return s.ay + (s.by - s.ay) * t;
    }
    return null;
  }

  // Highest valid floor beneath or within stepHeight of `py`
  findFloor(px, py, pz, radius = 0.28) {
    let bestY = -Infinity, bestSurf = null;
    for (const s of this.surfaces) {
      const top = this.surfaceHeightAt(s, px, pz, radius);
      if (top === null) continue;
      if (top <= py + this.cfg.stepHeight && top > bestY) {
        bestY = top;
        bestSurf = s;
      }
    }
    return bestSurf ? { y: bestY, surface: bestSurf } : null;
  }

  // Advances character physics by fixed/clamped dt.
  // input: { moveX, moveZ (world-space desired dir, -1..1), jumpPressed, jumpHeld, jetHeld, sprint }
  step(dt, input = {}) {
    const p = this.player, c = this.cfg;
    const subSteps = dt > 0.025 ? 2 : 1;
    const h = Math.min(0.05, dt) / subSteps;
    const picked = [];

    for (let stepIdx = 0; stepIdx < subSteps; stepIdx++) {
      const mx = input.moveX ?? 0, mz = input.moveZ ?? 0;
      const mLen = Math.hypot(mx, mz);
      const nx = mLen > 1e-4 ? mx / mLen : 0;
      const nz = mLen > 1e-4 ? mz / mLen : 0;
      const mag = Math.min(1, mLen);

      p.sprinting = !!(input.sprint && mag > 0.15);
      const targetSpeed = (p.sprinting ? c.sprintSpeed : c.walkSpeed) * mag;
      const accel = p.grounded ? c.accelGround : c.accelAir;

      if (mag > 0.02) {
        p.vx += (nx * targetSpeed - p.vx) * Math.min(1, accel * h);
        p.vz += (nz * targetSpeed - p.vz) * Math.min(1, accel * h);
        // Smoothly rotate astronaut toward movement vector
        const wantYaw = Math.atan2(nx, nz);
        let diff = ((wantYaw - p.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        p.yaw += diff * Math.min(1, 14 * h);
      } else {
        const damp = Math.max(0, 1 - (p.grounded ? c.frictionGround : c.dragAir) * h);
        p.vx *= damp;
        p.vz *= damp;
      }

      // Coyote jump
      if (p.grounded) p.coyote = 0.16;
      else p.coyote = Math.max(0, p.coyote - h);

      if (input.jumpPressed && stepIdx === 0 && p.coyote > 0) {
        p.vy = c.jumpVel;
        p.grounded = false;
        p.coyote = 0;
      }

      // Jetpack thrust (when airborne & holding Space/Jetpack, or explicit F boost)
      const wantJet = !!(input.jetHeld || (!p.grounded && input.jumpHeld && p.vy < 6.8 && p.coyote <= 0));
      if (wantJet && p.fuel > 1.5) {
        if (p.grounded) p.vy = Math.max(p.vy, 3.4);
        p.jetpacking = true;
        p.grounded = false;
        p.vy = Math.min(c.jetMaxVy, p.vy + c.jetAccel * h);
        p.fuel = Math.max(0, p.fuel - c.jetBurnRate * h);
      } else {
        p.jetpacking = false;
        const regen = p.grounded ? c.jetRegenGround : c.jetRegenAir;
        p.fuel = Math.min(p.maxFuel, p.fuel + regen * h);
      }

      // Gravity
      if (!p.grounded) {
        p.vy -= c.gravity * h;
        // Variable jump cut when button released early
        if (!input.jumpHeld && !p.jetpacking && p.vy > 3.5) p.vy -= c.gravity * 0.85 * h;
      }

      // Integrate horizontal + resolve solid obstacles & platform side walls
      const prevY = p.y;
      p.x += p.vx * h;
      p.z += p.vz * h;

      for (const o of this.obstacles) {
        if (p.y >= o.y + o.height || p.y + p.height <= o.y) continue;
        const dx = p.x - o.x, dz = p.z - o.z;
        const dist = Math.hypot(dx, dz), minD = p.radius + o.radius;
        if (dist < minD) {
          const ux = dist > 1e-5 ? dx / dist : 1, uz = dist > 1e-5 ? dz / dist : 0;
          p.x = o.x + ux * minD;
          p.z = o.z + uz * minD;
          const vn = p.vx * ux + p.vz * uz;
          if (vn < 0) { p.vx -= vn * ux; p.vz -= vn * uz; }
        }
      }

      // Integrate vertical + deck landing
      p.y += p.vy * h;
      const floor = this.findFloor(p.x, prevY, p.z, p.radius * 0.62);
      const wasGrounded = p.grounded;
      p.grounded = false;
      p.surfaceId = null;

      if (floor) {
        p.floorY = floor.y;
        const snapTol = wasGrounded && p.vy <= 0 ? 0.36 : 0.08;
        if (!p.jetpacking && p.vy <= 0.02 && p.y <= floor.y + snapTol && prevY >= floor.y - 0.55) {
          if (!wasGrounded && p.vy < -3.5) p.justLanded = Math.min(1, -p.vy / 12);
          p.y = floor.y;
          p.vy = 0;
          p.grounded = true;
          p.surfaceId = floor.surface.id;
          if (floor.surface.safe) {
            // Keep safe respawn point slightly inset from deck edge
            const s = floor.surface;
            if (s.kind === 'disc') {
              const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), maxR = Math.max(0.5, s.radius - 1.4);
              p.lastSafe = d > maxR ? { x: s.x + (dx / d) * maxR, y: floor.y + 0.15, z: s.z + (dz / d) * maxR } : { x: p.x, y: floor.y + 0.15, z: p.z };
            } else {
              p.lastSafe = { x: p.x, y: floor.y + 0.15, z: p.z };
            }
          }
        }
      } else {
        // Below floor projection for blob shadow
        const below = this.findFloor(p.x, p.y, p.z, 0.1);
        p.floorY = below ? below.y : -999;
      }

      // Autopilot Emergency Rescue if astronaut drifts into deep space
      if (p.y < c.voidY) {
        p.x = p.lastSafe.x;
        p.y = p.lastSafe.y + 1.4;
        p.z = p.lastSafe.z;
        p.vx = p.vy = p.vz = 0;
        p.fuel = p.maxFuel;
        p.rescuedCount++;
        p.rescueFlash = 1.0;
      }

      p.justLanded = Math.max(0, p.justLanded - h * 3.2);
      p.rescueFlash = Math.max(0, p.rescueFlash - h * 1.4);
    }

    // Plasma Jump-Pads check
    let launched = false;
    for (const jp of this.jumpPads) {
      jp.cooldown = Math.max(0, jp.cooldown - dt);
      if (jp.cooldown > 0) continue;
      const dXZ = Math.hypot(p.x - jp.x, p.z - jp.z);
      if (dXZ <= jp.radius && Math.abs(p.y - jp.y) < 1.2) {
        p.vx = jp.vx;
        p.vy = jp.vy;
        p.vz = jp.vz;
        p.grounded = false;
        p.fuel = p.maxFuel;
        jp.cooldown = 0.65;
        launched = true;
      }
    }

    // Collectibles pickup check
    for (const col of this.collectibles) {
      if (col.collected) continue;
      const d = Math.hypot(p.x - col.x, (p.y + 0.85) - col.y, p.z - col.z);
      if (d <= col.radius + p.radius) {
        col.collected = true;
        picked.push(col);
      }
    }

    return { picked, launched };
  }

  // Finds best nearby interactable (`[E]`) weighted by distance & facing angle
  nearestInteractable() {
    const p = this.player;
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    let best = null, bestScore = Infinity;
    for (const it of this.interactables) {
      if (!it.enabled) continue;
      const dx = it.x - p.x, dy = it.y - (p.y + 0.9), dz = it.z - p.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > it.radius) continue;
      const horiz = Math.hypot(dx, dz);
      const dot = horiz > 0.05 ? (dx / horiz) * fx + (dz / horiz) * fz : 1;
      const score = dist * (1.25 - 0.35 * dot);
      if (score < bestScore) { bestScore = score; best = it; }
    }
    return best;
  }

  // Camera spring-arm raycast against solid cylinder obstacles & platform slabs (returns 0..1 safe fraction)
  raycastFraction(ox, oy, oz, tx, ty, tz) {
    let minT = 1.0;
    const dx = tx - ox, dy = ty - oy, dz = tz - oz;

    // Check cylinder obstacles
    const a = dx * dx + dz * dz;
    if (a > 1e-6) {
      for (const o of this.obstacles) {
        const r = o.radius + 0.25;
        const fx = ox - o.x, fz = oz - o.z;
        const b = 2 * (fx * dx + fz * dz);
        const c = fx * fx + fz * fz - r * r;
        const disc = b * b - 4 * a * c;
        if (disc < 0) continue;
        const t = (-b - Math.sqrt(disc)) / (2 * a);
        if (t > 0.05 && t < minT) {
          const hitY = oy + dy * t;
          if (hitY >= o.y && hitY <= o.y + o.height) minT = t;
        }
      }
    }

    // Prevent camera dipping through the underside/top of solid orbital decks
    if (Math.abs(dy) > 1e-4) {
      for (const s of this.surfaces) {
        if (!s.enabled || s.kind === 'bridge') continue;
        const top = s.y + 0.22;
        if ((oy > top && ty < top)) {
          const t = (top - oy) / dy;
          if (t > 0.05 && t < minT) {
            const hx = ox + dx * t, hz = oz + dz * t;
            if (this.surfaceHeightAt(s, hx, hz, 0.1) !== null) minT = t;
          }
        }
      }
    }
    return clamp(minT, 0.18, 1.0);
  }
}
