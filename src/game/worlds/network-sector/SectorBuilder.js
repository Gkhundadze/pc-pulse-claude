import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Globe } from '../../../renderer/scene/globe.js';
import { ARTIFACTS, NPCS } from './missions.js';

// Builds District 01 of the Colossal Cosmic Motherboard ("ქსელის უბანი პლატაზე — NIC & Network Harbor"):
// 1. Playable PCB District (62m x 56m) with real etched copper trace shader, gold vias, PCIe x1 slot,
//    64-pin LAN Controller IC rooftop, Cooling Fan Updraft Vortex, Moving DMA Data Shuttle,
//    M.2 Wi-Fi Daughterboard + vibrating 25MHz Quartz Crystal, H5007NL Magnetics Surge Transformer,
//    and Colossal RJ-45 Ethernet Harbor Gate on the cliff edge of the Motherboard!
// 2. Distant Mega-Motherboard Horizon Landmarks (CPU Socket Citadel + 16 Golden Core Skyscrapers + Copper Heatpipes,
//    DDR5 RAM Monolith Canyon, GPU Twin-Fan Reactor) showing this is 1 neighborhood of a huge map!
// 3. Off-Board Cosmic Network Nodes extending from the RJ-45 Port into space (Router Node, DNS Star-Node,
//    Transit Relay Node + Secret Jetpack Vault, and Cloud Server Sanctum).

const NOISE = /* glsl */`
float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
`;

export const STATIONS = {
  pcb_spawn: { id: 'pcb_spawn', pos: new THREE.Vector3(0, 0, 14),       r: 8,   color: '#58eec6', title: 'PCIe Bus Terminal (Motherboard)' },
  lan_chip:  { id: 'lan_chip',  pos: new THREE.Vector3(-13.5, 3.2, -5), r: 6.5, color: '#4be8ff', title: 'U12 LAN Controller IC (Rooftop)' },
  wifi_m2:   { id: 'wifi_m2',   pos: new THREE.Vector3(16.5, 2.2, -10), r: 6.5, color: '#ffb84d', title: 'M.2 Wi-Fi Radio & 25MHz Crystal' },
  rj45_port: { id: 'rj45_port', pos: new THREE.Vector3(0, 0, -25.5),    r: 7,   color: '#58eec6', title: 'RJ-45 Harbor & H5007NL Magnetics' },
  router:    { id: 'router',    pos: new THREE.Vector3(0, 1.6, -49.0),  r: 8.4, color: '#ffb84d', title: 'Router Node (192.168.1.1)' },
  dns:       { id: 'dns',       pos: new THREE.Vector3(-22, 2.8, -56),  r: 7.4, color: '#70b5ff', title: 'DNS Star-Node (Port 53)' },
  relay:     { id: 'relay',     pos: new THREE.Vector3(9.5, 3.0, -70),  r: 8.6, color: '#ff8a5c', title: 'Transit Relay Node (TTL)' },
  sanctum:   { id: 'sanctum',   pos: new THREE.Vector3(0, 4.6, -93.0),  r: 9.2, color: '#c68bff', title: 'Cloud Server Node (104.21.44.12)' },
};

const RELAY_PODS = {
  alpha: new THREE.Vector3(3.5, 5.6, -64.5),
  beta:  new THREE.Vector3(16.5, 6.0, -68.5),
  gamma: new THREE.Vector3(7.0, 6.4, -79.5),
};

export class SectorBuilder {
  constructor(scene, physics) {
    this.scene = scene;
    this.physics = physics;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.u = { uTime: { value: 0 }, uVictory: { value: 0 }, uSurge: { value: 1 }, uLoad: { value: 0.25 } };
    this.bridgeMeshes = new Map();
    this.npcMeshes = [];
    this.artifactMeshes = new Map();
    this.packets = [];
    this.surgeOrbs = [];
    this.waypointPos = new Map();
    this.cpuTowers = [];

    this.buildCosmicSky();
    this.buildPlanetBackdrop();
    this.buildColossalMotherboardHorizon();
    this.buildPlayableNicDistrict();
    this.buildOffBoardNetworkNodes();
    this.buildNpcsAndConsoles();
    this.buildArtifacts();
    this.buildPacketStreamPool();
    this.buildWaypointBeacon();
  }

  loadEarthTextures(earth, maxAniso = 8) {
    if (earth && this.globe) return this.globe.load(earth, maxAniso);
  }

  buildCosmicSky() {
    const sky = new THREE.Mesh(new THREE.SphereGeometry(260, 36, 24), new THREE.ShaderMaterial({
      uniforms: this.u,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime, uVictory; varying vec3 vP; ${NOISE}
        void main(){
          vec3 p = normalize(vP);
          float n = fbm(p * 2.5 + vec3(uTime * .004, 0., uTime * .003));
          float m = fbm(p * 4.8 - n * 1.4 + uTime * .004);
          vec3 base = mix(vec3(.003, .008, .020), vec3(.009, .025, .048), smoothstep(-.5, .7, p.y));
          vec3 nebTeal = vec3(.02, .16, .22) * pow(max(0., n * m * 2.2), 2.1);
          vec3 nebViolet = vec3(.12, .04, .20) * pow(m, 2.9) * smoothstep(-.3, .65, p.y);
          vec3 nebGold = vec3(.18, .10, .03) * pow(n, 3.3) * (.3 + .7 * uVictory);
          gl_FragColor = vec4(base + nebTeal + nebViolet + nebGold, 1.);
        }`,
    }));
    sky.renderOrder = -20;
    this.group.add(sky);

    const count = 2800;
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(120 + Math.random() * 110);
      v.toArray(pos, i * 3);
      seed[i] = Math.random();
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    this.group.add(new THREE.Points(sg, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        attribute float seed; uniform float uTime; varying float vS;
        void main(){
          vS = seed;
          float tw = .65 + .35 * sin(uTime * (.8 + seed * 2.4) + seed * 50.);
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (1.2 + 2.8 * pow(seed, 3.)) * tw;
        }`,
      fragmentShader: /* glsl */`
        varying float vS;
        void main(){
          float d = length(gl_PointCoord - .5) * 2.;
          vec3 col = mix(vec3(.62, .85, 1.), vec3(1., .86, .66), fract(vS * 9.1));
          gl_FragColor = vec4(col * smoothstep(1., .1, d) * (.45 + .55 * vS), 1.);
        }`,
    })));
  }

  buildPlanetBackdrop() {
    this.globe = new Globe();
    this.globe.group.position.set(42, -10, -68);
    this.globe.group.scale.setScalar(3.1);
    this.globe.setSatelliteTraffic(true);
    this.group.add(this.globe.group);
  }

  // Distant Mega-Motherboard Continents & Skyline (CPU Citadel, Heatpipes, DDR5 RAM Canyon, GPU Reactor!)
  // Shows viscerally that our playable Network District is 1 neighborhood on a massive open-world PCB!
  buildColossalMotherboardHorizon() {
    const horizon = new THREE.Group();

    // Expanded Mega-PCB Base Slab stretching West & South-West into the horizon (-150..+31, -30..+110)
    const megaBoardMat = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: 'varying vec2 vW; void main(){ vec4 wp = modelMatrix * vec4(position, 1.); vW = wp.xz; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: /* glsl */`
        uniform float uTime; varying vec2 vW;
        void main(){
          vec2 g = abs(fract(vW * .25) - .5);
          float trace = smoothstep(.04, .0, min(g.x, g.y));
          float pulse = pow(fract(vW.x * .03 + vW.y * .02 - uTime * .35), 18.);
          vec3 pcb = vec3(.018, .058, .054) + vec3(.02, .11, .09) * trace + vec3(.12, .55, .48) * trace * pulse;
          gl_FragColor = vec4(pcb, 1.);
        }`,
    });
    const westContinent = new THREE.Mesh(new THREE.BoxGeometry(120, 2.2, 130), megaBoardMat);
    westContinent.position.set(-92, -1.25, 34);
    const southContinent = new THREE.Mesh(new THREE.BoxGeometry(64, 2.2, 74), megaBoardMat);
    southContinent.position.set(0, -1.25, 62);
    horizon.add(westContinent, southContinent);

    const metalMat = new THREE.MeshStandardMaterial({ color: 0x33485c, roughness: 0.35, metalness: 0.8 });
    const darkSilicon = new THREE.MeshStandardMaterial({ color: 0x101c2a, roughness: 0.45, metalness: 0.65 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd4743b, roughness: 0.28, metalness: 0.88, emissive: 0x3d1604 });
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xffc83d });
    const ramRgbMat = new THREE.MeshBasicMaterial({ color: 0x4be8ff });
    const gpuGlowMat = new THREE.MeshBasicMaterial({ color: 0xa584ff });

    // 1. CPU Socket Citadel (-74, 0, +42): Giant IHS + 16 Pulsing Golden Core Skyscrapers!
    const cpuGroup = new THREE.Group();
    cpuGroup.position.set(-74, 0, 42);
    const ihs = new THREE.Mesh(new RoundedBoxGeometry(30, 3.2, 30, 3, 0.5), metalMat);
    ihs.position.y = 1.6;
    cpuGroup.add(ihs);
    for (let ix = 0; ix < 4; ix++) {
      for (let iz = 0; iz < 4; iz++) {
        const core = new THREE.Mesh(new RoundedBoxGeometry(4.2, 14, 4.2, 2, 0.3), goldMat);
        core.position.set((ix - 1.5) * 5.6, 8.5, (iz - 1.5) * 5.6);
        cpuGroup.add(core);
        this.cpuTowers.push({ mesh: core, phase: ix * 1.3 + iz * 0.9 });
      }
    }
    // Colossal Copper Heatpipe Viaducts arching across the sky from CPU Citadel to GPU Reactor!
    for (const zOff of [-3.5, 3.5]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-74, 3.5, 42 + zOff),
        new THREE.Vector3(-52, 15.5, 58 + zOff),
        new THREE.Vector3(-18, 16.5, 68 + zOff),
        new THREE.Vector3(12, 4.0, 68 + zOff),
      ]);
      const pipe = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 1.05, 12, false), copperMat);
      horizon.add(pipe);
    }
    horizon.add(cpuGroup);

    // 2. DDR5 RAM Monolith Canyon (-108, 0, +10): Twin Skyscraper Memory Sticks!
    for (const rx of [-104, -116]) {
      const stick = new THREE.Mesh(new RoundedBoxGeometry(3.4, 24, 54, 2, 0.3), darkSilicon);
      stick.position.set(rx, 12, 16);
      const rgbTop = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.6, 53), ramRgbMat);
      rgbTop.position.set(rx, 24.4, 16);
      horizon.add(stick, rgbTop);
    }

    // 3. GPU Shader Reactor (+12, 0, +68): Giant Cooling Shroud + Spinning Violet Turbine!
    const gpuShroud = new THREE.Mesh(new RoundedBoxGeometry(28, 8.5, 22, 3, 0.5), darkSilicon);
    gpuShroud.position.set(12, 4.25, 68);
    this.horizonGpuRing = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.35, 10, 36).rotateX(Math.PI / 2), gpuGlowMat);
    this.horizonGpuRing.position.set(12, 8.8, 68);
    horizon.add(gpuShroud, this.horizonGpuRing);

    this.group.add(horizon);
  }

  // Playable District 01: NIC & Network Harbor right on the Motherboard PCB!
  buildPlayableNicDistrict() {
    // Main PCB Deck: x in [-30..+30], z in [-30..+24] -> center (0, 0, -3), size 60 x 54
    const W = 60, D = 54, CZ = -3;
    this.physics.addBoxDeck({ id: 'pcb_main_board', x: 0, y: 0, z: CZ, w: W, d: D, safe: true });

    // Rich Multi-Layer Etched Copper PCB Surface Shader
    const pcbMat = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: 'varying vec2 vP; void main(){ vec4 wp = modelMatrix * vec4(position, 1.); vP = wp.xz; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: /* glsl */`
        uniform float uTime, uVictory, uSurge; varying vec2 vP;
        float boxLine(vec2 p, vec2 a, vec2 b, float w){
          vec2 pa = p - a, ba = b - a;
          float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
          return smoothstep(w, w * .35, length(pa - ba * h));
        }
        void main(){
          // Deep emerald-teal fiberglass solder mask with subtle weave
          float weave = sin(vP.x * 18.) * sin(vP.y * 18.) * .006;
          vec3 col = vec3(.018, .062, .058) + weave;

          // Fine PCB copper sub-traces (45-degree & orthogonal)
          vec2 cell = fract(vP * .5) - .5;
          float fine = smoothstep(.035, .008, min(abs(cell.x), abs(cell.y))) * .22;
          // Gold-plated Via holes at grid intersections
          vec2 viaCell = fract(vP * .25 + .125) - .5;
          float viaD = length(viaCell);
          float viaGold = smoothstep(.075, .05, viaD) - smoothstep(.04, .02, viaD);

          col += vec3(.04, .20, .17) * fine;
          col += vec3(.82, .66, .24) * max(0., viaGold) * .65;

          // Major Copper Bus 1: PCIe Speed-Boost Highway (0, +15) -> (0, -26)
          float mainBus = boxLine(vP, vec2(0., 15.), vec2(0., -26.), 1.35);
          float busTracks = smoothstep(.18, .04, abs(fract(vP.x * 2.2) - .5));
          float flow1 = pow(fract(-vP.y * .08 - uTime * 1.4), 10.);
          col += vec3(.10, .42, .36) * mainBus * busTracks * .65;
          col += vec3(.28, .96, .84) * mainBus * busTracks * flow1 * .85;

          // Major Copper Bus 2: Branch to U12 LAN Controller (-13.5, -5)
          float lanBus = boxLine(vP, vec2(0., 2.), vec2(-13.5, -5.), .95);
          float flow2 = pow(fract((vP.x - vP.y) * .09 + uTime * 1.1), 10.);
          col += vec3(.10, .35, .52) * lanBus * .7 + vec3(.30, .88, 1.) * lanBus * flow2;

          // Major Copper Bus 3: Branch to M.2 Wi-Fi Radio (+16.5, -10)
          float wifiBus = boxLine(vP, vec2(0., -4.), vec2(16.5, -10.), .95);
          col += vec3(.38, .25, .08) * wifiBus * .65 + vec3(1., .74, .28) * wifiBus * flow2 * .8;

          // Surge warning glow near H5007NL (-16..-25) when unfiltered
          float surgeZone = boxLine(vP, vec2(-7., -19.), vec2(7., -19.), .85) * uSurge;
          col += vec3(1., .22, .30) * surgeZone * (.45 + .45 * sin(uTime * 10.));

          // Board gold edge trim
          float edge = smoothstep(2.2, .3, min(30. - abs(vP.x), 27. - abs(vP.y + 3.)));
          col += vec3(.55, .44, .16) * edge * .22;

          gl_FragColor = vec4(col, 1.);
        }`,
    });

    const boardSlab = new THREE.Mesh(new THREE.BoxGeometry(W, 1.4, D), new THREE.MeshStandardMaterial({ color: 0x071a18, roughness: 0.6 }));
    boardSlab.position.set(0, -0.71, CZ);
    const boardTop = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), pcbMat);
    boardTop.position.set(0, 0.008, CZ);
    this.group.add(boardSlab, boardTop);

    // Register Copper Speed-Boost Highway along central PCIe/Ethernet bus!
    this.physics.addSpeedZone({ id: 'speed_pcie_main', ax: 0, az: 15, bx: 0, bz: -17, width: 2.8, y: 0 });

    const darkPkg = new THREE.MeshStandardMaterial({ color: 0x111923, roughness: 0.44, metalness: 0.45 });
    const aluminum = new THREE.MeshStandardMaterial({ color: 0xc8d6e2, roughness: 0.22, metalness: 0.88 });
    const goldPin = new THREE.MeshStandardMaterial({ color: 0xf2be42, roughness: 0.25, metalness: 0.90 });
    const ceramicTan = new THREE.MeshStandardMaterial({ color: 0x8d5b34, roughness: 0.52, metalness: 0.18 });
    const steelShield = new THREE.MeshStandardMaterial({ color: 0x7a90a4, roughness: 0.28, metalness: 0.86 });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x4be8ff });
    const mintGlow = new THREE.MeshBasicMaterial({ color: 0x58eec6 });
    const amberGlow = new THREE.MeshBasicMaterial({ color: 0xffb84d });

    // ------------------------------------------------------------------
    // SUB-AREA A: Giant PCIe x1 Gold-Finger Connector Slot (behind spawn at z = +22.4) & SMD Capacitor Alley!
    const pcieHousing = new THREE.Mesh(new RoundedBoxGeometry(18, 2.5, 2.2, 2, 0.15), darkPkg);
    pcieHousing.position.set(0, 1.25, 22.4);
    this.group.add(pcieHousing);
    this.physics.addBoxObstacle({ id: 'obs_pcie_slot', x: 0, y: 0, z: 22.4, w: 18, d: 2.2, height: 2.6 });
    for (let i = -7; i <= 7; i++) {
      if (i === -3) continue; // authentic PCIe key notch!
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.8, 2.34), goldPin);
      pin.position.set(i * 1.05, 1.1, 22.4);
      this.group.add(pin);
    }

    // Architectural Electrolytic Capacitors (silver cylinders) & 1R0 Ferrite Inductors lining the PCB!
    const capCoords = [[-9.5, 13], [-9.5, 9.2], [9.5, 13], [9.5, 9.2], [-22, -16], [-22, -20], [22, 6], [22, 2]];
    capCoords.forEach(([cx, cz], idx) => {
      const cap = new THREE.Group();
      cap.position.set(cx, 0, cz);
      const base = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.35, 2.3, 2, 0.08), darkPkg);
      base.position.y = 0.175;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 2.35, 22), aluminum);
      body.position.y = 1.45;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1.03, 2.1, 22, 1, true, 0, 0.9), darkPkg);
      stripe.position.y = 1.45;
      cap.add(base, body, stripe);
      this.group.add(cap);
      this.physics.addCylinderObstacle({ id: `obs_cap_${idx}`, x: cx, y: 0, z: cz, radius: 1.12, height: 2.7 });
    });

    // Stepped SMD Ceramic Capacitors forming smooth climbable stairs (5 steps x 0.54m <= stepHeight 0.72m!)
    // Walking from the front climbs smoothly 0 -> 0.54 -> 1.08 -> 1.62 -> 2.16 -> 2.70 -> 3.20;
    // Walking into the tall sides from y = 0 hits solid side-walls and never clips!
    const stairSteps = [
      { x: -13.5, z: 6.5, y: 0.54, w: 3.8, d: 1.55 },
      { x: -13.5, z: 5.1, y: 1.08, w: 3.8, d: 1.55 },
      { x: -13.5, z: 3.7, y: 1.62, w: 3.8, d: 1.55 },
      { x: -13.5, z: 2.3, y: 2.16, w: 3.8, d: 1.55 },
      { x: -13.5, z: 0.9, y: 2.70, w: 3.8, d: 1.55 },
    ];
    stairSteps.forEach((st, idx) => {
      const smd = new THREE.Mesh(new RoundedBoxGeometry(st.w, st.y, st.d, 2, 0.06), ceramicTan);
      smd.position.set(st.x, st.y * 0.5, st.z);
      const endL = new THREE.Mesh(new THREE.BoxGeometry(0.42, st.y + 0.02, st.d + 0.04), aluminum);
      endL.position.set(st.x - st.w * 0.5 + 0.2, st.y * 0.5, st.z);
      const endR = endL.clone();
      endR.position.x = st.x + st.w * 0.5 - 0.2;
      this.group.add(smd, endL, endR);
      this.physics.addBoxDeck({ id: `stair_lan_${idx}`, x: st.x, y: st.y, z: st.z, w: st.w, d: st.d, thickness: st.y, safe: false });
    });

    // ------------------------------------------------------------------
    // SUB-AREA B: U12 LAN Controller IC Building (-13.5, y=3.2, -5) with 64 Gull-Wing Pins & Spinning Fan Updraft!
    const lanX = -13.5, lanZ = -5.0, lanH = 3.2, lanW = 10.6;
    const lanBody = new THREE.Mesh(new RoundedBoxGeometry(lanW, lanH, lanW, 3, 0.22), darkPkg);
    lanBody.position.set(lanX, lanH * 0.5, lanZ);
    const lanDieRing = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.85, 32).rotateX(-Math.PI / 2), cyanGlow);
    lanDieRing.position.set(lanX, lanH + 0.02, lanZ);
    this.group.add(lanBody, lanDieRing);
    this.physics.addBoxDeck({ id: 'deck_lan_ic', x: lanX, y: lanH, z: lanZ, w: lanW, d: lanW, safe: true, solidSides: true, baseY: 0 });

    // 64 Metallic Gull-Wing IC Pins around all 4 sides!
    for (let side = 0; side < 4; side++) {
      for (let p = 0; p < 14; p++) {
        const offset = (p - 6.5) * 0.66;
        const pin = new THREE.Mesh(new THREE.BoxGeometry(side < 2 ? 0.26 : 0.85, 0.95, side < 2 ? 0.85 : 0.26), aluminum);
        const px = side < 2 ? lanX + offset : lanX + (side === 2 ? -1 : 1) * (lanW * 0.5 + 0.35);
        const pz = side < 2 ? lanZ + (side === 0 ? -1 : 1) * (lanW * 0.5 + 0.35) : lanZ + offset;
        pin.position.set(px, 0.48, pz);
        this.group.add(pin);
      }
    }

    // Two Port Status Pillars on U12 LAN IC Rooftop (collision indicator!)
    for (const [sx, mat] of [[-2.8, cyanGlow], [2.8, amberGlow]]) {
      const pil = new THREE.Mesh(new RoundedBoxGeometry(0.8, 1.5, 0.8, 2, 0.08), darkPkg);
      pil.position.set(lanX + sx, lanH + 0.75, lanZ + 2.2);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), mat.clone());
      bulb.position.set(lanX + sx, lanH + 1.65, lanZ + 2.2);
      if (sx > 0) this.auxBeaconMat = bulb.material;
      this.group.add(pil, bulb);
    }

    // Kinetic Spinning PCB Cooling Fan Vortex (Updraft Vent at x: -5.8, z: -4.8) — lifts astronaut onto U12 Rooftop!
    const fanX = -5.8, fanZ = -4.8;
    const fanFrame = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.25, 0.45, 24), darkPkg);
    fanFrame.position.set(fanX, 0.225, fanZ);
    this.updraftBlades = new THREE.Group();
    this.updraftBlades.position.set(fanX, 0.36, fanZ);
    for (let b = 0; b < 7; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.06, 0.38), aluminum);
      blade.rotation.y = (b / 7) * Math.PI * 2;
      blade.rotation.x = 0.35;
      this.updraftBlades.add(blade);
    }
    this.updraftColumn = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.95, 5.8, 20, 1, true), new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime; varying vec2 vUv;
        void main(){
          float swirl = .5 + .5 * sin(vUv.x * 18.85 + vUv.y * 8. - uTime * 7.);
          float fade = (1. - vUv.y) * smoothstep(0., .15, vUv.y);
          gl_FragColor = vec4(vec3(.28, .92, 1.) * swirl * fade * .42, swirl * fade * .38);
        }`,
    }));
    this.updraftColumn.position.set(fanX, 3.1, fanZ);
    this.group.add(fanFrame, this.updraftBlades, this.updraftColumn);
    this.physics.addUpdraft({ id: 'fan_updraft_lan', x: fanX, y: 0, z: fanZ, radius: 2.05, height: 6.2 });

    // ------------------------------------------------------------------
    // SUB-AREA C: Moving DMA Bus Shuttle + Elevated M.2 Wi-Fi Radio Card (+16.5, y=2.2, -10) & 25MHz Quartz!
    this.dmaShuttlePhys = this.physics.addMovingDeck({
      id: 'shuttle_dma_wifi',
      ax: 4.2, ay: 0.45, az: -9.5,
      bx: 9.8, by: 2.15, bz: -9.5,
      w: 3.6, d: 3.6, speed: 0.55,
    });
    this.dmaShuttleMesh = new THREE.Group();
    const shPad = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.36, 3.6, 2, 0.08), steelShield);
    shPad.position.y = -0.18;
    const shRim = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.5, 6).rotateX(-Math.PI / 2), amberGlow);
    shRim.position.y = 0.02;
    this.dmaShuttleMesh.add(shPad, shRim);
    this.group.add(this.dmaShuttleMesh);

    // M.2 Wi-Fi Daughterboard Platform (+16.5, y=2.2, -10)
    const wfX = 16.5, wfY = 2.2, wfZ = -10.0;
    const wifiPcb = new THREE.Mesh(new RoundedBoxGeometry(10.8, 0.45, 11.4, 2, 0.12), new THREE.MeshStandardMaterial({ color: 0x0d382c, roughness: 0.45 }));
    wifiPcb.position.set(wfX, wfY - 0.225, wfZ);
    const wifiStandoff1 = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, wfY, 12), steelShield);
    wifiStandoff1.position.set(wfX - 4, wfY * 0.5, wfZ - 4);
    const wifiStandoff2 = wifiStandoff1.clone();
    wifiStandoff2.position.set(wfX + 4, wfY * 0.5, wfZ + 4);
    // Vibrating 25.000 MHz Quartz Crystal Oscillator + Twin Gold Coax Antenna Towers
    this.quartzCrystal = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.9, 2.6, 3, 0.2), steelShield);
    this.quartzCrystal.position.set(wfX + 2.4, wfY + 0.45, wfZ + 2.2);
    this.quartzWave = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.4, 32).rotateX(-Math.PI / 2), mintGlow);
    this.quartzWave.position.set(wfX + 2.4, wfY + 0.04, wfZ + 2.2);
    for (const azOff of [-2.4, 0.6]) {
      const coax = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 4.2, 14), goldPin);
      coax.position.set(wfX + 3.6, wfY + 2.1, wfZ + azOff);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 12), cyanGlow);
      tip.position.set(wfX + 3.6, wfY + 4.3, wfZ + azOff);
      this.group.add(coax, tip);
    }
    this.group.add(wifiPcb, wifiStandoff1, wifiStandoff2, this.quartzCrystal, this.quartzWave);
    this.physics.addBoxDeck({ id: 'deck_wifi_m2', x: wfX, y: wfY, z: wfZ, w: 10.8, d: 11.4, safe: true, solidSides: true, baseY: 0 });

    // ------------------------------------------------------------------
    // SUB-AREA D: H5007NL Magnetics Transformer & Dynamic High-Voltage Surge Bus (z = -19) + Colossal RJ-45 Harbor (z = -28)!
    const magBox = new THREE.Mesh(new RoundedBoxGeometry(4.8, 2.4, 3.0, 2, 0.14), darkPkg);
    magBox.position.set(-7.6, 1.2, -19.5);
    this.surgeSwitchBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), new THREE.MeshBasicMaterial({ color: 0xff4b5c }));
    this.surgeSwitchBeacon.position.set(-5.0, 1.45, -19.5);
    const swPed = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.5, 1.2, 12), steelShield);
    swPed.position.set(-5.0, 0.6, -19.5);
    this.group.add(magBox, swPed, this.surgeSwitchBeacon);
    this.physics.addBoxObstacle({ id: 'obs_h5007nl', x: -7.6, y: 0, z: -19.5, w: 4.8, d: 3.0, height: 2.5 });

    // Physical Field Action Switch [E] right on the board (flips H5007NL surge isolation immediately without a menu!)
    this.physics.addInteractable({
      id: 'switch_h5007nl',
      kind: 'field_switch',
      data: 'surge_filter',
      x: -5.0, y: 1.0, z: -19.5,
      radius: 3.0,
      label: { ka: 'H5007NL ტრანსფორმატორი: ძაბვის ფილტრის ჩართვა', en: 'H5007NL Magnetics: Engage Surge Isolation' },
    });
    this.waypointPos.set('switch_h5007nl', new THREE.Vector3(-5.0, 2.5, -19.5));

    // 3 Moving High-Voltage Red Surge Orbs racing across z = -19 until H5007NL is switched ON!
    for (let i = 0; i < 3; i++) {
      const physHz = this.physics.addSurgeHazard({
        id: `surge_${i}`,
        ax: -4.2, y: 0.75, az: -19.0,
        bx: 7.5, bz: -19.0,
        radius: 0.95, speed: 0.58, phase: i / 3, active: true,
      });
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), new THREE.MeshBasicMaterial({ color: 0xff3b52 }));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 8, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff8a5c }));
      orb.add(ring);
      this.group.add(orb);
      this.surgeOrbs.push({ mesh: orb, hz: physHz });
    }

    // Colossal Shielded RJ-45 Ethernet Port Archway at the northern cliff of the Motherboard (0, 0, -28.5)!
    const rjGroup = new THREE.Group();
    rjGroup.position.set(0, 0, -28.5);
    const rjLeft = new THREE.Mesh(new RoundedBoxGeometry(2.2, 5.2, 3.6, 2, 0.12), steelShield);
    rjLeft.position.set(-3.9, 2.6, 0);
    const rjRight = rjLeft.clone();
    rjRight.position.x = 3.9;
    const rjRoof = new THREE.Mesh(new RoundedBoxGeometry(10.0, 1.3, 3.8, 2, 0.12), steelShield);
    rjRoof.position.set(0, 5.6, 0);
    this.rjLedLink = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.75, 3.9), new THREE.MeshBasicMaterial({ color: 0xff4b5c }));
    this.rjLedLink.position.set(-3.6, 5.6, 0);
    this.rjLedAct = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.75, 3.9), amberGlow);
    this.rjLedAct.position.set(3.6, 5.6, 0);
    // 8 Gold RJ-45 Contact Spring Pins hanging from inside the archway roof!
    for (let p = 0; p < 8; p++) {
      const gPin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.1, 2.4), goldPin);
      gPin.position.set((p - 3.5) * 0.62, 4.65, 0);
      gPin.rotation.x = 0.25;
      rjGroup.add(gPin);
    }
    rjGroup.add(rjLeft, rjRight, rjRoof, this.rjLedLink, this.rjLedAct);
    this.group.add(rjGroup);
    this.physics.addBoxObstacle({ id: 'obs_rj_l', x: -3.9, y: 0, z: -28.5, w: 2.2, d: 3.6, height: 5.4 });
    this.physics.addBoxObstacle({ id: 'obs_rj_r', x: 3.9, y: 0, z: -28.5, w: 2.2, d: 3.6, height: 5.4 });

    // District Perimeter Gates on West Edge (CPU Sector Gate unlocks and turns Emerald when District 01 is completed!)
    this.cpuGateLaserMat = null;
    for (const [gz, isCpu] of [[6, true], [-14, false]]) {
      const gateFrame = new THREE.Mesh(new RoundedBoxGeometry(0.6, 3.6, 6.4, 2, 0.08), steelShield);
      gateFrame.position.set(-29.6, 1.8, gz);
      const lMat = new THREE.MeshBasicMaterial({
        color: 0xff8a5c, transparent: true, opacity: 0.26, side: THREE.DoubleSide,
      });
      if (isCpu) this.cpuGateLaserMat = lMat;
      const laser = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.8).rotateY(Math.PI / 2), lMat);
      laser.position.set(-29.5, 1.6, gz);
      this.group.add(gateFrame, laser);
      this.physics.addBoxObstacle({ id: `obs_gate_${gz}`, x: -29.6, y: 0, z: gz, w: 0.8, d: 6.4, height: 3.8 });
    }
    this.physics.addInteractable({
      id: 'pcb_cpu_sector_gate',
      kind: 'portal',
      x: -28.2, y: 1.2, z: 6,
      radius: 3.6,
      label: { ka: 'CPU უბნის კარიბჭე (დაასრულე უბანი / ფინალი)', en: 'CPU District Gate (Chapter Summary / Finale)' },
    });

    // Player spawns at PCIe Bus Terminal facing North (-Z) across the rich Motherboard District!
    this.physics.setSpawn(0, 0.2, 13.5, Math.PI);
  }

  // Off-Board Cosmic Network Nodes floating in space beyond the RJ-45 Harbor Cliff!
  buildOffBoardNetworkNodes() {
    for (const id of ['router', 'dns', 'relay', 'sanctum']) {
      const st = STATIONS[id];
      const g = this.makeCosmicNodePlatform(st);
      this.decorateCosmicNode(id, g, st);
    }

    // Secret Lower Jetpack Vault near Transit Relay Node + Golden Plasma Jump-Pad!
    const secretPos = new THREE.Vector3(20.5, -1.2, -66.0);
    const sg = new THREE.Group();
    sg.position.copy(secretPos);
    const deck = new THREE.Mesh(new RoundedBoxGeometry(6.2, 0.6, 6.2, 3, 0.14), new THREE.MeshStandardMaterial({ color: 0x1a1530, roughness: 0.4, metalness: 0.7 }));
    deck.position.y = -0.3;
    const goldRim = new THREE.Mesh(new THREE.RingGeometry(2.5, 2.8, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide }));
    goldRim.position.y = 0.02;

    const padGroup = new THREE.Group();
    padGroup.position.set(-1.7, 0.03, -0.8);
    const padRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 10, 28).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x58eec6 }));
    const padBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.92, 2.4, 18, 1, true), new THREE.MeshBasicMaterial({
      color: 0x58eec6, transparent: true, opacity: 0.28, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    padBeam.position.y = 1.2;
    padGroup.add(padRing, padBeam);
    sg.add(deck, goldRim, padGroup);
    this.group.add(sg);
    this.physics.addBoxDeck({ id: 'deck_secret_vault', x: secretPos.x, y: secretPos.y, z: secretPos.z, w: 6.2, d: 6.2, safe: false });
    this.physics.addJumpPad({ id: 'jp_secret_to_relay', x: secretPos.x - 1.7, y: secretPos.y, z: secretPos.z - 0.8, radius: 1.35, vx: -7.6, vy: 16.4, vz: -2.3 });

    // Bridges from RJ-45 Harbor Cliff (0, 0, -29.6) -> Cosmic Network Nodes!
    const rjExit = { pos: new THREE.Vector3(0, 0, -29.2), r: 0.8 };
    this.makeHardLightBridge('rj45_router', rjExit, STATIONS.router, '#58eec6', false);
    this.makeHardLightBridge('router_dns', STATIONS.router, STATIONS.dns, '#70b5ff', false);
    this.makeHardLightBridge('router_relay', STATIONS.router, STATIONS.relay, '#ffb84d', false);
    this.makeHardLightBridge('relay_sanctum', STATIONS.relay, STATIONS.sanctum, '#c68bff', false);
  }

  makeCosmicNodePlatform({ id, pos, r, color }) {
    const g = new THREE.Group();
    g.position.copy(pos);
    const col = new THREE.Color(color);
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x0b1726, roughness: 0.54, metalness: 0.5 });
    const underMat = new THREE.MeshStandardMaterial({ color: 0x07101a, roughness: 0.6, metalness: 0.65 });
    const rimMat = new THREE.MeshBasicMaterial({ color: col });

    const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.94, 0.55, 36), deckMat);
    topDisc.position.y = -0.275;
    const underCone = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.22, 2.4, 24), underMat);
    underCone.position.y = -1.7;
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(r - 0.12, 0.075, 10, 48).rotateX(Math.PI / 2), rimMat);
    rimRing.position.y = 0.02;

    const hexFloor = new THREE.Mesh(new THREE.CircleGeometry(r - 0.2, 42).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { uTime: this.u.uTime, uColor: { value: col }, uRad: { value: r } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime, uRad; uniform vec3 uColor; varying vec2 vP;
        void main(){
          float d = length(vP);
          float rings = smoothstep(.05, .0, abs(fract(d * .5) - .5) - .45);
          float pulse = exp(-pow(d - mod(uTime * 3.4, uRad), 2.) * 1.8) * .38;
          float a = rings * .25 + pulse * .45;
          gl_FragColor = vec4(uColor * a, a);
        }`,
    }));
    hexFloor.position.y = 0.015;
    g.add(topDisc, underCone, rimRing, hexFloor);
    this.group.add(g);
    this.physics.addDiscDeck({ id: `deck_${id}`, x: pos.x, y: pos.y, z: pos.z, radius: r, safe: true });
    return g;
  }

  decorateCosmicNode(id, g, st) {
    const dark = new THREE.MeshStandardMaterial({ color: 0x16293d, roughness: 0.4, metalness: 0.68 });
    const cyan = new THREE.MeshBasicMaterial({ color: 0x4be8ff });
    const amber = new THREE.MeshBasicMaterial({ color: 0xffb84d });
    const mint = new THREE.MeshBasicMaterial({ color: 0x58eec6 });
    const violet = new THREE.MeshBasicMaterial({ color: 0xc68bff });

    if (id === 'router') {
      const spire = new THREE.Group();
      spire.position.set(0, 0, -1.8);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 4.4, 8), dark);
      tower.position.y = 2.2;
      this.routerBeaconMat = new THREE.MeshBasicMaterial({ color: 0xff4b5c });
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 14), this.routerBeaconMat);
      beacon.position.y = 4.8;
      spire.add(tower, beacon);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.4, 8), dark);
        ant.position.set(Math.cos(a) * 1.15, 3.8, Math.sin(a) * 1.15);
        spire.add(ant);
      }
      g.add(spire);
      this.physics.addCylinderObstacle({ id: 'obs_router_spire', x: st.pos.x, y: st.pos.y, z: st.pos.z - 1.8, radius: 1.5, height: 5.5 });
    } else if (id === 'dns') {
      this.dnsMount = new THREE.Group();
      this.dnsMount.position.set(-1.6, 1.4, -1.5);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.1, 1.5, 14), dark);
      ped.position.set(-1.6, 0.75, -1.5);
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 0.45, 0.85, 24, 1, true), new THREE.MeshStandardMaterial({
        color: 0x1c3a56, roughness: 0.3, metalness: 0.75, side: THREE.DoubleSide,
      }));
      dish.rotation.x = Math.PI / 2;
      const laserGeo = new THREE.CylinderGeometry(0.07, 0.14, 36, 10);
      laserGeo.translate(0, 18, 0);
      laserGeo.rotateX(Math.PI / 2);
      this.dnsLaser = new THREE.Mesh(laserGeo, new THREE.MeshBasicMaterial({
        color: 0x4be8ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      this.dnsMount.add(dish, this.dnsLaser);
      g.add(ped, this.dnsMount);
      this.physics.addCylinderObstacle({ id: 'obs_dns_ped', x: st.pos.x - 1.6, y: st.pos.y, z: st.pos.z - 1.5, radius: 1.25, height: 3.4 });
    } else if (id === 'relay') {
      this.relayPodMeshes = {};
      for (const [rk, rpos] of Object.entries(RELAY_PODS)) {
        const pod = new THREE.Group();
        pod.position.copy(rpos);
        pod.add(
          new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), dark),
          new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.06, 8, 28), rk === 'gamma' ? mint : amber),
        );
        this.group.add(pod);
        this.relayPodMeshes[rk] = pod;
      }
    } else if (id === 'sanctum') {
      for (const sx of [-4.2, 4.2]) {
        const mono = new THREE.Mesh(new RoundedBoxGeometry(1.1, 4.8, 1.1, 3, 0.12), dark);
        mono.position.set(sx, 2.4, -1.6);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.2, 1.16), violet);
        strip.position.set(sx, 2.4, -1.6);
        g.add(mono, strip);
        this.physics.addCylinderObstacle({ id: `obs_sanc_${sx}`, x: st.pos.x + sx, y: st.pos.y, z: st.pos.z - 1.6, radius: 0.85, height: 5.0 });
      }
      const gate = new THREE.Group();
      gate.position.set(0, 2.6, -6.2);
      gate.add(
        new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.16, 12, 42), dark),
        new THREE.Mesh(new THREE.TorusGeometry(2.08, 0.06, 10, 42), cyan),
      );
      g.add(gate);
      this.physics.addInteractable({
        id: 'warp_portal_cpu',
        kind: 'portal',
        x: st.pos.x, y: st.pos.y + 1.2, z: st.pos.z - 5.4,
        radius: 3.1,
        label: { ka: 'შემდეგი უბანი პლატაზე: CPU Socket Citadel', en: 'Next Motherboard District: CPU Socket Citadel' },
      });
    }
  }

  makeHardLightBridge(id, stationA, stationB, colorHex, initiallyOn = false) {
    const dir = new THREE.Vector3().subVectors(stationB.pos, stationA.pos);
    const dirXZ = new THREE.Vector3(dir.x, 0, dir.z).normalize();
    const a = stationA.pos.clone().addScaledVector(dirXZ, stationA.r - 0.35);
    const b = stationB.pos.clone().addScaledVector(dirXZ, -(stationB.r - 0.35));
    const span = new THREE.Vector3().subVectors(b, a);
    const length = span.length();
    const width = 3.2;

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
          float flow = fract(vUv.y * (uLen * .35) - uTime * 1.4);
          float chevron = smoothstep(.18, .0, abs(flow - .5) - abs(vUv.x - .5) * .35);
          if (uActive > .5) {
            float alpha = (.24 + chevron * .46 + rail * .75) * edge + rail * .55;
            gl_FragColor = vec4(uColor * alpha, clamp(alpha, 0., .95));
          } else {
            float dash = step(.55, fract(vUv.y * uLen * .45 - uTime * .4));
            float ghost = rail * dash * .40;
            gl_FragColor = vec4(vec3(1., .28, .36) * ghost, ghost);
          }
        }`,
    }));
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    mesh.position.copy(mid);
    mesh.position.y += 0.03;
    mesh.lookAt(b.x, b.y + 0.03, b.z);
    this.group.add(mesh);

    this.physics.addBridge({
      id: `bridge_${id}`, ax: a.x, ay: a.y, az: a.z, bx: b.x, by: b.y, bz: b.z, width, enabled: initiallyOn,
    });
    this.bridgeMeshes.set(id, { mesh, u: bridgeU, physId: `bridge_${id}` });
  }

  buildNpcsAndConsoles() {
    const placeNpc = (npcId, pos) => {
      const def = NPCS[npcId];
      const g = new THREE.Group();
      g.position.copy(pos);
      const shellMat = new THREE.MeshStandardMaterial({ color: 0xdbeaf7, roughness: 0.3, metalness: 0.4 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x102030, roughness: 0.4, metalness: 0.7 });
      const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(def.color) });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 16), shellMat);
      body.position.y = 1.32;
      const face = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.26, 0.24, 3, 0.08), darkMat);
      face.position.set(0, 1.35, 0.34);
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), glowMat);
      eyeL.position.set(-0.12, 1.36, 0.47);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.12;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.032, 8, 28).rotateX(Math.PI / 2), glowMat);
      halo.position.y = 1.32;
      g.add(body, face, eyeL, eyeR, halo);
      this.group.add(g);

      this.npcMeshes.push({ group: g, baseY: pos.y, halo, phase: Math.random() * 6.28 });
      this.physics.addInteractable({
        id: `npc_${npcId}`, kind: 'npc', data: npcId,
        x: pos.x, y: pos.y + 1.1, z: pos.z, radius: 3.1, label: def.name,
      });
    };

    placeNpc('aria', new THREE.Vector3(2.8, 0, 12.2));
    placeNpc('hop', new THREE.Vector3(-2.8, STATIONS.router.pos.y, STATIONS.router.pos.z + 1.5));
    placeNpc('echo', new THREE.Vector3(-2.6, STATIONS.sanctum.pos.y, STATIONS.sanctum.pos.z + 1.8));

    const placeConsole = (id, puzzleKind, pos, color, label) => {
      const g = new THREE.Group();
      g.position.copy(pos);
      const pedMat = new THREE.MeshStandardMaterial({ color: 0x132638, roughness: 0.4, metalness: 0.68 });
      const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.85 });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 1.05, 12), pedMat);
      base.position.y = 0.525;
      const screen = new THREE.Mesh(new RoundedBoxGeometry(1.05, 0.68, 0.06, 2, 0.02), glowMat);
      screen.position.set(0, 1.42, 0);
      screen.rotation.x = -0.28;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.78, 24).rotateX(-Math.PI / 2), glowMat);
      ring.position.y = 0.02;
      g.add(base, screen, ring);
      this.group.add(g);

      this.physics.addCylinderObstacle({ id: `obs_${id}`, x: pos.x, y: pos.y, z: pos.z, radius: 0.55, height: 1.7 });
      this.physics.addInteractable({ id, kind: 'console', data: puzzleKind, x: pos.x, y: pos.y + 1.0, z: pos.z, radius: 3.0, label });
      this.waypointPos.set(id, pos.clone().add(new THREE.Vector3(0, 2.4, 0)));
    };

    // Console 1 sits atop the 64-pin U12 LAN Controller IC Rooftop!
    placeConsole('console_switch', 'switch', new THREE.Vector3(-13.5, 3.2, -5.8), '#4be8ff', {
      ka: 'U12 LAN ჩიპის კონსოლი (IP კონფლიქტი)', en: 'U12 LAN Chip Console (IP Conflict)',
    });
    // Console 2..5 on the Cosmic Network Nodes off the RJ-45 Harbor
    placeConsole('console_router', 'router', new THREE.Vector3(2.6, STATIONS.router.pos.y, STATIONS.router.pos.z + 1.5), '#ffb84d', {
      ka: 'Router Node · Default Gateway კონსოლი', en: 'Router Node · Default Gateway Console',
    });
    placeConsole('console_dns', 'dns', new THREE.Vector3(STATIONS.dns.pos.x + 2.0, STATIONS.dns.pos.y, STATIONS.dns.pos.z + 1.2), '#70b5ff', {
      ka: 'DNS Star-Node · ტელესკოპის კონსოლი', en: 'DNS Star-Node · Telescope Console',
    });
    placeConsole('console_relay', 'relay', new THREE.Vector3(STATIONS.relay.pos.x, STATIONS.relay.pos.y, STATIONS.relay.pos.z - 1.5), '#ff8a5c', {
      ka: 'Transit Relay · Routing & TTL კონსოლი', en: 'Transit Relay · Routing & TTL Console',
    });
    placeConsole('console_sanctum', 'sanctum', new THREE.Vector3(STATIONS.sanctum.pos.x, STATIONS.sanctum.pos.y, STATIONS.sanctum.pos.z + 0.8), '#c68bff', {
      ka: 'Cloud Server · TCP Handshake ბირთვი', en: 'Cloud Server · TCP Handshake Core',
    });
  }

  buildArtifacts() {
    for (const art of ARTIFACTS) {
      const [x, y, z] = art.pos;
      const isSecret = art.id === 'art_secret_tcp';
      const col = new THREE.Color(isSecret ? '#ffd166' : '#58eec6');
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.add(
        new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: col })),
        new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), new THREE.MeshBasicMaterial({ color: col, wireframe: true, transparent: true, opacity: 0.5 })),
      );
      this.group.add(g);
      this.artifactMeshes.set(art.id, { group: g, baseY: y });
      this.physics.addCollectible({ id: art.id, x, y, z, radius: 1.35, data: art });
    }
  }

  buildPacketStreamPool() {
    const orbGeo = new THREE.SphereGeometry(0.16, 12, 10);
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x4be8ff });
      const mesh = new THREE.Mesh(orbGeo, mat);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({
        color: 0x4be8ff, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      mesh.add(halo);
      this.group.add(mesh);
      this.packets.push({ mesh, mat, haloMat: halo.material, progress: i / 16 });
    }
  }

  buildWaypointBeacon() {
    this.waypointGroup = new THREE.Group();
    this.waypointGroup.add(
      new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), new THREE.MeshBasicMaterial({ color: 0xffd166 })),
      new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 8, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd166 })),
    );
    this.scene.add(this.waypointGroup);
  }

  nodeWorldPos(hopId) {
    if (hopId === 'pcie') return new THREE.Vector3(0, 1.8, 16);
    if (hopId === 'lan_chip') return new THREE.Vector3(-13.5, 4.8, -5);
    if (hopId === 'rj45') return new THREE.Vector3(0, 2.8, -28.5);
    if (STATIONS[hopId]) return STATIONS[hopId].pos.clone().add(new THREE.Vector3(0, 2.85, 0));
    if (RELAY_PODS[hopId]) return RELAY_PODS[hopId].clone();
    if (hopId === 'broken_link') return new THREE.Vector3(11, 5.8, -83);
    return new THREE.Vector3(0, 1.8, 14);
  }

  syncNetworkState(diag, dnsDishTarget, collectedSet, activeMission) {
    this.lastDiag = diag;
    this.u.uVictory.value = diag.connected ? 1 : 0;
    this.u.uSurge.value = diag.surgeFiltered ? 0 : 1;

    for (const [id, on] of Object.entries(diag.bridges)) {
      const b = this.bridgeMeshes.get(id);
      if (!b) continue;
      b.u.uActive.value = on ? 1 : 0;
      this.physics.setSurfaceEnabled(b.physId, on);
    }

    // Update High-Voltage Surge Hazards & H5007NL Magnetics status LED!
    for (const so of this.surgeOrbs) {
      so.hz.active = !diag.surgeFiltered;
      so.mesh.visible = !diag.surgeFiltered;
    }
    if (this.surgeSwitchBeacon) this.surgeSwitchBeacon.material.color.setHex(diag.surgeFiltered ? 0x58eec6 : 0xff4b5c);
    if (this.cpuGateLaserMat) this.cpuGateLaserMat.color.setHex(diag.connected ? 0x58eec6 : 0xff8a5c);
    if (this.rjLedLink) this.rjLedLink.material.color.setHex(diag.boardExitOk ? 0x58eec6 : 0xff4b5c);
    if (this.auxBeaconMat) this.auxBeaconMat.color.setHex(diag.lanOk ? 0x58eec6 : 0xff4b5c);
    if (this.routerBeaconMat) this.routerBeaconMat.color.setHex(diag.gatewayOk ? 0x58eec6 : 0xff4b5c);

    this.dnsAimPoint = dnsDishTarget === 'sanctum'
      ? STATIONS.sanctum.pos.clone().add(new THREE.Vector3(0, 3.2, 0))
      : dnsDishTarget === 'relay'
        ? RELAY_PODS.alpha.clone()
        : new THREE.Vector3(-48, 16, -78);

    for (const [id, o] of this.artifactMeshes) {
      const got = collectedSet.has(id);
      o.group.visible = !got;
      const physCol = this.physics.collectibles.find(c => c.id === id);
      if (physCol) physCol.collected = got;
    }

    const wpId = activeMission && !diag.connected ? activeMission.waypoint : null;
    this.waypointCurrent = (wpId && this.waypointPos.get(wpId)) || null;
    this.waypointGroup.visible = !!this.waypointCurrent;
  }

  update(t, dt, camera, telemetry) {
    this.u.uTime.value = t;
    const cpuLoad = (telemetry?.cpu ?? 22) / 100;
    this.u.uLoad.value = cpuLoad;

    if (this.globe) this.globe.update(t, dt, 0.8, camera);

    // Sync Moving DMA Bus Shuttle visual mesh with physics deck!
    if (this.dmaShuttleMesh && this.dmaShuttlePhys) {
      this.dmaShuttleMesh.position.set(this.dmaShuttlePhys.x, this.dmaShuttlePhys.y, this.dmaShuttlePhys.z);
    }

    // Spin Cooling Fan Updraft Blades & 25 MHz Quartz shockwave!
    if (this.updraftBlades) this.updraftBlades.rotation.y = t * 11.5;
    if (this.quartzWave) {
      const q = (t * 1.6) % 1;
      this.quartzWave.scale.setScalar(0.8 + q * 2.2);
      this.quartzWave.material.opacity = 1 - q;
    }

    // Animate Horizon CPU Core Skyscrapers & GPU Turbine!
    for (const ct of this.cpuTowers) {
      const hScale = 0.45 + 0.55 * (0.4 + cpuLoad * 0.6) * (0.65 + 0.35 * Math.sin(t * 2.6 + ct.phase));
      ct.mesh.scale.y = hScale;
      ct.mesh.position.y = 3.2 + 7 * hScale;
    }
    if (this.horizonGpuRing) this.horizonGpuRing.rotation.z = t * 3.5;

    // Sync Moving High-Voltage Surge Orbs
    for (const so of this.surgeOrbs) {
      if (!so.mesh.visible) continue;
      so.mesh.position.set(so.hz.x, so.hz.y, so.hz.z);
      so.mesh.rotation.y = t * 6.0;
      so.mesh.rotation.x = t * 4.0;
    }

    // Blink RJ-45 Amber Activity LED
    if (this.rjLedAct) this.rjLedAct.visible = Math.sin(t * 16) > -0.2;

    if (this.dnsMount && this.dnsAimPoint) this.dnsMount.lookAt(this.dnsAimPoint);

    for (const n of this.npcMeshes) {
      n.group.position.y = n.baseY + Math.sin(t * 2.3 + n.phase) * 0.14;
      n.halo.rotation.z = t * 1.4;
    }

    for (const [, o] of this.artifactMeshes) {
      if (!o.group.visible) continue;
      o.group.position.y = o.baseY + Math.sin(t * 2.6 + o.baseY) * 0.18;
      o.group.rotation.y = t * 1.5;
    }

    if (this.relayPodMeshes) {
      for (const [k, pod] of Object.entries(this.relayPodMeshes)) {
        pod.rotation.y = t * 0.8;
        pod.position.y = RELAY_PODS[k].y + Math.sin(t * 1.7 + RELAY_PODS[k].x) * 0.25;
      }
    }

    if (this.waypointCurrent) {
      this.waypointGroup.position.copy(this.waypointCurrent);
      this.waypointGroup.position.y += Math.sin(t * 3.4) * 0.24;
      this.waypointGroup.rotation.y = t * 2.2;
    }

    // Overhead 3D Packet Comets flying from PCIe -> U12 LAN Chip -> RJ-45 Port -> Cosmic Network Nodes!
    const hops = this.lastDiag?.hops ?? ['pcie', 'lan_chip'];
    const healthy = this.lastDiag?.routeOk;
    const connected = this.lastDiag?.connected;
    const segCount = Math.max(1, hops.length - 1);
    const speed = connected ? 0.42 : healthy ? 0.30 : 0.24;

    for (const pkt of this.packets) {
      pkt.progress = (pkt.progress + dt * speed) % 1;
      const f = pkt.progress * segCount;
      const idx = Math.min(segCount - 1, Math.floor(f));
      const localT = f - idx;
      const pA = this.nodeWorldPos(hops[idx]);
      const pB = this.nodeWorldPos(hops[idx + 1] ?? hops[idx]);
      pkt.mesh.position.lerpVectors(pA, pB, localT);
      pkt.mesh.position.y += Math.sin(localT * Math.PI) * 2.6;

      const atDeadEnd = !healthy && idx === segCount - 1 && localT > 0.78;
      const colHex = atDeadEnd ? 0xff4b5c : connected ? 0x58eec6 : healthy ? 0x4be8ff : 0xffb84d;
      pkt.mat.color.setHex(colHex);
      pkt.haloMat.color.setHex(colHex);
      pkt.mesh.scale.setScalar(atDeadEnd ? 1.45 : 1.0);
    }
  }
}
