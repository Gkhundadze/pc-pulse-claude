import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Articulated 3D Cyber-Astronaut with panoramic glowing visor, dual-nozzle Jetpack,
// diegetic plasma fuel bar, 260-particle GPU thruster trail, magnetic boot shockwave,
// wrist hologram scanner beam, and optional external .glb character replacement hook.

const TRAIL_MAX = 260;

export class Astronaut {
  constructor() {
    this.root = new THREE.Group();
    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    this.walkPhase = 0;
    this.scanTarget = null;
    this.accentColor = new THREE.Color('#4be8ff');

    this.buildSuit();
    this.buildGroundShadow();
    this.buildJetpackTrail();
    this.buildScannerBeam();
  }

  buildSuit() {
    const suitWhite = new THREE.MeshStandardMaterial({ color: 0x9fb8ce, roughness: 0.44, metalness: 0.32 });
    const armorDark = new THREE.MeshStandardMaterial({ color: 0x132234, roughness: 0.50, metalness: 0.58 });
    const jointMat = new THREE.MeshStandardMaterial({ color: 0x0b1420, roughness: 0.62, metalness: 0.4 });
    const visorMat = new THREE.MeshStandardMaterial({ color: 0x040a14, roughness: 0.08, metalness: 0.92, emissive: 0x0a3248, emissiveIntensity: 0.55 });
    this.neonMat = new THREE.MeshBasicMaterial({ color: 0x4be8ff });
    this.goldMat = new THREE.MeshBasicMaterial({ color: 0xffb84d });

    // Torso & Chest Core
    this.torso = new THREE.Group();
    this.torso.position.y = 0.94;
    this.bodyPivot.add(this.torso);

    const chest = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.62, 0.34, 4, 0.09), suitWhite);
    const chestPlate = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.32, 0.37, 3, 0.06), armorDark);
    chestPlate.position.set(0, 0.07, 0.01);
    this.coreEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 1), this.neonMat);
    this.coreEmblem.position.set(0, 0.08, 0.20);
    const belt = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.10, 0.36, 2, 0.03), armorDark);
    belt.position.y = -0.26;
    this.torso.add(chest, chestPlate, this.coreEmblem, belt);

    // Helmet + Panoramic Obsidian Visor + Antenna Ear-Fins
    this.head = new THREE.Group();
    this.head.position.set(0, 0.48, 0);
    this.torso.add(this.head);

    const helmet = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.44, 0.46, 5, 0.16), suitWhite);
    const visor = new THREE.Mesh(new RoundedBoxGeometry(0.40, 0.24, 0.22, 4, 0.09), visorMat);
    visor.position.set(0, 0.01, 0.16);
    const visorRim = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.032, 0.18, 2, 0.01), this.neonMat);
    visorRim.position.set(0, 0.135, 0.16);
    this.head.add(helmet, visor, visorRim);

    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.15, 0.12, 2, 0.02), armorDark);
      ear.position.set(s * 0.25, 0.02, -0.02);
      this.head.add(ear);
    }
    const antStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.18, 8), armorDark);
    antStem.position.set(0.24, 0.22, -0.04);
    this.antTip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), this.goldMat);
    this.antTip.position.set(0.24, 0.32, -0.04);
    this.head.add(antStem, this.antTip);

    // Jetpack Backpack + Diegetic Fuel Gauge + Dual Plasma Thrusters
    const pack = new THREE.Group();
    pack.position.set(0, 0.04, -0.25);
    this.torso.add(pack);

    const packBody = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.50, 0.20, 3, 0.06), armorDark);
    const fuelBack = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.34), new THREE.MeshBasicMaterial({ color: 0x08131d }));
    fuelBack.position.set(0, 0.02, -0.105);
    fuelBack.rotation.y = Math.PI;
    this.fuelMat = new THREE.MeshBasicMaterial({ color: 0x58eec6 });
    this.fuelBar = new THREE.Mesh(new THREE.PlaneGeometry(0.048, 0.31), this.fuelMat);
    this.fuelBar.position.set(0, 0.02, -0.108);
    this.fuelBar.rotation.y = Math.PI;
    pack.add(packBody, fuelBack, this.fuelBar);

    this.flames = [];
    this.nozzleWorld = [new THREE.Vector3(), new THREE.Vector3()];
    this.nozzles = [];
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x5cf2ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const [idx, sx] of [-0.13, 0.13].entries()) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.44, 14), suitWhite);
      tank.position.set(sx, 0.01, -0.04);
      const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.068, 0.11, 12), jointMat);
      noz.position.set(sx, -0.25, -0.05);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.44, 12), flameMat);
      cone.rotation.x = Math.PI;
      cone.position.set(sx, -0.46, -0.05);
      cone.visible = false;
      pack.add(tank, noz, cone);
      this.flames.push(cone);
      this.nozzles.push(noz);
    }
    this.jetLight = new THREE.PointLight(0x4be8ff, 0, 5.5);
    this.jetLight.position.set(0, -0.35, -0.3);
    this.torso.add(this.jetLight);

    // Articulated Arms
    const makeArm = side => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.34, 0.21, 0);
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), armorDark);
      const upper = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.30, 0.14, 3, 0.05), suitWhite);
      upper.position.y = -0.14;
      const forearm = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.26, 0.14, 3, 0.05), armorDark);
      forearm.position.set(0, -0.36, 0.03);
      const cuff = new THREE.Mesh(new RoundedBoxGeometry(0.145, 0.05, 0.155, 2, 0.02), this.neonMat);
      cuff.position.set(0, -0.43, 0.03);
      pivot.add(shoulder, upper, forearm, cuff);
      this.torso.add(pivot);
      return pivot;
    };
    this.armL = makeArm(-1);
    this.armR = makeArm(1);

    // Articulated Legs + Magnetic Space Boots
    const makeLeg = side => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.145, 0.62, 0);
      const thigh = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.32, 0.18, 3, 0.05), suitWhite);
      thigh.position.y = -0.16;
      const shin = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.28, 0.19, 3, 0.05), armorDark);
      shin.position.y = -0.42;
      const boot = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.12, 0.26, 3, 0.04), suitWhite);
      boot.position.set(0, -0.56, 0.04);
      const sole = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.035, 0.27, 2, 0.01), this.neonMat);
      sole.position.set(0, -0.605, 0.04);
      pivot.add(thigh, shin, boot, sole);
      this.bodyPivot.add(pivot);
      return pivot;
    };
    this.legL = makeLeg(-1);
    this.legR = makeLeg(1);
  }

  // Soft glowing holographic ring + drop shadow projected onto whichever deck is below the astronaut!
  buildGroundShadow() {
    this.shadowU = { uPulse: { value: 0 }, uLand: { value: 0 } };
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: this.shadowU,
      transparent: true,
      depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uPulse, uLand; varying vec2 vUv;
        void main(){
          float r = length(vUv) * 2.;
          float dark = smoothstep(1., .15, r) * .52;
          float ring = smoothstep(.07, .0, abs(r - (.58 + uLand * .32))) * (.42 + uLand * .75);
          vec3 col = mix(vec3(0.), vec3(.28, .90, 1.), ring / max(.001, dark + ring));
          gl_FragColor = vec4(col, clamp(dark + ring, 0., .85));
        }`,
    }));
    this.shadow.renderOrder = 1;
  }

  buildJetpackTrail() {
    this.trailPos = new Float32Array(TRAIL_MAX * 3);
    this.trailLife = new Float32Array(TRAIL_MAX); // 1 -> 0
    this.trailVel = Array.from({ length: TRAIL_MAX }, () => new THREE.Vector3());
    this.trailCursor = 0;

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.trailPos, 3));
    g.setAttribute('aLife', new THREE.BufferAttribute(this.trailLife, 1));
    this.trailPoints = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        attribute float aLife; varying float vL;
        void main(){
          vL = aLife;
          if (aLife <= .01) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (6. + 18. * aLife) * (12. / max(1., -mv.z));
        }`,
      fragmentShader: /* glsl */`
        varying float vL;
        void main(){
          float d = length(gl_PointCoord - .5) * 2.;
          float a = smoothstep(1., .05, d) * vL;
          vec3 c = mix(vec3(1., .52, .16), vec3(.32, .95, 1.), vL);
          gl_FragColor = vec4(c * a, 1.);
        }`,
    }));
    this.trailPoints.frustumCulled = false;
  }

  buildScannerBeam() {
    const geo = new THREE.ConeGeometry(0.38, 1, 16, 1, true);
    geo.translate(0, -0.5, 0);
    geo.rotateX(-Math.PI / 2);
    this.scanCone = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color: 0x58eec6, transparent: true, opacity: 0.22, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.scanCone.visible = false;
  }

  attachToScene(scene) {
    scene.add(this.root, this.shadow, this.trailPoints, this.scanCone);
  }

  setScanTarget(vec3OrNull) {
    this.scanTarget = vec3OrNull;
  }

  update(t, dt, player) {
    this.root.position.set(player.x, player.y, player.z);
    this.root.rotation.y = player.yaw;

    const speedXZ = Math.hypot(player.vx, player.vz);
    const runFactor = Math.min(1, speedXZ / 7.2);

    // Fuel gauge color & scale
    const fuelPct = Math.max(0.02, player.fuel / player.maxFuel);
    this.fuelBar.scale.y = fuelPct;
    this.fuelBar.position.y = 0.02 - (1 - fuelPct) * 0.155;
    this.fuelMat.color.setHex(fuelPct < 0.25 ? 0xff5b6e : fuelPct < 0.55 ? 0xffb84d : 0x58eec6);

    // Procedural animation states
    if (player.grounded) {
      if (runFactor > 0.06) {
        this.walkPhase += dt * (7.5 + speedXZ * 0.92);
        const s = Math.sin(this.walkPhase), c = Math.cos(this.walkPhase);
        this.legL.rotation.x = s * 0.68 * runFactor;
        this.legR.rotation.x = -s * 0.68 * runFactor;
        this.armL.rotation.x = -s * 0.56 * runFactor;
        this.armR.rotation.x = s * 0.56 * runFactor;
        this.armL.rotation.z = -0.08;
        this.armR.rotation.z = 0.08;
        this.bodyPivot.position.y = Math.abs(c) * 0.065 * runFactor;
        this.torso.rotation.x = 0.11 * runFactor;
      } else {
        const breathe = Math.sin(t * 2.4);
        this.legL.rotation.x *= 0.82;
        this.legR.rotation.x *= 0.82;
        this.armL.rotation.x = breathe * 0.04;
        this.armR.rotation.x = -breathe * 0.04;
        this.armL.rotation.z = -0.09;
        this.armR.rotation.z = 0.09;
        this.bodyPivot.position.y = breathe * 0.02;
        this.torso.rotation.x *= 0.85;
      }
    } else {
      // Airborne / Jetpack flight pose
      const pose = player.jetpacking ? 1 : 0.6;
      this.legL.rotation.x += (-0.28 * pose - this.legL.rotation.x) * Math.min(1, dt * 10);
      this.legR.rotation.x += (0.18 * pose - this.legR.rotation.x) * Math.min(1, dt * 10);
      this.armL.rotation.x += (-0.24 - this.armL.rotation.x) * Math.min(1, dt * 10);
      this.armR.rotation.x += (-0.24 - this.armR.rotation.x) * Math.min(1, dt * 10);
      this.armL.rotation.z = -0.26;
      this.armR.rotation.z = 0.26;
      this.torso.rotation.x += (0.20 * runFactor - this.torso.rotation.x) * Math.min(1, dt * 8);
      this.bodyPivot.position.y = 0;
    }

    // Wrist scanner pose when near/scanning an object
    if (this.scanTarget) {
      this.armR.rotation.x = -1.15;
      this.scanCone.visible = true;
      const start = new THREE.Vector3(0.32, 1.15, 0.28).applyMatrix4(this.root.matrixWorld);
      const dist = Math.max(0.4, start.distanceTo(this.scanTarget));
      this.scanCone.position.copy(start);
      this.scanCone.lookAt(this.scanTarget);
      this.scanCone.scale.set(1, 1, Math.min(3.5, dist));
      this.scanCone.material.opacity = 0.16 + 0.08 * Math.sin(t * 9);
    } else {
      this.scanCone.visible = false;
    }

    // Blinking telemetry antenna & pulsing chest core
    this.coreEmblem.rotation.y = t * 1.8;
    this.antTip.visible = Math.sin(t * 5.2) > -0.4;

    // Jetpack flames & GPU particle emission
    const jetOn = player.jetpacking || player.rescueFlash > 0.2;
    this.jetLight.intensity = jetOn ? 2.4 + Math.sin(t * 42) * 0.5 : 0;
    for (let i = 0; i < 2; i++) {
      const cone = this.flames[i];
      cone.visible = jetOn;
      if (jetOn) {
        cone.scale.set(0.85 + Math.random() * 0.3, 0.75 + Math.random() * 0.55, 0.85 + Math.random() * 0.3);
        this.nozzles[i].getWorldPosition(this.nozzleWorld[i]);
        for (let k = 0; k < 2; k++) {
          const idx = this.trailCursor;
          this.trailCursor = (this.trailCursor + 1) % TRAIL_MAX;
          const nw = this.nozzleWorld[i];
          this.trailPos[idx * 3] = nw.x + (Math.random() - 0.5) * 0.06;
          this.trailPos[idx * 3 + 1] = nw.y - 0.06;
          this.trailPos[idx * 3 + 2] = nw.z + (Math.random() - 0.5) * 0.06;
          this.trailLife[idx] = 1.0;
          this.trailVel[idx].set(
            (Math.random() - 0.5) * 1.3 - player.vx * 0.18,
            -3.8 - Math.random() * 2.2,
            (Math.random() - 0.5) * 1.3 - player.vz * 0.18,
          );
        }
      }
    }

    // Update trail particles
    for (let i = 0; i < TRAIL_MAX; i++) {
      if (this.trailLife[i] <= 0) continue;
      this.trailLife[i] = Math.max(0, this.trailLife[i] - dt * 2.3);
      const v = this.trailVel[i];
      this.trailPos[i * 3] += v.x * dt;
      this.trailPos[i * 3 + 1] += v.y * dt;
      this.trailPos[i * 3 + 2] += v.z * dt;
    }
    this.trailPoints.geometry.attributes.position.needsUpdate = true;
    this.trailPoints.geometry.attributes.aLife.needsUpdate = true;

    // Ground shadow projection
    if (player.floorY > -100) {
      this.shadow.visible = true;
      const gap = Math.max(0, player.y - player.floorY);
      this.shadow.position.set(player.x, player.floorY + 0.025, player.z);
      const sc = Math.max(0.38, 1 - gap * 0.08);
      this.shadow.scale.setScalar(sc);
      this.shadowU.uLand.value = player.justLanded;
    } else {
      this.shadow.visible = false;
    }
  }
}
