// Deterministic 3D Motherboard District & Cosmic Node Physics Engine:
// Supports PCB decks, chip rooftops, inclined Hard-Light & Copper Bridges, Moving DMA Shuttles,
// Copper Bus Speed-Boost Lanes, Cooling Fan Updraft Vortices, Voltage Surge Knockback Hazards,
// box & cylinder SMD component obstacles, Plasma Jump-Pads, Jetpack flight, and safe rescue.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class PhysicsWorld {
  constructor() {
    this.surfaces = [];      // static decks, chip roofs, bridges, & moving shuttles
    this.obstacles = [];     // cylinder & box obstacles (capacitors, coils, chip walls, RJ-45 shell)
    this.interactables = []; // NPCs, mission beacons, physical switches, hologram consoles
    this.collectibles = [];  // codex shards
    this.jumpPads = [];      // plasma launch pads
    this.speedZones = [];    // copper bus lanes that give 1.75x hover-surf speed boost!
    this.updrafts = [];      // cooling fan vertical airflow columns
    this.hazards = [];       // moving voltage surge pulses on unshielded traces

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
      onSpeedTrace: false,
      inUpdraft: false,
      shockTimer: 0,
      justLanded: 0,
      rescuedCount: 0,
      rescueFlash: 0,
      lastSafe: { x: 0, y: 0.6, z: 0 },
    };

    this.cfg = {
      gravity: 21.5,
      walkSpeed: 7.8,
      sprintSpeed: 11.6,
      traceBoostMult: 1.68,
      accelGround: 28.0,
      accelAir: 14.0,
      frictionGround: 16.0,
      dragAir: 2.2,
      jumpVel: 10.2,
      jetAccel: 42.0,
      jetMaxVy: 11.8,
      jetBurnRate: 28.0,
      jetRegenGround: 65.0,
      jetRegenAir: 10.0,
      stepHeight: 0.72,
      voidY: -13.5,
    };
  }

  clear() {
    this.surfaces.length = 0;
    this.obstacles.length = 0;
    this.interactables.length = 0;
    this.collectibles.length = 0;
    this.jumpPads.length = 0;
    this.speedZones.length = 0;
    this.updrafts.length = 0;
    this.hazards.length = 0;
  }

  setSpawn(x, y, z, yaw = 0) {
    const p = this.player;
    p.x = x; p.y = y; p.z = z;
    p.vx = p.vy = p.vz = 0;
    p.yaw = yaw;
    p.lastSafe = { x, y, z };
  }

  addDiscDeck({ id, x, y, z, radius, thickness = 1.4, safe = true, enabled = true }) {
    const s = { kind: 'disc', id, x, y, z, radius, thickness, safe, enabled, dx: 0, dy: 0, dz: 0 };
    this.surfaces.push(s);
    return s;
  }

  addBoxDeck({ id, x, y, z, w, d, yaw = 0, thickness = 1.2, safe = true, enabled = true, solidSides = false, baseY = 0 }) {
    const c = Math.cos(-yaw), sn = Math.sin(-yaw);
    const s = { kind: 'box', id, x, y, z, hw: w * 0.5, hd: d * 0.5, c, sn, thickness, safe, enabled, dx: 0, dy: 0, dz: 0 };
    this.surfaces.push(s);
    if (solidSides && y - baseY > this.cfg.stepHeight) {
      this.addBoxObstacle({ id: `wall_${id}`, x, y: baseY, z, w, d, height: y - baseY - 0.12, yaw });
    }
    return s;
  }

  // Moving DMA Bus Shuttle platform that carries the player seamlessly along A <-> B!
  addMovingDeck({ id, ax, ay, az, bx, by, bz, w = 3.8, d = 3.8, speed = 0.7, phase = 0, enabled = true }) {
    const s = {
      kind: 'box',
      moving: true,
      id,
      x: ax, y: ay, z: az,
      ax, ay, az, bx, by, bz,
      hw: w * 0.5, hd: d * 0.5,
      c: 1, sn: 0,
      speed, phase,
      t: phase,
      dx: 0, dy: 0, dz: 0,
      safe: false,
      enabled,
    };
    this.surfaces.push(s);
    return s;
  }

  addBridge({ id, ax, ay, az, bx, by, bz, width = 3.2, thickness = 0.7, enabled = true }) {
    const dx = bx - ax, dz = bz - az;
    const lenXZ = Math.max(0.001, Math.hypot(dx, dz));
    const s = {
      kind: 'bridge', id,
      ax, ay, az, bx, by, bz,
      ux: dx / lenXZ, uz: dz / lenXZ,
      lenXZ,
      hw: width * 0.5,
      thickness,
      safe: false,
      enabled,
      dx: 0, dy: 0, dz: 0,
    };
    this.surfaces.push(s);
    return s;
  }

  setSurfaceEnabled(id, enabled) {
    for (const s of this.surfaces) if (s.id === id) s.enabled = !!enabled;
  }

  addCylinderObstacle({ id, x, y, z, radius, height }) {
    const o = { kind: 'cyl', id, x, y, z, radius, height };
    this.obstacles.push(o);
    return o;
  }

  addBoxObstacle({ id, x, y, z, w, d, height, yaw = 0 }) {
    const c = Math.cos(-yaw), sn = Math.sin(-yaw);
    const o = { kind: 'box', id, x, y, z, hw: w * 0.5, hd: d * 0.5, height, c, sn, invC: Math.cos(yaw), invSn: Math.sin(yaw) };
    this.obstacles.push(o);
    return o;
  }

  // Copper PCB Bus Speed-Boost Zone (axis-aligned or segment strip)
  addSpeedZone({ id, ax, az, bx, bz, width = 2.6, y = 0, enabled = true }) {
    const dx = bx - ax, dz = bz - az;
    const len = Math.max(0.001, Math.hypot(dx, dz));
    const z = { id, ax, az, bx, bz, ux: dx / len, uz: dz / len, len, hw: width * 0.5, y, enabled };
    this.speedZones.push(z);
    return z;
  }

  // Cooling Fan Vertical Airflow Column (lifts astronaut smoothly to upper chip rooftops!)
  addUpdraft({ id, x, y, z, radius = 2.1, height = 6.5, liftAccel = 36.0, maxVy = 8.4, enabled = true }) {
    const u = { id, x, y, z, radius, height, liftAccel, maxVy, enabled };
    this.updrafts.push(u);
    return u;
  }

  // Moving High-Voltage Surge Pulse along a damaged trace (knocks player back if active!)
  addSurgeHazard({ id, ax, y, az, bx, bz, radius = 1.15, speed = 0.55, phase = 0, active = true }) {
    const hz = { id, ax, y, az, bx, bz, x: ax, z: az, radius, speed, t: phase, active };
    this.hazards.push(hz);
    return hz;
  }

  addJumpPad({ id, x, y, z, radius = 1.35, vx = 0, vy = 16.5, vz = 0 }) {
    const jp = { id, x, y, z, radius, vx, vy, vz, cooldown: 0 };
    this.jumpPads.push(jp);
    return jp;
  }

  addInteractable({ id, kind, x, y, z, radius = 2.8, label, data = null, enabled = true }) {
    const it = { id, kind, x, y, z, radius, label, data, enabled };
    this.interactables.push(it);
    return it;
  }

  addCollectible({ id, x, y, z, radius = 1.3, collected = false, data = null }) {
    const c = { id, x, y, z, radius, collected, data };
    this.collectibles.push(c);
    return c;
  }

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

  isOnSpeedZone(px, py, pz) {
    for (const z of this.speedZones) {
      if (!z.enabled || Math.abs(py - z.y) > 0.85) continue;
      const rx = px - z.ax, rz = pz - z.az;
      const along = rx * z.ux + rz * z.uz;
      const perp = Math.abs(-rx * z.uz + rz * z.ux);
      if (along >= -0.3 && along <= z.len + 0.3 && perp <= z.hw) return true;
    }
    return false;
  }

  step(dt, input = {}) {
    const p = this.player, c = this.cfg;
    const clampedDt = Math.min(0.05, dt);

    // 1. Advance Moving DMA Shuttles first and carry player if standing on one!
    for (const s of this.surfaces) {
      if (!s.moving || !s.enabled) continue;
      s.t += clampedDt * s.speed;
      const wave = 0.5 - 0.5 * Math.cos(s.t * Math.PI); // smooth ease-in-out ping-pong 0..1
      const nx = s.ax + (s.bx - s.ax) * wave;
      const ny = s.ay + (s.by - s.ay) * wave;
      const nz = s.az + (s.bz - s.az) * wave;
      s.dx = nx - s.x; s.dy = ny - s.y; s.dz = nz - s.z;
      s.x = nx; s.y = ny; s.z = nz;
      if (p.grounded && p.surfaceId === s.id) {
        p.x += s.dx;
        p.y += s.dy;
        p.z += s.dz;
      }
    }

    // 2. Advance Moving Voltage Surge Hazards
    let shocked = false;
    p.shockTimer = Math.max(0, p.shockTimer - clampedDt);
    for (const hz of this.hazards) {
      if (!hz.active) continue;
      hz.t = (hz.t + clampedDt * hz.speed) % 1;
      hz.x = hz.ax + (hz.bx - hz.ax) * hz.t;
      hz.z = hz.az + (hz.bz - hz.az) * hz.t;
      if (p.shockTimer <= 0) {
        const d = Math.hypot(p.x - hz.x, (p.y + 0.6) - hz.y, p.z - hz.z);
        if (d < hz.radius + p.radius) {
          const kx = p.x - hz.x, kz = p.z - hz.z, kl = Math.max(0.01, Math.hypot(kx, kz));
          p.vx = (kx / kl) * 11.5;
          p.vz = (kz / kl) * 11.5;
          p.vy = 5.6;
          p.grounded = false;
          p.shockTimer = 0.75;
          shocked = true;
        }
      }
    }

    const subSteps = clampedDt > 0.025 ? 2 : 1;
    const h = clampedDt / subSteps;
    const picked = [];

    for (let stepIdx = 0; stepIdx < subSteps; stepIdx++) {
      p.onSpeedTrace = p.grounded && this.isOnSpeedZone(p.x, p.y, p.z);
      const boost = p.onSpeedTrace ? c.traceBoostMult : 1.0;

      const mx = input.moveX ?? 0, mz = input.moveZ ?? 0;
      const mLen = Math.hypot(mx, mz);
      const nx = mLen > 1e-4 ? mx / mLen : 0;
      const nz = mLen > 1e-4 ? mz / mLen : 0;
      const mag = Math.min(1, mLen);

      p.sprinting = !!(input.sprint && mag > 0.15) || p.onSpeedTrace;
      const baseSpd = (input.sprint ? c.sprintSpeed : c.walkSpeed) * boost;
      const targetSpeed = baseSpd * mag;
      const accel = p.grounded ? c.accelGround : c.accelAir;

      if (mag > 0.02 && p.shockTimer < 0.45) {
        p.vx += (nx * targetSpeed - p.vx) * Math.min(1, accel * h);
        p.vz += (nz * targetSpeed - p.vz) * Math.min(1, accel * h);
        const wantYaw = Math.atan2(nx, nz);
        const diff = ((wantYaw - p.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        p.yaw += diff * Math.min(1, 14 * h);
      } else if (p.shockTimer < 0.45) {
        const damp = Math.max(0, 1 - (p.grounded ? c.frictionGround : c.dragAir) * h);
        p.vx *= damp;
        p.vz *= damp;
      }

      if (p.grounded) p.coyote = 0.16;
      else p.coyote = Math.max(0, p.coyote - h);

      if (input.jumpPressed && stepIdx === 0 && p.coyote > 0) {
        p.vy = c.jumpVel;
        p.grounded = false;
        p.coyote = 0;
      }

      // Cooling Fan Updraft Vortex check
      p.inUpdraft = false;
      for (const u of this.updrafts) {
        if (!u.enabled) continue;
        if (p.y >= u.y - 0.3 && p.y <= u.y + u.height && Math.hypot(p.x - u.x, p.z - u.z) <= u.radius) {
          p.inUpdraft = true;
          p.grounded = false;
          p.vy = Math.min(u.maxVy, p.vy + u.liftAccel * h);
          p.fuel = Math.min(p.maxFuel, p.fuel + 35 * h);
        }
      }

      // Jetpack thrust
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

      if (!p.grounded && !p.inUpdraft) {
        p.vy -= c.gravity * h;
        if (!input.jumpHeld && !p.jetpacking && p.vy > 3.5) p.vy -= c.gravity * 0.85 * h;
      }

      // Horizontal integration + cylinder/box obstacle & raised-surface wall resolution
      const prevY = p.y;
      p.x += p.vx * h;
      p.z += p.vz * h;

      const pushOutBox = (ox, oz, hw, hd, cCos, cSin, invC, invSn) => {
        const rx = (p.x - ox) * cCos - (p.z - oz) * cSin;
        const rz = (p.x - ox) * cSin + (p.z - oz) * cCos;
        const cx = clamp(rx, -hw, hw), cz = clamp(rz, -hd, hd);
        const dx = rx - cx, dz = rz - cz;
        const d = Math.hypot(dx, dz);
        if (d < p.radius) {
          let nlx = 0, nlz = 0;
          if (d > 1e-5) {
            nlx = dx / d; nlz = dz / d;
          } else {
            const pxPen = hw - Math.abs(rx), pzPen = hd - Math.abs(rz);
            if (pxPen < pzPen) nlx = rx >= 0 ? 1 : -1;
            else nlz = rz >= 0 ? 1 : -1;
          }
          const targetLx = cx + nlx * p.radius;
          const targetLz = cz + nlz * p.radius;
          p.x = ox + targetLx * invC - targetLz * invSn;
          p.z = oz + targetLx * invSn + targetLz * invC;
          const wnx = nlx * invC - nlz * invSn;
          const wnz = nlx * invSn + nlz * invC;
          const vn = p.vx * wnx + p.vz * wnz;
          if (vn < 0) { p.vx -= vn * wnx; p.vz -= vn * wnz; }
        }
      };

      const pushOutCyl = (ox, oz, radius) => {
        const dx = p.x - ox, dz = p.z - oz;
        const dist = Math.hypot(dx, dz), minD = p.radius + radius;
        if (dist < minD) {
          const ux = dist > 1e-5 ? dx / dist : 1, uz = dist > 1e-5 ? dz / dist : 0;
          p.x = ox + ux * minD;
          p.z = oz + uz * minD;
          const vn = p.vx * ux + p.vz * uz;
          if (vn < 0) { p.vx -= vn * ux; p.vz -= vn * uz; }
        }
      };

      for (const o of this.obstacles) {
        if (p.y >= o.y + o.height || p.y + p.height <= o.y) continue;
        if (o.kind === 'cyl') pushOutCyl(o.x, o.z, o.radius);
        else if (o.kind === 'box') pushOutBox(o.x, o.z, o.hw, o.hd, o.c, o.sn, o.invC, o.invSn);
      }

      // Automatic solid side-walls for every raised deck / stair step above player's stepHeight!
      for (const s of this.surfaces) {
        if (!s.enabled || s.kind === 'bridge') continue;
        const bottomY = s.y - (s.thickness ?? 1.2);
        if (s.y > prevY + c.stepHeight && prevY + p.height > bottomY && prevY < s.y) {
          if (s.kind === 'box') pushOutBox(s.x, s.z, s.hw, s.hd, s.c, s.sn, s.c, -s.sn);
          else if (s.kind === 'disc') pushOutCyl(s.x, s.z, s.radius);
        }
      }

      // Vertical integration + deck landing
      p.y += p.vy * h;
      const floor = this.findFloor(p.x, prevY, p.z, p.radius * 0.62);
      const wasGrounded = p.grounded;
      p.grounded = false;
      p.surfaceId = null;

      if (floor) {
        p.floorY = floor.y;
        const snapTol = wasGrounded && p.vy <= 0 ? 0.40 : 0.08;
        if (!p.jetpacking && !p.inUpdraft && p.vy <= 0.02 && p.y <= floor.y + snapTol && prevY >= floor.y - c.stepHeight - 0.04) {
          if (!wasGrounded && p.vy < -3.5) p.justLanded = Math.min(1, -p.vy / 12);
          p.y = floor.y;
          p.vy = 0;
          p.grounded = true;
          p.surfaceId = floor.surface.id;
          if (floor.surface.safe) {
            p.lastSafe = { x: p.x, y: floor.y + 0.15, z: p.z };
          }
        }
      } else {
        const below = this.findFloor(p.x, p.y, p.z, 0.1);
        p.floorY = below ? below.y : -999;
      }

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

    let launched = false;
    for (const jp of this.jumpPads) {
      jp.cooldown = Math.max(0, jp.cooldown - clampedDt);
      if (jp.cooldown > 0) continue;
      if (Math.hypot(p.x - jp.x, p.z - jp.z) <= jp.radius && Math.abs(p.y - jp.y) < 1.2) {
        p.vx = jp.vx; p.vy = jp.vy; p.vz = jp.vz;
        p.grounded = false;
        p.fuel = p.maxFuel;
        jp.cooldown = 0.65;
        launched = true;
      }
    }

    for (const col of this.collectibles) {
      if (col.collected) continue;
      if (Math.hypot(p.x - col.x, (p.y + 0.85) - col.y, p.z - col.z) <= col.radius + p.radius) {
        col.collected = true;
        picked.push(col);
      }
    }

    return { picked, launched, shocked };
  }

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

  raycastFraction(ox, oy, oz, tx, ty, tz) {
    let minT = 1.0;
    const dx = tx - ox, dy = ty - oy, dz = tz - oz;
    const a = dx * dx + dz * dz;
    if (a > 1e-6) {
      for (const o of this.obstacles) {
        if (o.kind === 'cyl') {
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
        } else if (o.kind === 'box') {
          // Slab ray-box check in obstacle local XZ space
          const rox = (ox - o.x) * o.c - (oz - o.z) * o.sn;
          const roz = (ox - o.x) * o.sn + (oz - o.z) * o.c;
          const rdx = dx * o.c - dz * o.sn;
          const rdz = dx * o.sn + dz * o.c;
          const hw = o.hw + 0.28, hd = o.hd + 0.28;
          let tmin = 0.02, tmax = minT;
          if (Math.abs(rdx) < 1e-6) { if (Math.abs(rox) > hw) continue; }
          else {
            const t1 = (-hw - rox) / rdx, t2 = (hw - rox) / rdx;
            tmin = Math.max(tmin, Math.min(t1, t2));
            tmax = Math.min(tmax, Math.max(t1, t2));
          }
          if (Math.abs(rdz) < 1e-6) { if (Math.abs(roz) > hd) continue; }
          else {
            const t1 = (-hd - roz) / rdz, t2 = (hd - roz) / rdz;
            tmin = Math.max(tmin, Math.min(t1, t2));
            tmax = Math.min(tmax, Math.max(t1, t2));
          }
          if (tmax >= tmin && tmin < minT) {
            const hitY = oy + dy * tmin;
            if (hitY >= (o.y ?? 0) && hitY <= (o.y ?? 0) + o.height + 0.18) minT = tmin;
          }
        }
      }
    }
    if (Math.abs(dy) > 1e-4) {
      for (const s of this.surfaces) {
        if (!s.enabled || s.kind === 'bridge') continue;
        const top = s.y + 0.22;
        if (oy > top && ty < top) {
          const t = (top - oy) / dy;
          if (t > 0.05 && t < minT) {
            const hx = ox + dx * t, hz = oz + dz * t;
            if (this.surfaceHeightAt(s, hx, hz, 0.1) !== null) minT = t;
          }
        }
      }
    }
    return clamp(minT, 0.2, 1.0);
  }
}
