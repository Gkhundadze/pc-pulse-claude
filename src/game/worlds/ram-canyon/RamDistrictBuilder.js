import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MEM_BLOCKS } from '../../sim/RamSim.js';
import { RAM_ARTIFACTS, RAM_NPCS } from './ramMissions.js';

// Builds District 03 on the Far-Western Continent of the Colossal Cosmic Motherboard:
// "DDR5 RAM Monolith Canyon / Memory Valley" (x: -96 .. -172, z: -16 .. +49)
// Seamlessly adjoins District 02 (CPU Socket Citadel) at x = -96 via BOTH the ground-level
// 128-Bit IMC Copper Speed-Bus (z = -6) AND an elevated Sky-Ramp descending from the L3 Cache Vault!

export const RAM_STATIONS = {
  dimm_canyon: { id: 'dimm_canyon', pos: new THREE.Vector3(-114, 0, 2),     r: 8.0, color: '#4be8ff', title: 'DIMM Dual-Channel Canyon' },
  ram_heap:    { id: 'ram_heap',    pos: new THREE.Vector3(-136, 3.4, 12),  r: 12,  color: '#58eec6', title: 'Heap Matrix & Pointer Terrace' },
  ram_gc:      { id: 'ram_gc',      pos: new THREE.Vector3(-136, 4.6, 40),  r: 8.4, color: '#ff6b88', title: 'Garbage Collector Reactor' },
  ram_xmp:     { id: 'ram_xmp',     pos: new THREE.Vector3(-164, 4.8, 12),  r: 7.8, color: '#a88bff', title: 'DDR5-6400 XMP & Swap Vault' },
};

export class RamDistrictBuilder {
  constructor(scene, physics, waypointMap) {
    this.scene = scene;
    this.physics = physics;
    this.waypointPos = waypointMap;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.u = {
      uTime: { value: 0 },
      uDual: { value: 0 },
      uLeakAlert: { value: 1 },
      uRestored: { value: 0 },
    };

    this.dimmRgbMats = [];
    this.dimmLatches = [];
    this.capTrees = [];
    this.ramSurgeOrbs = [];
    this.heapColumns = new Map();
    this.leakCubes = [];
    this.bridgeMeshes = new Map();
    this.npcMeshes = [];
    this.artifactMeshes = new Map();
    this.pulses = [];

    this.buildRamMotherboardSlab();
    this.buildDimmSkyscrapersAndCanyon();
    this.buildHeapTerrace();
    this.buildGarbageCollectorDeck();
    this.buildXmpSwapVault();
    this.buildNpcsConsolesAndArtifacts();
    this.buildMemoryBurstPulses();
  }

  buildRamMotherboardSlab() {
    // Far-West Motherboard PCB Deck: x in [-162 .. -96] (width 66), z in [-16 .. +36] (depth 52) -> center (-129, 0, +10)
    const W = 66, D = 52, CX = -129, CZ = 10;
    this.physics.addBoxDeck({ id: 'pcb_ram_board', x: CX, y: 0, z: CZ, w: W, d: D, safe: true });

    const pcbMat = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: 'varying vec2 vP; void main(){ vec4 wp = modelMatrix * vec4(position, 1.); vP = wp.xz; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: /* glsl */`
        uniform float uTime, uDual, uLeakAlert, uRestored; varying vec2 vP;
        float boxLine(vec2 p, vec2 a, vec2 b, float w){
          vec2 pa = p - a, ba = b - a;
          float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
          return smoothstep(w, w * .35, length(pa - ba * h));
        }
        void main(){
          float weave = sin(vP.x * 18.) * sin(vP.y * 18.) * .006;
          vec3 col = vec3(.014, .052, .062) + weave;

          vec2 cell = fract(vP * .5) - .5;
          float fine = smoothstep(.035, .008, min(abs(cell.x), abs(cell.y))) * .22;
          vec2 viaCell = fract(vP * .25 + .125) - .5;
          float viaD = length(viaCell);
          float viaGold = smoothstep(.075, .05, viaD) - smoothstep(.04, .02, viaD);
          col += vec3(.04, .18, .22) * fine + vec3(.82, .68, .28) * max(0., viaGold) * .62;

          // 128-Bit IMC Copper Speed-Bus (-96, -6) -> (-122, -6) -> (-122, 12)
          float imcBus = boxLine(vP, vec2(-96., -6.), vec2(-120., -6.), 1.65)
                       + boxLine(vP, vec2(-120., -6.), vec2(-120., 12.), 1.55);
          float tracks = smoothstep(.18, .04, abs(fract((vP.y + vP.x * .2) * 2.4) - .5));
          float flow = pow(fract(vP.x * .09 + uTime * 1.65), 10.);
          vec3 busTint = mix(vec3(.32, .65, 1.), vec3(.35, .96, .80), uDual);
          col += vec3(.14, .32, .48) * imcBus * tracks * .7 + busTint * imcBus * tracks * flow * .95;

          // Parallel Serpentine DDR5 Length-Matched Trace Ribbons into the 4 DIMM Slots!
          float dimmTraces = boxLine(vP, vec2(-120., -8.), vec2(-148., -8.), 3.4);
          float wave = smoothstep(.16, .03, abs(fract(vP.x * 1.8 + sin(vP.y * 4.) * .25) - .5));
          col += vec3(.12, .45, .62) * dimmTraces * wave * (.45 + .55 * uRestored);

          // Memory Leak OOM warning pulse around Heap base when leaks active
          float leakGlow = boxLine(vP, vec2(-136., 20.), vec2(-136., 34.), 2.6) * uLeakAlert;
          col += vec3(1., .24, .38) * leakGlow * (.35 + .35 * sin(uTime * 9.));

          gl_FragColor = vec4(col, 1.);
        }`,
    });

    const slab = new THREE.Mesh(new THREE.BoxGeometry(W, 1.4, D), new THREE.MeshStandardMaterial({ color: 0x06161d, roughness: 0.6 }));
    slab.position.set(CX, -0.71, CZ);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), pcbMat);
    top.position.set(CX, 0.009, CZ);
    this.group.add(slab, top);

    // IMC Copper Speed-Boost Highway across the CPU -> RAM border (z = -6)!
    this.physics.addSpeedZone({ id: 'speed_imc_cpu_link', ax: -62.0, az: -6, bx: -96.0, bz: -6, width: 3.2, y: 0 });
    this.physics.addSpeedZone({ id: 'speed_imc_ram', ax: -96.0, az: -6, bx: -121.0, bz: -6, width: 3.2, y: 0 });

    // Open IMC 128-Bit Highway Archway at the District 02 <-> District 03 border (x = -96.0, z = -6.0)
    const steel = new THREE.MeshStandardMaterial({ color: 0x2b3e52, roughness: 0.35, metalness: 0.82 });
    const cyanBanner = new THREE.MeshBasicMaterial({ color: 0x4be8ff, transparent: true, opacity: 0.36, side: THREE.DoubleSide });
    const pL = new THREE.Mesh(new RoundedBoxGeometry(0.9, 4.4, 1.1, 2, 0.08), steel);
    pL.position.set(-96.0, 2.2, -9.8);
    const pR = new THREE.Mesh(new RoundedBoxGeometry(0.9, 4.4, 1.1, 2, 0.08), steel);
    pR.position.set(-96.0, 2.2, -2.2);
    const topBar = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.75, 8.7, 2, 0.08), steel);
    topBar.position.set(-96.0, 4.55, -6.0);
    const holo = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.75).rotateY(Math.PI / 2), cyanBanner);
    holo.position.set(-96.0, 3.85, -6.0);
    this.group.add(pL, pR, topBar, holo);
    this.physics.addBoxObstacle({ id: 'obs_imc_arch_l', x: -96.0, y: 0, z: -9.8, w: 1.0, d: 1.2, height: 4.5 });
    this.physics.addBoxObstacle({ id: 'obs_imc_arch_r', x: -96.0, y: 0, z: -2.2, w: 1.0, d: 1.2, height: 4.5 });

    // Direct Sky-Ramp descending from District 02's L3 Cache Vault (-108.2, 4.8, +9.0) -> IMC Mezzanine (-113.5, 1.6, +1.5) -> Ground!
    const mezMat = new THREE.MeshStandardMaterial({ color: 0x16293c, roughness: 0.4, metalness: 0.72 });
    const mez = new THREE.Mesh(new RoundedBoxGeometry(4.4, 1.6, 4.4, 2, 0.12), mezMat);
    mez.position.set(-113.5, 0.8, 1.5);
    this.group.add(mez);
    this.physics.addBoxDeck({ id: 'deck_imc_mezzanine', x: -113.5, y: 1.6, z: 1.5, w: 4.4, d: 4.4, thickness: 1.6, safe: true });
    for (let i = 0; i < 3; i++) {
      const sy = (3 - i) * 0.42;
      const sz = -1.2 - i * 1.3;
      const stMesh = new THREE.Mesh(new RoundedBoxGeometry(3.4, sy, 1.55, 2, 0.06), mezMat);
      stMesh.position.set(-113.5, sy * 0.5, sz);
      this.group.add(stMesh);
      this.physics.addBoxDeck({ id: `stair_imc_mez_${i}`, x: -113.5, y: sy, z: sz, w: 3.4, d: 1.55, thickness: sy, safe: false });
    }
    this.makeDistrictBridge('imc_sky_entry', new THREE.Vector3(-108.2, 4.8, 9.0), new THREE.Vector3(-113.5, 1.6, 3.2), 3.2, '#4be8ff', true);
  }

  buildDimmSkyscrapersAndCanyon() {
    // 4 Colossal 288-Pin DDR5 DIMM Monoliths rising along the Northern Ridge (z = -11.5, x = -124 .. -148)
    // Placed on the -Z background ridge so camera sightlines from +Z overview/tactical stay 100% clear!
    const darkHeatspreader = new THREE.MeshStandardMaterial({ color: 0x101c2c, roughness: 0.36, metalness: 0.78 });
    const slotPlastic = new THREE.MeshStandardMaterial({ color: 0x1c2a3a, roughness: 0.55, metalness: 0.35 });
    const goldPins = new THREE.MeshStandardMaterial({ color: 0xf4c542, roughness: 0.25, metalness: 0.92 });
    const latchMat = new THREE.MeshStandardMaterial({ color: 0xe6eef8, roughness: 0.3, metalness: 0.5 });

    const dimmConfigs = [
      { id: 'A1', x: -125.0, h: 14.5, populated: false },
      { id: 'A2', x: -131.5, h: 18.5, populated: true, channel: 'A' },
      { id: 'B1', x: -138.0, h: 14.5, populated: false },
      { id: 'B2', x: -144.5, h: 18.5, populated: true, channel: 'B' },
    ];

    for (const dm of dimmConfigs) {
      const g = new THREE.Group();
      g.position.set(dm.x, 0, -11.2);

      // Physical 288-Pin DIMM Motherboard Slot Base
      const slot = new THREE.Mesh(new RoundedBoxGeometry(2.4, 1.1, 7.6, 2, 0.1), slotPlastic);
      slot.position.y = 0.55;
      g.add(slot);

      if (dm.populated) {
        const pins = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.8, 7.0), goldPins);
        pins.position.y = 1.25;
        const stick = new THREE.Mesh(new RoundedBoxGeometry(1.75, dm.h, 7.2, 2, 0.22), darkHeatspreader);
        stick.position.y = 1.5 + dm.h * 0.5;

        const rgbMat = new THREE.MeshBasicMaterial({ color: dm.channel === 'A' ? 0x4be8ff : 0xff4b5c });
        const rgbCrest = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.35, 7.0), rgbMat);
        rgbCrest.position.y = 1.5 + dm.h + 0.55;
        const sideStrip = new THREE.Mesh(new THREE.BoxGeometry(1.86, dm.h * 0.82, 0.32), rgbMat);
        sideStrip.position.set(0, 1.5 + dm.h * 0.5, 3.55);

        // White Retention Latch Wing at front of DIMM slot (B2 starts tilted open until latched!)
        const latch = new THREE.Mesh(new RoundedBoxGeometry(0.7, 1.9, 0.65, 2, 0.08), latchMat);
        latch.position.set(0, 1.3, 4.05);
        if (dm.channel === 'B') {
          latch.rotation.x = 0.52;
          this.dimmLatches.push(latch);
        }

        g.add(pins, stick, rgbCrest, sideStrip, latch);
        this.dimmRgbMats.push({ mat: rgbMat, channel: dm.channel });
      } else {
        // Empty DIMM slot gold contact channel
        const groove = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 6.8), goldPins);
        groove.position.y = 1.12;
        g.add(groove);
      }

      this.group.add(g);
      this.physics.addBoxObstacle({ id: `obs_dimm_${dm.id}`, x: dm.x, y: 0, z: -11.2, w: 2.6, d: 7.8, height: dm.populated ? 20 : 1.3 });
    }

    // Digital Forest of 6 Glowing DRAM Trench-Capacitor Crystal Wells in the Canyon (-103..-118, z: -1..+15)
    const capStemMat = new THREE.MeshStandardMaterial({ color: 0x163244, roughness: 0.32, metalness: 0.72 });
    const capCoords = [
      [-104.5, -1.5], [-109.5, -2.5], [-106.5, 5.5],
      [-111.0, 9.5],  [-116.5, 11.5], [-119.5, -1.8],
    ];
    capCoords.forEach(([cx, cz], idx) => {
      const cg = new THREE.Group();
      cg.position.set(cx, 0, cz);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.85, 0.9, 14), capStemMat);
      base.position.y = 0.45;
      const cMat = new THREE.MeshBasicMaterial({ color: 0x4be8ff, transparent: true, opacity: 0.86 });
      const crystal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.55, 8), cMat);
      crystal.position.y = 1.65;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.045, 8, 24).rotateX(Math.PI / 2), cMat);
      ring.position.y = 1.3;
      cg.add(base, crystal, ring);
      this.group.add(cg);
      this.capTrees.push({ mat: cMat, ring, phase: idx * 1.05 });
      this.physics.addCylinderObstacle({ id: `obs_dram_cap_${idx}`, x: cx, y: 0, z: cz, radius: 0.9, height: 2.6 });
    });

    // Physical DIMM Dual-Channel Latch Switch [E] at (-115.5, 0, +5.5)
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 1.25, 14), slotPlastic);
    ped.position.set(-115.5, 0.625, 5.5);
    this.latchBeaconMat = new THREE.MeshBasicMaterial({ color: 0xff4b5c });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), this.latchBeaconMat);
    beacon.position.set(-115.5, 1.5, 5.5);
    this.group.add(ped, beacon);

    this.physics.addInteractable({
      id: 'switch_dimm_latch',
      kind: 'field_switch',
      data: 'dimm_latch',
      x: -115.5, y: 1.0, z: 5.5,
      radius: 3.2,
      label: { ka: 'DIMM A2/B2 ფიქსატორი: 128-ბიტიანი Dual-Channel ჩაკეტვა', en: 'DIMM A2/B2 Latch: Lock 128-Bit Dual-Channel Bus' },
    });
    this.waypointPos.set('switch_dimm_latch', new THREE.Vector3(-115.5, 2.55, 5.5));

    // 2 Moving DRAM Capacitor Discharge Orbs patrolling the IMC Speed-Bus until Dual-Channel is latched!
    for (let i = 0; i < 2; i++) {
      const hz = this.physics.addSurgeHazard({
        id: `ram_surge_${i}`,
        ax: -105.5 - i * 6.0, y: 0.8, az: -9.2,
        bx: -105.5 - i * 6.0, bz: -2.4,
        radius: 0.95, speed: 0.60, phase: i * 0.5, active: true,
      });
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.56, 1), new THREE.MeshBasicMaterial({ color: 0x38d6ff }));
      this.group.add(orb);
      this.ramSurgeOrbs.push({ mesh: orb, hz });
    }
  }

  buildHeapTerrace() {
    // Elevated 22m x 22m Heap Matrix & Pointer Terrace at (-136, y=3.4, +12) -> spans x: [-147..-125], z: [1..23]
    const CX = -136, CZ = 12, H = 3.4, S = 22.0;
    const terraceMat = new THREE.MeshStandardMaterial({ color: 0x162b3d, roughness: 0.36, metalness: 0.74 });
    const siliconGrid = new THREE.MeshStandardMaterial({ color: 0x0b1622, roughness: 0.4, metalness: 0.62 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0c040, roughness: 0.26, metalness: 0.9 });
    const mintGlow = new THREE.MeshBasicMaterial({ color: 0x58eec6 });

    const base = new THREE.Mesh(new RoundedBoxGeometry(S, H, S, 3, 0.32), terraceMat);
    base.position.set(CX, H * 0.5, CZ);
    const pad = new THREE.Mesh(new RoundedBoxGeometry(17.6, 0.2, 17.6, 2, 0.08), siliconGrid);
    pad.position.set(CX, H + 0.08, CZ);
    const trim = new THREE.Mesh(new THREE.RingGeometry(9.6, 9.95, 48).rotateX(-Math.PI / 2), mintGlow);
    trim.position.set(CX, H + 0.03, CZ);
    this.group.add(base, pad, trim);

    this.physics.addBoxDeck({ id: 'deck_ram_heap', x: CX, y: H, z: CZ, w: S, d: S, thickness: H, safe: true });

    // Smooth 6-Step Gold DIMM Contact Staircase on East Rim (x = -117.5 -> -124.5, z = +12; 0.49m per step, overlaps -125.0!)
    for (let i = 0; i < 6; i++) {
      const sy = (i + 1) * 0.49;
      const sx = -117.5 - i * 1.40;
      const stepMesh = new THREE.Mesh(new RoundedBoxGeometry(1.75, sy, 4.2, 2, 0.06), i % 2 === 0 ? terraceMat : goldMat);
      stepMesh.position.set(sx, sy * 0.5, CZ);
      this.group.add(stepMesh);
      this.physics.addBoxDeck({ id: `stair_ram_${i}`, x: sx, y: sy, z: CZ, w: 1.75, d: 4.2, thickness: sy, safe: false });
    }

    // DRAM Refresh Updraft Vortex beside Staircase (-120.5, 0, +4.8) for fast aerial lift!
    const upX = -120.5, upZ = 4.8;
    const upRing = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.13, 10, 28).rotateX(Math.PI / 2), mintGlow);
    upRing.position.set(upX, 0.08, upZ);
    const upCol = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.8, 5.6, 18, 1, true), new THREE.MeshBasicMaterial({
      color: 0x4be8ff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    upCol.position.set(upX, 2.8, upZ);
    this.group.add(upRing, upCol);
    this.physics.addUpdraft({ id: 'updraft_ram_heap', x: upX, y: 0, z: upZ, radius: 2.0, height: 6.2 });

    // 6 Physical 3D Heap Address Bank Pillars (0x0000 .. 0x5E00) arranged on North & South rims of the Heap Terrace!
    const colPositions = [
      [-130.0, 4.4], [-136.0, 4.4], [-142.0, 4.4],
      [-130.0, 19.6], [-136.0, 19.6], [-142.0, 19.6],
    ];
    MEM_BLOCKS.forEach((blk, idx) => {
      const [bx, bz] = colPositions[idx];
      const bh = blk.mb >= 1024 ? 2.5 : blk.mb >= 512 ? 2.0 : 1.5;
      const mat = new THREE.MeshStandardMaterial({
        color: blk.kind === 'corrupt' ? 0xff3b58 : blk.kind === 'reserved' ? 0x6c7a89 : 0x38d6ff,
        emissive: blk.kind === 'corrupt' ? 0x5e0a18 : 0x083448,
        roughness: 0.3,
        metalness: 0.58,
      });
      const colMesh = new THREE.Mesh(new RoundedBoxGeometry(1.7, bh, 1.7, 2, 0.14), mat);
      colMesh.position.set(bx, H + 0.1 + bh * 0.5, bz);
      this.group.add(colMesh);
      this.heapColumns.set(blk.addr, { mesh: colMesh, mat, blk, baseY: H + 0.1 + bh * 0.5 });
      this.physics.addBoxObstacle({ id: `obs_heap_${blk.addr}`, x: bx, y: H, z: bz, w: 1.75, d: 1.75, height: 3.2 });
    });
  }

  buildGarbageCollectorDeck() {
    // Garbage Collector & Memory Leak Reactor Deck at (-136, y=4.6, +40, r=8.4)
    const st = RAM_STATIONS.ram_gc;
    const g = new THREE.Group();
    g.position.copy(st.pos);

    const dark = new THREE.MeshStandardMaterial({ color: 0x132030, roughness: 0.44, metalness: 0.68 });
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x58eec6 });

    const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(st.r, st.r * 0.93, 0.6, 36), dark);
    topDisc.position.y = -0.3;
    this.gcRimMat = new THREE.MeshBasicMaterial({ color: 0xff5b72 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(st.r - 0.12, 0.08, 10, 48).rotateX(Math.PI / 2), this.gcRimMat);
    rim.position.y = 0.02;
    g.add(topDisc, rim);

    // Spinning Mark-and-Sweep Compactor Rotor at back of GC Deck
    this.gcRotor = new THREE.Group();
    this.gcRotor.position.set(0, 2.2, 3.8);
    this.gcRotor.add(
      new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.12, 10, 36), ringMat),
      new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.08, 10, 32).rotateY(Math.PI / 3), ringMat),
    );
    g.add(this.gcRotor);

    // 3 Towering Red Memory Leak Cubes pulsing around the GC Reactor (shrink & vanish when swept!)
    for (const [idx, lx] of [[-4.2, 'leak_events'], [0, 'leak_textures'], [4.2, 'leak_dom']].map((v, i) => [i, v])) {
      const [xOff, leakId] = lx;
      const lMat = new THREE.MeshStandardMaterial({ color: 0xff3b5c, emissive: 0x6b0b1c, roughness: 0.32, metalness: 0.45 });
      const cube = new THREE.Mesh(new RoundedBoxGeometry(1.65, 2.4, 1.65, 2, 0.14), lMat);
      cube.position.set(st.pos.x + xOff, st.pos.y + 1.25, st.pos.z + 3.6);
      this.group.add(cube);
      this.leakCubes.push({ id: leakId, mesh: cube, baseX: st.pos.x + xOff, baseY: st.pos.y + 1.25, baseZ: st.pos.z + 3.6, phase: idx * 1.4 });
    }

    this.group.add(g);
    this.physics.addDiscDeck({ id: 'deck_ram_gc', x: st.pos.x, y: st.pos.y, z: st.pos.z, radius: st.r, safe: true });

    // RGB Memory Bus Bridge connecting Heap Terrace (-136, 3.4, 22.6) -> GC Deck (-136, 4.6, 32.1)
    const gcA = new THREE.Vector3(-136.0, 3.4, 22.6);
    const gcB = new THREE.Vector3(-136.0, 4.6, 32.1);
    this.makeDistrictBridge('gc_bridge', gcA, gcB, 3.6, '#58eec6', false);

    // Overhead ARGB DDR5 Light-Bar Arch over the bridge + Secret High Jetpack Overlook (-136, y=8.4, +25.5)!
    const archMat = new THREE.MeshStandardMaterial({ color: 0x20384e, roughness: 0.3, metalness: 0.85, emissive: 0x0a2636 });
    for (const s of [-2.1, 2.1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-136 + s, 3.5, 22.4),
        new THREE.Vector3(-136 + s, 8.1, 25.5),
        new THREE.Vector3(-136 + s, 4.7, 32.0),
      ]);
      this.group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.34, 10, false), archMat));
    }
    const ovPos = new THREE.Vector3(-136.0, 8.4, 25.5);
    const ovDeck = new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.45, 4.6, 2, 0.1), archMat);
    ovDeck.position.set(ovPos.x, ovPos.y - 0.225, ovPos.z);
    const ovRim = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.05, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x4be8ff, side: THREE.DoubleSide }));
    ovRim.position.set(ovPos.x, ovPos.y + 0.02, ovPos.z);
    this.group.add(ovDeck, ovRim);
    this.physics.addBoxDeck({ id: 'deck_ram_secret_overlook', x: ovPos.x, y: ovPos.y, z: ovPos.z, w: 4.6, d: 4.6, thickness: 0.45, safe: false });
  }

  buildXmpSwapVault() {
    // DDR5-6400 XMP & Emergency NVMe Swap Vault at (-164, y=4.8, +12, r=7.8)
    const st = RAM_STATIONS.ram_xmp;
    const g = new THREE.Group();
    g.position.copy(st.pos);

    const dark = new THREE.MeshStandardMaterial({ color: 0x141930, roughness: 0.42, metalness: 0.72 });
    const violet = new THREE.MeshBasicMaterial({ color: 0xa88bff });
    const cyan = new THREE.MeshBasicMaterial({ color: 0x4be8ff });

    const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(st.r, st.r * 0.93, 0.6, 36), dark);
    topDisc.position.y = -0.3;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(st.r - 0.12, 0.08, 10, 48).rotateX(Math.PI / 2), violet);
    rim.position.y = 0.02;
    g.add(topDisc, rim);

    // 4 PMIC & NVMe Swap Buffer Monoliths
    for (const [sx, sz] of [[-3.6, -3.2], [3.6, -3.2], [-3.6, 3.2], [3.6, 3.2]]) {
      const bank = new THREE.Mesh(new RoundedBoxGeometry(1.1, 3.5, 1.1, 2, 0.1), dark);
      bank.position.set(sx, 1.75, sz);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.0, 1.16), sz < 0 ? cyan : violet);
      strip.position.set(sx, 1.75, sz);
      g.add(bank, strip);
      this.physics.addCylinderObstacle({ id: `obs_xmp_${sx}_${sz}`, x: st.pos.x + sx, y: st.pos.y, z: st.pos.z + sz, radius: 0.8, height: 3.6 });
    }
    this.group.add(g);
    this.physics.addDiscDeck({ id: 'deck_ram_xmp', x: st.pos.x, y: st.pos.y, z: st.pos.z, radius: st.r, safe: true });

    // Hard-Light 128-Bit Burst Bridge (-146.5, 3.4, 12) -> (-156.7, 4.8, 12)
    this.makeDistrictBridge('swap_bridge', new THREE.Vector3(-146.5, 3.4, 12), new THREE.Vector3(-156.7, 4.8, 12), 3.4, '#a88bff', false);

    // Moving 64-Bit Burst-Transfer Shuttle (-146.4 <-> -158.8, z = +16.2) overlapping both Heap Terrace & XMP Disc!
    this.burstShuttlePhys = this.physics.addMovingDeck({
      id: 'shuttle_ddr5_burst',
      ax: -146.4, ay: 3.45, az: 16.2,
      bx: -158.8, by: 4.80, bz: 16.2,
      w: 3.4, d: 3.4, speed: 0.62,
    });
    this.burstShuttleMesh = new THREE.Mesh(
      new RoundedBoxGeometry(3.4, 0.35, 3.4, 2, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x2c4b68, roughness: 0.34, metalness: 0.82 }),
    );
    this.group.add(this.burstShuttleMesh);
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
      id: `bridge_ram_${id}`, ax: a.x, ay: a.y, az: a.z, bx: b.x, by: b.y, bz: b.z, width, enabled: initiallyOn,
    });
    this.bridgeMeshes.set(id, { mesh, u: bridgeU, physId: `bridge_ram_${id}` });
  }

  buildNpcsConsolesAndArtifacts() {
    // NPC MEMORIA-8 on Heap Matrix Terrace
    const mDef = RAM_NPCS.memoria;
    const mPos = new THREE.Vector3(-128.5, 3.4, 8.6);
    const mg = new THREE.Group();
    mg.position.copy(mPos);
    const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(mDef.color) });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.48, 20, 16), new THREE.MeshStandardMaterial({ color: 0xdcf4ff, roughness: 0.26, metalness: 0.48 }));
    body.position.y = 1.35;
    const face = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.26, 0.24, 3, 0.08), new THREE.MeshStandardMaterial({ color: 0x091826, roughness: 0.4 }));
    face.position.set(0, 1.38, 0.34);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), glowMat);
    eyeL.position.set(-0.12, 1.39, 0.47);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.12;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.036, 8, 32).rotateX(Math.PI / 2), glowMat);
    halo.position.y = 1.35;
    mg.add(body, face, eyeL, eyeR, halo);
    this.group.add(mg);
    this.npcMeshes.push({ group: mg, baseY: mPos.y, halo });

    this.physics.addInteractable({
      id: 'npc_memoria', kind: 'npc', data: 'memoria',
      x: mPos.x, y: mPos.y + 1.1, z: mPos.z, radius: 3.2, label: mDef.name,
    });

    const placeConsole = (id, kindData, pos, color, label) => {
      const g = new THREE.Group();
      g.position.copy(pos);
      const pedMat = new THREE.MeshStandardMaterial({ color: 0x18283a, roughness: 0.4, metalness: 0.7 });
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

    placeConsole('console_ram_alloc', 'ram_alloc', new THREE.Vector3(-135.5, 3.4, 12.0), '#58eec6', {
      ka: 'Heap Pointer & Address Allocator კონსოლი', en: 'Heap Pointer & Address Allocator Console',
    });
    placeConsole('console_ram_gc', 'ram_gc', new THREE.Vector3(-136.0, 4.6, 36.8), '#ff6b88', {
      ka: 'Mark & Sweep Garbage Collector კონსოლი', en: 'Mark & Sweep Garbage Collector Console',
    });
    placeConsole('console_ram_xmp', 'ram_xmp', new THREE.Vector3(-164.0, 4.8, 12.0), '#a88bff', {
      ka: 'DDR5-6400 XMP, Refresh & Swap კონსოლი', en: 'DDR5-6400 XMP, Refresh & Swap Console',
    });

    // 5 Collectible DDR5 RAM Codex Artifacts
    for (const art of RAM_ARTIFACTS) {
      const [x, y, z] = art.pos;
      const isSecret = art.id === 'art_ram_secret_stack';
      const col = new THREE.Color(isSecret ? '#ffd166' : '#4be8ff');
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

  buildMemoryBurstPulses() {
    const geo = new THREE.SphereGeometry(0.16, 10, 8);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x4be8ff });
      const m = new THREE.Mesh(geo, mat);
      this.group.add(m);
      this.pulses.push({ mesh: m, mat, p: i / 12 });
    }
  }

  syncRamState(ramDiag, ramState, collectedSet) {
    this.lastDiag = ramDiag;
    this.lastState = ramState;
    this.u.uDual.value = ramDiag.dualChannelOk ? 1 : 0;
    this.u.uLeakAlert.value = ramDiag.oomRisk ? 1 : 0;
    this.u.uRestored.value = ramDiag.ramRestored ? 1 : 0;

    for (const [id, on] of Object.entries(ramDiag.bridges)) {
      const b = this.bridgeMeshes.get(id);
      if (!b) continue;
      b.u.uActive.value = on ? 1 : 0;
      this.physics.setSurfaceEnabled(b.physId, on);
    }

    // Snap DIMM B2 white latch closed once Dual-Channel is locked!
    for (const latch of this.dimmLatches) {
      latch.rotation.x = ramDiag.dualChannelOk ? 0 : 0.52;
    }
    if (this.latchBeaconMat) this.latchBeaconMat.color.setHex(ramDiag.dualChannelOk ? 0x58eec6 : 0xff4b5c);

    for (const so of this.ramSurgeOrbs) {
      so.hz.active = !ramDiag.dualChannelOk;
      so.mesh.visible = !ramDiag.dualChannelOk;
    }

    // Update Heap Address Columns according to pointer mapping!
    const usedAddrs = new Set(Object.values(ramState.pointers ?? {}));
    for (const [addr, hc] of this.heapColumns) {
      if (hc.blk.kind === 'corrupt') {
        hc.mat.color.setHex(0xff3b58);
        hc.mat.emissive.setHex(usedAddrs.has(addr) ? 0x990c22 : 0x3b0812);
      } else if (hc.blk.kind === 'reserved') {
        hc.mat.color.setHex(usedAddrs.has(addr) ? 0xff9838 : 0x526476);
        hc.mat.emissive.setHex(usedAddrs.has(addr) ? 0x683204 : 0x101822);
      } else if (usedAddrs.has(addr)) {
        hc.mat.color.setHex(0x58eec6);
        hc.mat.emissive.setHex(0x105846);
      } else {
        hc.mat.color.setHex(0x38b6e6);
        hc.mat.emissive.setHex(0x082a3c);
      }
    }

    // Shrink & hide swept Memory Leak cubes on Garbage Collector Deck!
    const swept = new Set(ramState.sweptLeaks ?? []);
    for (const lc of this.leakCubes) {
      lc.swept = swept.has(lc.id);
    }
    if (this.gcRimMat) this.gcRimMat.color.setHex(ramDiag.oomRisk ? 0xff4b68 : 0x58eec6);

    for (const [id, o] of this.artifactMeshes) {
      const got = collectedSet.has(id);
      o.group.visible = !got;
      const physCol = this.physics.collectibles.find(c => c.id === id);
      if (physCol) physCol.collected = got;
    }
  }

  update(t, dt) {
    this.u.uTime.value = t;
    const dual = this.lastDiag?.dualChannelOk;
    const restored = this.lastDiag?.ramRestored;

    // Animate towering DDR5 ARGB Light-Bars!
    for (const d of this.dimmRgbMats) {
      if (restored) {
        const hue = (0.48 + 0.08 * Math.sin(t * 2.2 + (d.channel === 'B' ? 0.9 : 0))) % 1;
        d.mat.color.setHSL(hue, 0.88, 0.60);
      } else if (dual) {
        d.mat.color.setHex(d.channel === 'A' ? 0x4be8ff : 0x58eec6);
      } else {
        d.mat.color.setHex(d.channel === 'A' ? 0x4be8ff : (Math.sin(t * 8) > 0 ? 0xff4b5c : 0x4a1622));
      }
    }

    // Pulse DRAM Trench-Capacitor Crystal Wells (64ms Refresh wave!)
    const refreshFast = this.lastDiag?.autoRefresh ? 7.5 : 2.5;
    for (const ct of this.capTrees) {
      const w = 0.5 + 0.5 * Math.sin(t * refreshFast + ct.phase);
      ct.ring.position.y = 0.95 + w * 1.15;
      ct.mat.opacity = 0.55 + 0.4 * w;
    }

    for (const so of this.ramSurgeOrbs) {
      if (!so.mesh.visible) continue;
      so.mesh.position.set(so.hz.x, so.hz.y, so.hz.z);
      so.mesh.rotation.y = t * 6.5;
    }

    // Animate Garbage Collector Compactor Rotor & Memory Leak Cubes
    if (this.gcRotor) {
      const spd = this.lastDiag?.oomRisk ? 1.2 : 6.4;
      this.gcRotor.rotation.z = t * spd;
      this.gcRotor.rotation.y = Math.sin(t * 1.4) * 0.45;
    }
    for (const lc of this.leakCubes) {
      const targetScale = lc.swept ? 0.001 : (1.0 + 0.14 * Math.sin(t * 6.5 + lc.phase));
      const cur = lc.mesh.scale.x + (targetScale - lc.mesh.scale.x) * Math.min(1, dt * 8);
      lc.mesh.scale.setScalar(cur);
      lc.mesh.visible = cur > 0.03;
      lc.mesh.position.y = lc.baseY + Math.sin(t * 4 + lc.phase) * 0.12;
    }

    if (this.burstShuttleMesh && this.burstShuttlePhys) {
      this.burstShuttleMesh.position.set(this.burstShuttlePhys.x, this.burstShuttlePhys.y - 0.17, this.burstShuttlePhys.z);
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

    // High-speed Memory Burst Pulses flying IMC -> Heap Matrix -> GC / XMP Vault
    const pts = [
      new THREE.Vector3(-97, 1.4, -6),
      new THREE.Vector3(-118, 1.9, 4),
      new THREE.Vector3(-136, 5.6, 12),
      new THREE.Vector3(-164, 6.2, 12),
    ];
    const activeSegs = this.lastDiag?.gcOk ? 3 : this.lastDiag?.dualChannelOk ? 2 : 1;
    for (const pl of this.pulses) {
      pl.p = (pl.p + dt * (restored ? 0.65 : 0.30)) % 1;
      const f = pl.p * activeSegs;
      const idx = Math.min(activeSegs - 1, Math.floor(f));
      const lt = f - idx;
      pl.mesh.position.lerpVectors(pts[idx], pts[idx + 1], lt);
      pl.mesh.position.y += Math.sin(lt * Math.PI) * 1.5;
      pl.mat.color.setHex(restored ? 0x58eec6 : 0x4be8ff);
    }
  }
}
