import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CPU_ARTIFACTS, CPU_NPCS } from './cpuMissions.js';

// Builds District 02 on the Western Continent of the Colossal Cosmic Motherboard:
// "CPU Socket Citadel" (x: -30 .. -114, z: -18 .. +58)
// Seamlessly adjoins District 01 (NIC District) at x = -30, z = +6 via the DMI 4.0 Copper Speed-Bus!

export const CPU_STATIONS = {
  vrm_canyon: { id: 'vrm_canyon', pos: new THREE.Vector3(-42, 0, 6),      r: 8.0, color: '#ffb84d', title: 'VRM 7-Phase Power Canyon' },
  cpu_die:    { id: 'cpu_die',    pos: new THREE.Vector3(-76, 3.6, 14),   r: 14,  color: '#ffd166', title: 'LGA Socket & 8-Core Silicon Die' },
  cpu_cooler: { id: 'cpu_cooler', pos: new THREE.Vector3(-56, 4.6, 44),   r: 8.4, color: '#4be8ff', title: 'Copper Heatsink & PWM Turbine' },
  cpu_cache:  { id: 'cpu_cache',  pos: new THREE.Vector3(-103, 4.8, 14),  r: 7.8, color: '#c68bff', title: 'L3 SRAM Cache & Pipeline Vault' },
};

const CORE_LAYOUT = [
  // 4 Large Performance P-Cores
  { id: 'p0', kind: 'P', x: -79.2, z: 10.2, w: 3.1 },
  { id: 'p1', kind: 'P', x: -79.2, z: 17.8, w: 3.1 },
  { id: 'p2', kind: 'P', x: -84.2, z: 10.2, w: 3.1 },
  { id: 'p3', kind: 'P', x: -84.2, z: 17.8, w: 3.1 },
  // 4 Compact Efficiency E-Cores
  { id: 'e4', kind: 'E', x: -88.2, z: 8.8,  w: 2.1 },
  { id: 'e5', kind: 'E', x: -88.2, z: 12.3, w: 2.1 },
  { id: 'e6', kind: 'E', x: -88.2, z: 15.8, w: 2.1 },
  { id: 'e7', kind: 'E', x: -88.2, z: 19.3, w: 2.1 },
];

export class CpuDistrictBuilder {
  constructor(scene, physics, waypointMap) {
    this.scene = scene;
    this.physics = physics;
    this.waypointPos = waypointMap;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.u = {
      uTime: { value: 0 },
      uVrmRipple: { value: 1 },
      uHeat: { value: 0.9 },
      uRestored: { value: 0 },
    };

    this.vrmPhaseLeds = [];
    this.vrmSurgeOrbs = [];
    this.coreMeshes = new Map();
    this.bridgeMeshes = new Map();
    this.npcMeshes = [];
    this.artifactMeshes = new Map();
    this.pulses = [];

    this.buildCpuMotherboardSlab();
    this.buildVrmCanyon();
    this.buildLgaSocketAndCores();
    this.buildHeatpipeAndCooler();
    this.buildCacheVault();
    this.buildNpcsConsolesAndArtifacts();
    this.buildInstructionPulses();
  }

  buildCpuMotherboardSlab() {
    // Western Motherboard PCB Deck: x in [-96 .. -30] (width 66), z in [-16 .. +36] (depth 52) -> center (-63, 0, +10)
    const W = 66, D = 52, CX = -63, CZ = 10;
    this.physics.addBoxDeck({ id: 'pcb_cpu_board', x: CX, y: 0, z: CZ, w: W, d: D, safe: true });

    const pcbMat = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: 'varying vec2 vP; void main(){ vec4 wp = modelMatrix * vec4(position, 1.); vP = wp.xz; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: /* glsl */`
        uniform float uTime, uVrmRipple, uRestored; varying vec2 vP;
        float boxLine(vec2 p, vec2 a, vec2 b, float w){
          vec2 pa = p - a, ba = b - a;
          float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
          return smoothstep(w, w * .35, length(pa - ba * h));
        }
        void main(){
          float weave = sin(vP.x * 18.) * sin(vP.y * 18.) * .006;
          vec3 col = vec3(.018, .058, .054) + weave;

          vec2 cell = fract(vP * .5) - .5;
          float fine = smoothstep(.035, .008, min(abs(cell.x), abs(cell.y))) * .22;
          vec2 viaCell = fract(vP * .25 + .125) - .5;
          float viaD = length(viaCell);
          float viaGold = smoothstep(.075, .05, viaD) - smoothstep(.04, .02, viaD);
          col += vec3(.04, .20, .16) * fine + vec3(.86, .68, .25) * max(0., viaGold) * .68;

          // DMI 4.0 Copper High-Speed Bus (-30, 6) -> (-61, 14)
          float dmiBus = boxLine(vP, vec2(-30., 6.), vec2(-58., 6.), 1.55) + boxLine(vP, vec2(-58., 6.), vec2(-62., 14.), 1.55);
          float tracks = smoothstep(.18, .04, abs(fract(vP.y * 2.2) - .5));
          float flow = pow(fract(vP.x * .08 + uTime * 1.5), 10.);
          col += vec3(.45, .28, .08) * dmiBus * tracks * .7 + vec3(1., .80, .30) * dmiBus * tracks * flow * .9;

          // Memory Controller DDR5 Trace Bus heading West (-91, 14) -> (-96, 14)
          float memBus = boxLine(vP, vec2(-88., 14.), vec2(-96., 14.), 2.2);
          col += vec3(.14, .35, .58) * memBus * .6 + vec3(.38, .92, 1.) * memBus * flow * (.4 + .6 * uRestored);

          // VRM Ripple warning glow when unbalanced
          float vrmWarn = boxLine(vP, vec2(-40., 6.), vec2(-52., 6.), 2.2) * uVrmRipple;
          col += vec3(1., .32, .16) * vrmWarn * (.4 + .4 * sin(uTime * 12.));

          gl_FragColor = vec4(col, 1.);
        }`,
    });

    const slab = new THREE.Mesh(new THREE.BoxGeometry(W, 1.4, D), new THREE.MeshStandardMaterial({ color: 0x071a18, roughness: 0.6 }));
    slab.position.set(CX, -0.71, CZ);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), pcbMat);
    top.position.set(CX, 0.009, CZ);
    this.group.add(slab, top);

    // DMI 4.0 Copper Speed-Boost Zone!
    this.physics.addSpeedZone({ id: 'speed_dmi_cpu', ax: -30.5, az: 6, bx: -56.5, bz: 6, width: 3.2, y: 0 });
  }

  buildVrmCanyon() {
    const chokeMat = new THREE.MeshStandardMaterial({ color: 0x1c2430, roughness: 0.48, metalness: 0.55 });
    const aluminum = new THREE.MeshStandardMaterial({ color: 0xcbd8e4, roughness: 0.22, metalness: 0.88 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x101822, roughness: 0.45, metalness: 0.5 });

    // 7 VRM Ferrite Power Chokes + Polymer Capacitors flanking the DMI Bus!
    for (let i = 0; i < 7; i++) {
      const cx = -35.5 - i * 2.9;
      const side = i % 2 === 0 ? 1 : -1;
      const cz = 6 + side * 4.4;

      const choke = new THREE.Mesh(new RoundedBoxGeometry(2.1, 2.2, 2.1, 2, 0.16), chokeMat);
      choke.position.set(cx, 1.1, cz);
      const ledMat = new THREE.MeshBasicMaterial({ color: 0xffb84d });
      const led = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.45), ledMat);
      led.position.set(cx, 2.25, cz);
      this.vrmPhaseLeds.push({ mat: ledMat, idx: i });

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.85, 18), aluminum);
      cap.position.set(cx, 0.925, cz + side * 2.3);

      this.group.add(choke, led, cap);
      this.physics.addBoxObstacle({ id: `obs_vrm_choke_${i}`, x: cx, y: 0, z: cz, w: 2.1, d: 2.1, height: 2.3 });
      this.physics.addCylinderObstacle({ id: `obs_vrm_cap_${i}`, x: cx, y: 0, z: cz + side * 2.3, radius: 0.8, height: 1.9 });
    }

    // Physical VRM PWM Controller Field Switch [E] at (-46.5, 0, 11.8)
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 1.25, 14), dark);
    ped.position.set(-46.5, 0.625, 11.8);
    this.vrmBeaconMat = new THREE.MeshBasicMaterial({ color: 0xff4b5c });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), this.vrmBeaconMat);
    beacon.position.set(-46.5, 1.5, 11.8);
    this.group.add(ped, beacon);

    this.physics.addInteractable({
      id: 'switch_vrm_pwm',
      kind: 'field_switch',
      data: 'vrm_balance',
      x: -46.5, y: 1.0, z: 11.8,
      radius: 3.1,
      label: { ka: 'VRM PWM კონტროლერი: 7-ვე ფაზის დაბალანსება', en: 'VRM PWM Controller: Balance All 7 Power Phases' },
    });
    this.waypointPos.set('switch_vrm_pwm', new THREE.Vector3(-46.5, 2.55, 11.8));

    // 2 Moving Unstable Vcore Plasma Surge Orbs across the DMI Bus until VRM is balanced!
    for (let i = 0; i < 2; i++) {
      const hz = this.physics.addSurgeHazard({
        id: `vrm_surge_${i}`,
        ax: -43 - i * 6.5, y: 0.8, az: 2.2,
        bx: -43 - i * 6.5, bz: 9.8,
        radius: 0.95, speed: 0.62, phase: i * 0.5, active: true,
      });
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 1), new THREE.MeshBasicMaterial({ color: 0xff5b2e }));
      this.group.add(orb);
      this.vrmSurgeOrbs.push({ mesh: orb, hz });
    }
  }

  buildLgaSocketAndCores() {
    // Colossal 30m x 30m LGA CPU Integrated Heat Spreader Citadel at (-76, y=3.6, +14)
    const CX = -76, CZ = 14, H = 3.6, S = 28.0;
    const nickelIhs = new THREE.MeshStandardMaterial({ color: 0x384b5e, roughness: 0.34, metalness: 0.78 });
    const darkDie = new THREE.MeshStandardMaterial({ color: 0x0d1724, roughness: 0.38, metalness: 0.65 });
    const goldPin = new THREE.MeshStandardMaterial({ color: 0xf4c242, roughness: 0.25, metalness: 0.92 });
    const goldGlow = new THREE.MeshBasicMaterial({ color: 0xffd166 });

    const ihsMesh = new THREE.Mesh(new RoundedBoxGeometry(S, H, S, 3, 0.35), nickelIhs);
    ihsMesh.position.set(CX, H * 0.5, CZ);
    const siliconFrame = new THREE.Mesh(new RoundedBoxGeometry(20.5, 0.22, 18.0, 2, 0.1), darkDie);
    siliconFrame.position.set(CX - 3.2, H + 0.08, CZ);
    const socketTrim = new THREE.Mesh(new THREE.RingGeometry(12.2, 12.6, 48).rotateX(-Math.PI / 2), goldGlow);
    socketTrim.position.set(CX, H + 0.03, CZ);
    this.group.add(ihsMesh, siliconFrame, socketTrim);

    this.physics.addBoxDeck({ id: 'deck_cpu_citadel', x: CX, y: H, z: CZ, w: S, d: S, thickness: H, safe: true });

    // LGA Gold Contact Pin Array gleaming around the base of the Socket!
    for (let side = 0; side < 4; side++) {
      for (let p = 0; p < 18; p++) {
        const off = (p - 8.5) * 1.45;
        const pin = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.1, 0.35), goldPin);
        const px = side < 2 ? CX + off : CX + (side === 2 ? -1 : 1) * (S * 0.5 + 0.35);
        const pz = side < 2 ? CZ + (side === 0 ? -1 : 1) * (S * 0.5 + 0.35) : CZ + off;
        pin.position.set(px, 0.55, pz);
        this.group.add(pin);
      }
    }

    // Smooth 6-Step Gold LGA Retention Staircase on East Rim (x = -54.35 -> -61.35, z = +14; 0.52m per step, seamless overlap into -62.0!)
    for (let i = 0; i < 6; i++) {
      const sy = (i + 1) * 0.52;
      const sx = -54.35 - i * 1.40;
      const stepMesh = new THREE.Mesh(new RoundedBoxGeometry(1.75, sy, 4.4, 2, 0.06), i % 2 === 0 ? nickelIhs : goldPin);
      stepMesh.position.set(sx, sy * 0.5, CZ);
      this.group.add(stepMesh);
      this.physics.addBoxDeck({ id: `stair_cpu_${i}`, x: sx, y: sy, z: CZ, w: 1.75, d: 4.4, thickness: sy, safe: false });
    }

    // Turbo Clock Updraft Vortex right beside the Socket Entrance (-57.5, 0, +6.5) for fast aerial lift!
    const upX = -57.5, upZ = 6.5;
    const fanRing = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.14, 10, 28).rotateX(Math.PI / 2), goldGlow);
    fanRing.position.set(upX, 0.08, upZ);
    const upCol = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 5.8, 18, 1, true), new THREE.MeshBasicMaterial({
      color: 0xffd166, transparent: true, opacity: 0.18, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    upCol.position.set(upX, 2.9, upZ);
    this.group.add(fanRing, upCol);
    this.physics.addUpdraft({ id: 'updraft_cpu_socket', x: upX, y: 0, z: upZ, radius: 2.0, height: 6.4 });

    // 8 Dynamic 3D Silicon Core Towers (P0..P3 & E4..E7) rising out of the Die!
    for (const c of CORE_LAYOUT) {
      const baseH = c.kind === 'P' ? 2.4 : 1.7;
      const mat = new THREE.MeshStandardMaterial({
        color: c.kind === 'P' ? 0xffbe3d : 0x3ad8ff,
        emissive: c.kind === 'P' ? 0x663800 : 0x083b54,
        roughness: 0.28,
        metalness: 0.55,
      });
      const mesh = new THREE.Mesh(new RoundedBoxGeometry(c.w, baseH, c.w, 2, 0.16), mat);
      mesh.position.set(c.x, H + 0.15 + baseH * 0.5, c.z);
      const cap = new THREE.Mesh(new THREE.PlaneGeometry(c.w * 0.72, c.w * 0.72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
        color: c.kind === 'P' ? 0xffe28a : 0x7ef4ff,
      }));
      cap.position.y = baseH * 0.5 + 0.02;
      mesh.add(cap);
      this.group.add(mesh);
      this.coreMeshes.set(c.id, { mesh, mat, capMat: cap.material, def: c, baseH, curLoad: 0 });
      this.physics.addBoxObstacle({ id: `obs_core_${c.id}`, x: c.x, y: H, z: c.z, w: c.w, d: c.w, height: 6.0 });
    }
  }

  buildHeatpipeAndCooler() {
    // Copper Heatsink & 11-Blade PWM Turbine Deck at (-56, y=4.6, +44, r=8.4)
    const st = CPU_STATIONS.cpu_cooler;
    const g = new THREE.Group();
    g.position.copy(st.pos);

    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97538, roughness: 0.26, metalness: 0.88, emissive: 0x3b1202 });
    const finMat = new THREE.MeshStandardMaterial({ color: 0x8ea4b8, roughness: 0.3, metalness: 0.85 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x102030, roughness: 0.45, metalness: 0.65 });

    const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(st.r, st.r * 0.93, 0.6, 36), dark);
    topDisc.position.y = -0.3;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(st.r - 0.12, 0.08, 10, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4be8ff }));
    rim.position.y = 0.02;
    g.add(topDisc, rim);

    // Stacked Heatsink Fins + Giant 11-Blade PWM Cooler Turbine at back of deck!
    for (let f = -5; f <= 5; f++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.8, 4.6), finMat);
      fin.position.set(f * 0.72, 0.9, 3.2);
      g.add(fin);
    }
    this.pwmTurbine = new THREE.Group();
    this.pwmTurbine.position.set(0, 2.05, 3.2);
    for (let b = 0; b < 11; b++) {
      const blade = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.08, 0.52, 2, 0.02), new THREE.MeshBasicMaterial({ color: 0x62e8ff }));
      blade.rotation.y = (b / 11) * Math.PI * 2;
      blade.rotation.x = 0.34;
      this.pwmTurbine.add(blade);
    }
    g.add(this.pwmTurbine);
    this.group.add(g);

    this.physics.addDiscDeck({ id: 'deck_cpu_cooler', x: st.pos.x, y: st.pos.y, z: st.pos.z, radius: st.r, safe: true });

    // Walkable Copper Heatpipe Bridge connecting CPU Citadel (-69.5, 3.6, +27.6) -> Cooler Deck (-59.5, 4.6, +37.2)!
    const hpA = new THREE.Vector3(-69.5, 3.6, 27.6);
    const hpB = new THREE.Vector3(-59.5, 4.6, 37.2);
    this.makeDistrictBridge('heatpipe_walk', hpA, hpB, 3.6, '#ff9848', false);

    // Flanking Giant Copper Heatpipe Tubes alongside the walkable bridge + Overhead Arch with Secret Artifact Overlook!
    this.heatpipeGlowMat = copperMat;
    for (const s of [-1.95, 1.95]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(hpA.x + s, hpA.y + 0.1, hpA.z),
        new THREE.Vector3(-66.0 + s, 6.2, 32.0),
        new THREE.Vector3(hpB.x + s, hpB.y + 0.1, hpB.z),
      ]);
      this.group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.38, 12, false), copperMat));
    }

    // Secret High Heatpipe Overlook Platform (-66.0, y=8.2, +33.5) reachable by Jetpack!
    const ovPos = new THREE.Vector3(-66.0, 8.2, 33.5);
    const ovMesh = new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.45, 4.6, 2, 0.1), copperMat);
    ovMesh.position.set(ovPos.x, ovPos.y - 0.225, ovPos.z);
    const ovRim = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.05, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide }));
    ovRim.position.set(ovPos.x, ovPos.y + 0.02, ovPos.z);
    this.group.add(ovMesh, ovRim);
    this.physics.addBoxDeck({ id: 'deck_cpu_secret_overlook', x: ovPos.x, y: ovPos.y, z: ovPos.z, w: 4.6, d: 4.6, thickness: 0.45, safe: false });
  }

  buildCacheVault() {
    // L3 SRAM Cache Crystal Vault at (-103, y=4.8, +14, r=7.8)
    const st = CPU_STATIONS.cpu_cache;
    const g = new THREE.Group();
    g.position.copy(st.pos);

    const dark = new THREE.MeshStandardMaterial({ color: 0x12182c, roughness: 0.42, metalness: 0.7 });
    const violet = new THREE.MeshBasicMaterial({ color: 0xc68bff });
    const mint = new THREE.MeshBasicMaterial({ color: 0x58eec6 });

    const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(st.r, st.r * 0.93, 0.6, 36), dark);
    topDisc.position.y = -0.3;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(st.r - 0.12, 0.08, 10, 48).rotateX(Math.PI / 2), violet);
    rim.position.y = 0.02;
    g.add(topDisc, rim);

    // 4 Glowing SRAM Crystal Banks
    for (const [sx, sz] of [[-3.6, -3.2], [3.6, -3.2], [-3.6, 3.2], [3.6, 3.2]]) {
      const bank = new THREE.Mesh(new RoundedBoxGeometry(1.1, 3.4, 1.1, 2, 0.1), dark);
      bank.position.set(sx, 1.7, sz);
      const cellStrip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.9, 1.16), sx < 0 ? violet : mint);
      cellStrip.position.set(sx, 1.7, sz);
      g.add(bank, cellStrip);
      this.physics.addCylinderObstacle({ id: `obs_sram_${sx}_${sz}`, x: st.pos.x + sx, y: st.pos.y, z: st.pos.z + sz, radius: 0.8, height: 3.5 });
    }
    this.group.add(g);
    this.physics.addDiscDeck({ id: 'deck_cpu_cache', x: st.pos.x, y: st.pos.y, z: st.pos.z, radius: st.r, safe: true });

    // Hard-Light Cache Bridge connecting West rim of CPU Citadel (-89.5, 3.6, +14) -> L3 Cache Vault (-95.7, 4.8, +14)
    this.makeDistrictBridge('cache_bridge', new THREE.Vector3(-89.5, 3.6, 14), new THREE.Vector3(-95.7, 4.8, 14), 3.4, '#c68bff', false);

    // Bonus Moving 64-Byte Cache-Line Shuttle gliding along the north side (-89.2 <-> -97.8, z = +18.2) so explorers can ride across too!
    this.cacheShuttlePhys = this.physics.addMovingDeck({
      id: 'shuttle_l3_cache',
      ax: -89.2, ay: 3.65, az: 18.2,
      bx: -97.8, by: 4.80, bz: 18.2,
      w: 3.4, d: 3.4, speed: 0.65,
    });
    this.cacheShuttleMesh = new THREE.Mesh(
      new RoundedBoxGeometry(3.4, 0.35, 3.4, 2, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x324664, roughness: 0.35, metalness: 0.8 }),
    );
    this.group.add(this.cacheShuttleMesh);
  }

  makeDistrictBridge(id, a, b, width, colorHex, initiallyOn) {
    const span = new THREE.Vector3().subVectors(b, a);
    const length = span.length();
    const bridgeU = {
      uTime: this.u.uTime,
      uActive: { value: initiallyOn ? 1 : 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uLen: { value: length },
    };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, length).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: bridgeU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime, uActive, uLen; uniform vec3 uColor; varying vec2 vUv;
        void main(){
          float edge = smoothstep(0., .12, min(vUv.x, 1. - vUv.x));
          float rail = smoothstep(.11, .0, min(vUv.x, 1. - vUv.x));
          float flow = fract(vUv.y * (uLen * .35) - uTime * 1.6);
          float chevron = smoothstep(.18, .0, abs(flow - .5) - abs(vUv.x - .5) * .35);
          if (uActive > .5) {
            float alpha = (.26 + chevron * .46 + rail * .75) * edge + rail * .55;
            gl_FragColor = vec4(uColor * alpha, clamp(alpha, 0., .95));
          } else {
            float dash = step(.55, fract(vUv.y * uLen * .45 - uTime * .4));
            float ghost = rail * dash * .42;
            gl_FragColor = vec4(vec3(1., .32, .25) * ghost, ghost);
          }
        }`,
    }));
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    mesh.position.copy(mid);
    mesh.position.y += 0.04;
    mesh.lookAt(b.x, b.y + 0.04, b.z);
    this.group.add(mesh);

    this.physics.addBridge({
      id: `bridge_cpu_${id}`, ax: a.x, ay: a.y, az: a.z, bx: b.x, by: b.y, bz: b.z, width, enabled: initiallyOn,
    });
    this.bridgeMeshes.set(id, { mesh, u: bridgeU, physId: `bridge_cpu_${id}` });
  }

  buildNpcsConsolesAndArtifacts() {
    // NPC KRONOS-4 on CPU Citadel Deck
    const kDef = CPU_NPCS.kronos;
    const kPos = new THREE.Vector3(-66.0, 3.6, 10.2);
    const kg = new THREE.Group();
    kg.position.copy(kPos);
    const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(kDef.color) });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.48, 20, 16), new THREE.MeshStandardMaterial({ color: 0xf4ebd9, roughness: 0.28, metalness: 0.45 }));
    body.position.y = 1.35;
    const face = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.26, 0.24, 3, 0.08), new THREE.MeshStandardMaterial({ color: 0x161208, roughness: 0.4 }));
    face.position.set(0, 1.38, 0.34);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), glowMat);
    eyeL.position.set(-0.12, 1.39, 0.47);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.12;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.036, 8, 32).rotateX(Math.PI / 2), glowMat);
    halo.position.y = 1.35;
    kg.add(body, face, eyeL, eyeR, halo);
    this.group.add(kg);
    this.npcMeshes.push({ group: kg, baseY: kPos.y, halo });

    this.physics.addInteractable({
      id: 'npc_kronos', kind: 'npc', data: 'kronos',
      x: kPos.x, y: kPos.y + 1.1, z: kPos.z, radius: 3.2, label: kDef.name,
    });

    const placeConsole = (id, kindData, pos, color, label) => {
      const g = new THREE.Group();
      g.position.copy(pos);
      const pedMat = new THREE.MeshStandardMaterial({ color: 0x1a2434, roughness: 0.4, metalness: 0.7 });
      const gm = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.88 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.6, 1.05, 12), pedMat);
      base.position.y = 0.525;
      const screen = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.7, 0.06, 2, 0.02), gm);
      screen.position.set(0, 1.44, 0);
      screen.rotation.x = -0.28;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.82, 24).rotateX(-Math.PI / 2), gm);
      ring.position.y = 0.02;
      g.add(base, screen, ring);
      this.group.add(g);

      this.physics.addCylinderObstacle({ id: `obs_${id}`, x: pos.x, y: pos.y, z: pos.z, radius: 0.55, height: 1.7 });
      this.physics.addInteractable({ id, kind: 'console', data: kindData, x: pos.x, y: pos.y + 1.0, z: pos.z, radius: 3.1, label });
      this.waypointPos.set(id, pos.clone().add(new THREE.Vector3(0, 2.45, 0)));
    };

    placeConsole('console_cpu_sched', 'cpu_sched', new THREE.Vector3(-72.0, 3.6, 14.0), '#ffd166', {
      ka: 'CPU Task Scheduler კონსოლი (8 ბირთვი)', en: 'CPU Task Scheduler Console (8 Cores)',
    });
    placeConsole('console_cpu_cooler', 'cpu_cooler', new THREE.Vector3(-56.0, 4.6, 40.5), '#4be8ff', {
      ka: 'PWM გაგრილებისა და Throttling-ის კონსოლი', en: 'PWM Cooler & Thermal Throttling Console',
    });
    placeConsole('console_cpu_cache', 'cpu_cache', new THREE.Vector3(-103.0, 4.8, 14.0), '#c68bff', {
      ka: 'L3 SRAM Cache & Pipeline კონსოლი', en: 'L3 SRAM Cache & Pipeline Console',
    });

    // 5 Collectible CPU Codex Artifacts
    for (const art of CPU_ARTIFACTS) {
      const [x, y, z] = art.pos;
      const isSecret = art.id === 'art_cpu_secret_pipe';
      const col = new THREE.Color(isSecret ? '#ffd166' : '#ffb84d');
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.add(
        new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 0), new THREE.MeshBasicMaterial({ color: col })),
        new THREE.Mesh(new THREE.OctahedronGeometry(0.60, 0), new THREE.MeshBasicMaterial({ color: col, wireframe: true, transparent: true, opacity: 0.5 })),
      );
      this.group.add(g);
      this.artifactMeshes.set(art.id, { group: g, baseY: y });
      this.physics.addCollectible({ id: art.id, x, y, z, radius: 1.35, data: art });
    }
  }

  buildInstructionPulses() {
    const geo = new THREE.SphereGeometry(0.16, 10, 8);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
      const m = new THREE.Mesh(geo, mat);
      this.group.add(m);
      this.pulses.push({ mesh: m, mat, p: i / 12 });
    }
  }

  syncCpuState(cpuDiag, coolerMode, collectedSet) {
    this.lastDiag = cpuDiag;
    this.coolerMode = coolerMode;
    this.u.uVrmRipple.value = cpuDiag.vrmOk ? 0 : 1;
    this.u.uRestored.value = cpuDiag.cpuRestored ? 1 : 0;

    for (const [id, on] of Object.entries(cpuDiag.bridges)) {
      const b = this.bridgeMeshes.get(id);
      if (!b) continue;
      b.u.uActive.value = on ? 1 : 0;
      this.physics.setSurfaceEnabled(b.physId, on);
    }

    for (const so of this.vrmSurgeOrbs) {
      so.hz.active = !cpuDiag.vrmOk;
      so.mesh.visible = !cpuDiag.vrmOk;
    }
    if (this.vrmBeaconMat) this.vrmBeaconMat.color.setHex(cpuDiag.vrmOk ? 0x58eec6 : 0xff4b5c);

    // Heatpipe color reflects real simulated die temperature (fiery red at 98°C -> gleaming copper at 56°C!)
    if (this.heatpipeGlowMat) {
      this.heatpipeGlowMat.emissive.setHex(cpuDiag.throttling ? 0x8a1c04 : 0x261004);
    }

    for (const [id, o] of this.artifactMeshes) {
      const got = collectedSet.has(id);
      o.group.visible = !got;
      const physCol = this.physics.collectibles.find(c => c.id === id);
      if (physCol) physCol.collected = got;
    }
  }

  update(t, dt) {
    this.u.uTime.value = t;

    // Sequential 7-Phase VRM Choke LED wave!
    const vrmOk = this.lastDiag?.vrmOk;
    for (const l of this.vrmPhaseLeds) {
      if (vrmOk) {
        const wave = 0.5 + 0.5 * Math.sin(t * 14 - l.idx * 0.9);
        l.mat.color.setRGB(0.2 + 0.15 * wave, 0.72 + 0.25 * wave, 0.65 + 0.2 * wave);
      } else {
        l.mat.color.setHex(l.idx < 2 ? 0xff4b5c : 0x263240);
      }
    }

    for (const so of this.vrmSurgeOrbs) {
      if (!so.mesh.visible) continue;
      so.mesh.position.set(so.hz.x, so.hz.y, so.hz.z);
      so.mesh.rotation.y = t * 6.5;
    }

    // Animate 8 P/E Core Towers dynamically based on live Task Scheduler loads!
    const loads = this.lastDiag?.coreLoads ?? { p0: 100 };
    for (const [id, cm] of this.coreMeshes) {
      const targetLoad = (loads[id] ?? 0) / 100;
      cm.curLoad += (targetLoad - cm.curLoad) * Math.min(1, dt * 6);
      const scaleY = 0.35 + cm.curLoad * 1.65 + (cm.curLoad > 0.05 ? 0.08 * Math.sin(t * 8 + cm.def.z) : 0);
      cm.mesh.scale.y = scaleY;
      const h = cm.baseH * scaleY;
      const shake = targetLoad >= 0.95 ? (Math.sin(t * 48) * 0.08) : 0;
      cm.mesh.position.set(cm.def.x + shake, 3.75 + h * 0.5, cm.def.z);

      if (targetLoad >= 0.95) {
        cm.mat.color.setHex(0xff3b52);
        cm.mat.emissive.setHex(0x7a0c18);
        cm.capMat.color.setHex(0xff9aa6);
      } else if (cm.def.kind === 'P') {
        cm.mat.color.setHex(0xffc247);
        cm.mat.emissive.setHex(targetLoad > 0.1 ? 0x5c3604 : 0x1a1204);
        cm.capMat.color.setHex(0xffe799);
      } else {
        cm.mat.color.setHex(0x4be8ff);
        cm.mat.emissive.setHex(targetLoad > 0.1 ? 0x0c445c : 0x061824);
        cm.capMat.color.setHex(0x9cf6ff);
      }
    }

    // Spin 11-Blade PWM Cooler Turbine according to cooler profile!
    if (this.pwmTurbine) {
      const rpm = this.coolerMode === 'turbo' ? 16.0 : this.coolerMode === 'silent' ? 4.2 : 0.35;
      this.pwmTurbine.rotation.y += dt * rpm;
    }

    // Sync Moving Cache-Line Shuttle
    if (this.cacheShuttleMesh && this.cacheShuttlePhys) {
      this.cacheShuttleMesh.position.set(this.cacheShuttlePhys.x, this.cacheShuttlePhys.y - 0.17, this.cacheShuttlePhys.z);
    }

    for (const n of this.npcMeshes) {
      n.group.position.y = n.baseY + Math.sin(t * 2.4) * 0.14;
      n.halo.rotation.z = t * 1.5;
    }

    for (const [, o] of this.artifactMeshes) {
      if (!o.group.visible) continue;
      o.group.position.y = o.baseY + Math.sin(t * 2.6 + o.baseY) * 0.18;
      o.group.rotation.y = t * 1.5;
    }

    // Instruction Stream Pulses flying DMI -> Silicon Die -> L3 Cache
    const pts = [
      new THREE.Vector3(-31, 1.5, 6),
      new THREE.Vector3(-56, 2.2, 6),
      new THREE.Vector3(-76, 6.2, 14),
      new THREE.Vector3(-103, 6.4, 14),
    ];
    const activeSegs = this.lastDiag?.thermalOk ? 3 : this.lastDiag?.vrmOk ? 2 : 1;
    for (const pl of this.pulses) {
      pl.p = (pl.p + dt * (this.lastDiag?.cpuRestored ? 0.55 : 0.28)) % 1;
      const f = pl.p * activeSegs;
      const idx = Math.min(activeSegs - 1, Math.floor(f));
      const lt = f - idx;
      pl.mesh.position.lerpVectors(pts[idx], pts[idx + 1], lt);
      pl.mesh.position.y += Math.sin(lt * Math.PI) * 1.4;
      pl.mat.color.setHex(this.lastDiag?.cpuRestored ? 0x58eec6 : 0xffd166);
    }
  }
}
