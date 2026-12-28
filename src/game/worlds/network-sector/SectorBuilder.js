import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Globe } from '../../../renderer/scene/globe.js';
import { ARTIFACTS, NPCS } from './missions.js';

// Builds the entire 3D cosmic environment for World 1 MVP: Network Orbital Sector ("The Lost Packet"):
// - Deep FBM Space Nebula + 2,600 Starfield + distant Planet/Moon/Sun/Satellites (reusing PC Pulse's Globe!)
// - 6 Orbital Stations + 1 Hidden Lower Jetpack Vault
// - 5 Dynamic Hard-Light Data Bridges (custom hex-energy GLSL shader that solidifies when routes restore!)
// - 3 Animated Hovering Droid NPCs (ARIA-7, CAPT. HOP, ECHO), 5 Hologram Consoles, 6 Rotating Codex Crystals
// - Live 3D Simulated Packet Comets & TTL/Collision Spark Rings flying along actual NetworkSim hops!

const NOISE = /* glsl */`
float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
`;

export const STATIONS = {
  origin:  { id: 'origin',  pos: new THREE.Vector3(0, 0, 0),       r: 7.4, color: '#4be8ff', title: 'Origin Habitat (192.168.1.10)' },
  switch:  { id: 'switch',  pos: new THREE.Vector3(0, 0.4, -18.5), r: 7.8, color: '#58eec6', title: 'Switch Ring Plaza (L2 LAN)' },
  router:  { id: 'router',  pos: new THREE.Vector3(0, 1.5, -38.0), r: 8.6, color: '#ffb84d', title: 'Router Spire (192.168.1.1)' },
  dns:     { id: 'dns',     pos: new THREE.Vector3(-22, 2.7, -43), r: 7.4, color: '#70b5ff', title: 'DNS Stellar Observatory' },
  relay:   { id: 'relay',   pos: new THREE.Vector3(9.5, 2.9, -58), r: 8.6, color: '#ff8a5c', title: 'Transit Relay Belt (TTL)' },
  sanctum: { id: 'sanctum', pos: new THREE.Vector3(0, 4.6, -81.0), r: 9.2, color: '#c68bff', title: 'Server Sanctum (104.21.44.12)' },
};

const RELAY_PODS = {
  alpha: new THREE.Vector3(3.5, 5.4, -52.5),
  beta:  new THREE.Vector3(16.5, 5.8, -56.5),
  gamma: new THREE.Vector3(7.0, 6.2, -67.5),
};

export class SectorBuilder {
  constructor(scene, physics) {
    this.scene = scene;
    this.physics = physics;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.u = { uTime: { value: 0 }, uVictory: { value: 0 } };
    this.bridgeMeshes = new Map();
    this.npcMeshes = [];
    this.artifactMeshes = new Map();
    this.stationRings = [];
    this.packets = [];
    this.waypointPos = new Map();

    this.buildCosmicSky();
    this.buildPlanetBackdrop();
    this.buildStationsAndBridges();
    this.buildNpcsAndConsoles();
    this.buildArtifacts();
    this.buildPacketStreamPool();
    this.buildWaypointBeacon();
  }

  loadEarthTextures(earth, maxAniso = 8) {
    if (earth && this.globe) return this.globe.load(earth, maxAniso);
  }

  buildCosmicSky() {
    // Deep Space Nebula Dome
    const sky = new THREE.Mesh(new THREE.SphereGeometry(185, 36, 24), new THREE.ShaderMaterial({
      uniforms: this.u,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime, uVictory; varying vec3 vP; ${NOISE}
        void main(){
          vec3 p = normalize(vP);
          float n = fbm(p * 2.4 + vec3(uTime * .005, 0., uTime * .004));
          float m = fbm(p * 4.8 - n * 1.5 + uTime * .004);
          vec3 base = mix(vec3(.004, .009, .022), vec3(.010, .024, .050), smoothstep(-.6, .7, p.y));
          vec3 nebTeal = vec3(.02, .16, .24) * pow(max(0., n * m * 2.2), 2.1);
          vec3 nebViolet = vec3(.14, .04, .22) * pow(m, 2.8) * smoothstep(-.3, .65, p.y);
          vec3 nebGold = vec3(.18, .09, .03) * pow(n, 3.4) * (.35 + .65 * uVictory);
          gl_FragColor = vec4(base + nebTeal + nebViolet + nebGold, 1.);
        }`,
    }));
    sky.renderOrder = -20;
    this.group.add(sky);

    // 2,600 Multi-Color Cosmic Stars
    const count = 2600;
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(95 + Math.random() * 75);
      v.toArray(pos, i * 3);
      seed[i] = Math.random();
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const stars = new THREE.Points(sg, new THREE.ShaderMaterial({
      uniforms: this.u,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        attribute float seed; uniform float uTime; varying float vS;
        void main(){
          vS = seed;
          float tw = .65 + .35 * sin(uTime * (.8 + seed * 2.5) + seed * 50.);
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (1.2 + 2.8 * pow(seed, 3.)) * tw;
        }`,
      fragmentShader: /* glsl */`
        varying float vS;
        void main(){
          float d = length(gl_PointCoord - .5) * 2.;
          vec3 col = mix(vec3(.62, .84, 1.), vec3(1., .86, .66), fract(vS * 9.1));
          gl_FragColor = vec4(col * smoothstep(1., .1, d) * (.45 + .55 * vS), 1.);
        }`,
    }));
    this.group.add(stars);
  }

  buildPlanetBackdrop() {
    // Reuse PC Pulse's Earth + Moon + Sun + Orbiting Starlink/GPS Satellites as a grand planetary vista!
    this.globe = new Globe();
    this.globe.group.position.set(34, -12, -52);
    this.globe.group.scale.setScalar(2.6);
    this.globe.setSatelliteTraffic(true);
    this.group.add(this.globe.group);
  }

  // Helper to construct a futuristic orbital station platform + physics deck + glowing rim ring
  makeOrbitalPlatform({ id, pos, r, color, safe = true }) {
    const g = new THREE.Group();
    g.position.copy(pos);

    const col = new THREE.Color(color);
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x0b1726, roughness: 0.56, metalness: 0.48 });
    const underMat = new THREE.MeshStandardMaterial({ color: 0x07101a, roughness: 0.62, metalness: 0.65 });
    const rimMat = new THREE.MeshBasicMaterial({ color: col });

    const topDisc = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.94, 0.55, 36), deckMat);
    topDisc.position.y = -0.275;
    const underCone = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.22, 2.4, 24), underMat);
    underCone.position.y = -1.7;
    const thrusterCore = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.24, r * 0.14, 0.35, 18), rimMat);
    thrusterCore.position.y = -2.95;

    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(r - 0.12, 0.075, 10, 48).rotateX(Math.PI / 2), rimMat);
    rimRing.position.y = 0.02;

    // Sci-Fi Cybernetic Hex & Circuit Deck Shader Overlay (eliminates bare flat-floor look!)
    const floorOverlay = new THREE.Mesh(new THREE.CircleGeometry(r - 0.18, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { uTime: this.u.uTime, uColor: { value: col }, uRad: { value: r } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime, uRad; uniform vec3 uColor; varying vec2 vP;
        float hexDist(vec2 p){ p = abs(p); return max(dot(p, normalize(vec2(1., 1.732))), p.x); }
        void main(){
          float d = length(vP), a = atan(vP.y, vP.x);
          // Hexagonal tiling
          vec2 r = vec2(1., 1.732), h = r * .5, q = vP * 1.15;
          vec2 a1 = mod(q, r) - h, b1 = mod(q - h, r) - h;
          vec2 gv = dot(a1, a1) < dot(b1, b1) ? a1 : b1;
          float hexLine = smoothstep(.055, .01, abs(.5 - hexDist(gv)));
          // Concentric circuit rings & 8 radial bus traces
          float rings = smoothstep(.045, .0, abs(fract(d * .45) - .5) - .46);
          float spokes = smoothstep(.04, .0, abs(sin(a * 4.))) * step(1.6, d);
          float pulse = exp(-pow(d - mod(uTime * 3.2, uRad), 2.) * 1.8) * .35;
          float intensity = hexLine * .15 + rings * .24 + spokes * .14 + pulse * (hexLine + .25);
          gl_FragColor = vec4(uColor * intensity, clamp(intensity, 0., .75));
        }`,
    }));
    floorOverlay.position.y = 0.014;

    // Perimeter Sci-Fi Energy Bollards with glowing light strips
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const bx = Math.cos(ang) * (r - 0.55), bz = Math.sin(ang) * (r - 0.55);
      const post = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.65, 0.18, 2, 0.03), underMat);
      post.position.set(bx, 0.325, bz);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.21), rimMat);
      cap.position.set(bx, 0.36, bz);
      cap.lookAt(0, 0.36, 0);
      g.add(post, cap);
    }

    g.add(topDisc, underCone, thrusterCore, rimRing, floorOverlay);
    this.group.add(g);
    this.stationRings.push({ mesh: floorOverlay, baseColor: col.clone() });

    this.physics.addDiscDeck({ id: `deck_${id}`, x: pos.x, y: pos.y, z: pos.z, radius: r, safe });
    return g;
  }

  // Hard-Light Data Bridge between two stations (walks uphill/across space; solidifies when network layer unlocks!)
  makeHardLightBridge(id, stationA, stationB, colorHex, initiallyOn = false) {
    const dir = new THREE.Vector3().subVectors(stationB.pos, stationA.pos);
    const dirXZ = new THREE.Vector3(dir.x, 0, dir.z).normalize();
    const a = stationA.pos.clone().addScaledVector(dirXZ, stationA.r - 0.45);
    const b = stationB.pos.clone().addScaledVector(dirXZ, -(stationB.r - 0.45));

    const span = new THREE.Vector3().subVectors(b, a);
    const length = span.length();
    const width = 3.1;

    const bridgeU = {
      uTime: this.u.uTime,
      uActive: { value: initiallyOn ? 1 : 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uLen: { value: length },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: bridgeU,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime, uActive, uLen; uniform vec3 uColor; varying vec2 vUv;
        void main(){
          float edge = smoothstep(0., .12, min(vUv.x, 1. - vUv.x));
          float rail = smoothstep(.11, .0, min(vUv.x, 1. - vUv.x));
          float flow = fract(vUv.y * (uLen * .35) - uTime * 1.35);
          float chevron = smoothstep(.18, .0, abs(flow - .5) - abs(vUv.x - .5) * .35);
          float grid = step(.92, fract(vUv.y * uLen * .8)) + step(.90, fract(vUv.x * 6.));
          if (uActive > .5) {
            float alpha = (.22 + grid * .14 + chevron * .45 + rail * .75) * edge + rail * .55;
            gl_FragColor = vec4(uColor * alpha, clamp(alpha, 0., .95));
          } else {
            // Offline ghost projection: dashed warning outline so player knows a bridge belongs here
            float dash = step(.55, fract(vUv.y * uLen * .45 - uTime * .4));
            float ghost = rail * dash * .38;
            gl_FragColor = vec4(vec3(1., .28, .36) * ghost, ghost);
          }
        }`,
    });

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, length).rotateX(-Math.PI / 2), mat);
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    mesh.position.copy(mid);
    mesh.position.y += 0.025;
    mesh.lookAt(b.x, b.y + 0.025, b.z);
    this.group.add(mesh);

    // Futuristic Bridge Portal Archways at both ends of the Hard-Light Bridge!
    const archMat = new THREE.MeshStandardMaterial({ color: 0x13263a, roughness: 0.4, metalness: 0.7 });
    const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex) });
    for (const endPos of [a, b]) {
      const gate = new THREE.Group();
      gate.position.copy(endPos);
      gate.lookAt(b.x, endPos.y, b.z);
      for (const sx of [-1.7, 1.7]) {
        const pil = new THREE.Mesh(new RoundedBoxGeometry(0.26, 2.3, 0.26, 2, 0.04), archMat);
        pil.position.set(sx, 1.15, 0);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9, 0.30), glowMat);
        strip.position.set(sx, 1.15, 0);
        gate.add(pil, strip);
      }
      const crossBar = new THREE.Mesh(new RoundedBoxGeometry(3.7, 0.20, 0.24, 2, 0.04), archMat);
      crossBar.position.set(0, 2.32, 0);
      gate.add(crossBar);
      this.group.add(gate);
    }

    this.physics.addBridge({
      id: `bridge_${id}`,
      ax: a.x, ay: a.y, az: a.z,
      bx: b.x, by: b.y, bz: b.z,
      width,
      enabled: initiallyOn,
    });
    this.bridgeMeshes.set(id, { mesh, u: bridgeU, physId: `bridge_${id}`, a, b });
  }

  buildStationsAndBridges() {
    for (const st of Object.values(STATIONS)) {
      const g = this.makeOrbitalPlatform(st);
      this.decorateStation(st.id, g, st);
    }

    // Secret Lower Jetpack Asteroid Vault near Transit Relay Belt (safe: false + Golden Plasma Launch Jump-Pad back to Relay!)
    const secretPos = new THREE.Vector3(20.5, -1.6, -54.0);
    const sg = new THREE.Group();
    sg.position.copy(secretPos);
    const secretMat = new THREE.MeshStandardMaterial({ color: 0x1a1530, roughness: 0.4, metalness: 0.7 });
    const deck = new THREE.Mesh(new RoundedBoxGeometry(6.2, 0.6, 6.2, 3, 0.14), secretMat);
    deck.position.y = -0.3;
    const goldRim = new THREE.Mesh(new THREE.RingGeometry(2.5, 2.8, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide }));
    goldRim.position.y = 0.02;

    // Golden Plasma Jump-Pad on the western edge of Secret Vault -> launches astronaut directly back onto Transit Relay Belt!
    const padX = secretPos.x - 1.7, padZ = secretPos.z - 0.8;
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
    this.physics.addJumpPad({
      id: 'jp_secret_to_relay',
      x: padX, y: secretPos.y, z: padZ,
      radius: 1.35,
      vx: -7.6, vy: 16.4, vz: -2.3,
    });

    // Ambient Cosmic Asteroid Belt around the sector for spatial depth!
    this.asteroids = [];
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x1a2838, roughness: 0.78, metalness: 0.25 });
    const crystalMat = new THREE.MeshBasicMaterial({ color: 0x38bfe0 });
    for (let i = 0; i < 48; i++) {
      const ang = (i / 48) * Math.PI * 2 + (i % 5) * 0.2;
      const dist = 28 + (i * 17) % 44;
      const cz = -40 + Math.sin(ang) * dist;
      const cx = Math.cos(ang) * dist;
      const cy = -8 + ((i * 13) % 24);
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + (i % 4) * 0.45, 0), rockMat);
      rock.position.set(cx, cy, cz);
      rock.rotation.set(i * 0.7, i * 1.1, 0);
      if (i % 3 === 0) {
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), crystalMat);
        shard.position.set(0.45, 0.35, 0);
        rock.add(shard);
      }
      this.group.add(rock);
      this.asteroids.push(rock);
    }

    // 5 Hard-Light Bridges
    this.makeHardLightBridge('origin_switch', STATIONS.origin, STATIONS.switch, '#4be8ff', true);
    this.makeHardLightBridge('switch_router', STATIONS.switch, STATIONS.router, '#58eec6', false);
    this.makeHardLightBridge('router_dns', STATIONS.router, STATIONS.dns, '#70b5ff', false);
    this.makeHardLightBridge('router_relay', STATIONS.router, STATIONS.relay, '#ffb84d', false);
    this.makeHardLightBridge('relay_sanctum', STATIONS.relay, STATIONS.sanctum, '#c68bff', false);

    // Player spawn on Origin Habitat
    this.physics.setSpawn(0, 0.2, 3.8, Math.PI);
  }

  decorateStation(id, g, st) {
    const dark = new THREE.MeshStandardMaterial({ color: 0x16293d, roughness: 0.4, metalness: 0.68 });
    const cyan = new THREE.MeshBasicMaterial({ color: 0x4be8ff });
    const amber = new THREE.MeshBasicMaterial({ color: 0xffb84d });
    const mint = new THREE.MeshBasicMaterial({ color: 0x58eec6 });
    const violet = new THREE.MeshBasicMaterial({ color: 0xc68bff });

    if (id === 'origin') {
      // Motherboard Ark Telemetry Reactor Spire (pulses with Simulation / Live PC Pulse telemetry!)
      const ark = new THREE.Group();
      ark.position.set(-4.2, 0, 2.2);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.15, 1.2, 16), dark);
      base.position.y = 0.6;
      this.arkCoreMat = new THREE.MeshBasicMaterial({ color: 0x4be8ff });
      this.arkCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), this.arkCoreMat);
      this.arkCore.position.y = 2.15;
      this.arkRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 10, 32), cyan);
      this.arkRing.position.y = 2.15;
      ark.add(base, this.arkCore, this.arkRing);
      g.add(ark);
      this.physics.addCylinderObstacle({ id: 'obs_ark', x: st.pos.x - 4.2, y: st.pos.y, z: st.pos.z + 2.2, radius: 1.2, height: 3.5 });
    } else if (id === 'switch') {
      // Rotating L2 Switch Gyro-Rings + Two Aux Dock Terminals (Port 1 & Port 2)
      this.switchGyro = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.07, 10, 36), mint);
      this.switchGyro.position.set(0, 3.3, 0);
      g.add(this.switchGyro);

      for (const [sx, mat] of [[-3.4, cyan], [3.4, amber]]) {
        const pillar = new THREE.Mesh(new RoundedBoxGeometry(0.9, 1.9, 0.9, 3, 0.1), dark);
        pillar.position.set(sx, 0.95, 1.6);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), mat);
        cap.position.set(sx, 2.08, 1.6);
        g.add(pillar, cap);
        if (sx > 0) this.auxBeaconMat = cap.material.clone(), cap.material = this.auxBeaconMat;
        this.physics.addCylinderObstacle({ id: `obs_sw_${sx}`, x: st.pos.x + sx, y: st.pos.y, z: st.pos.z + 1.6, radius: 0.65, height: 2.3 });
      }
    } else if (id === 'router') {
      // Towering 4-Antenna Gateway Router Spire in center-back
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
        ant.rotation.z = -Math.cos(a) * 0.25;
        ant.rotation.x = Math.sin(a) * 0.25;
        spire.add(ant);
      }
      g.add(spire);
      this.physics.addCylinderObstacle({ id: 'obs_router_spire', x: st.pos.x, y: st.pos.y, z: st.pos.z - 1.8, radius: 1.5, height: 5.5 });
    } else if (id === 'dns') {
      // Giant Rotating Laser Telescope Dish + Stellar Laser Beam!
      this.dnsMount = new THREE.Group();
      this.dnsMount.position.set(-1.6, 1.4, -1.5);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.1, 1.5, 14), dark);
      ped.position.set(-1.6, 0.75, -1.5);
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 0.45, 0.85, 24, 1, true), new THREE.MeshStandardMaterial({
        color: 0x1c3a56, roughness: 0.3, metalness: 0.75, side: THREE.DoubleSide,
      }));
      dish.rotation.x = Math.PI / 2;
      const emitter = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), cyan);
      emitter.position.z = 0.65;
      const laserGeo = new THREE.CylinderGeometry(0.07, 0.14, 34, 10);
      laserGeo.translate(0, 17, 0);
      laserGeo.rotateX(Math.PI / 2);
      this.dnsLaser = new THREE.Mesh(laserGeo, new THREE.MeshBasicMaterial({
        color: 0x4be8ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      this.dnsMount.add(dish, emitter, this.dnsLaser);
      g.add(ped, this.dnsMount);
      this.physics.addCylinderObstacle({ id: 'obs_dns_ped', x: st.pos.x - 1.6, y: st.pos.y, z: st.pos.z - 1.5, radius: 1.25, height: 3.4 });
    } else if (id === 'relay') {
      // 3 Floating Sub-Satellite Relay Pods (Alpha, Beta, Gamma) orbiting around the Transit Belt!
      this.relayPodMeshes = {};
      for (const [rk, rpos] of Object.entries(RELAY_PODS)) {
        const pod = new THREE.Group();
        pod.position.copy(rpos);
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), dark);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.06, 8, 28), rk === 'gamma' ? mint : amber);
        pod.add(core, ring);
        this.group.add(pod);
        this.relayPodMeshes[rk] = pod;
      }
    } else if (id === 'sanctum') {
      // Server Sanctum Crystal Monoliths + World 2 Warp Gate Portal!
      for (const sx of [-4.2, 4.2]) {
        const mono = new THREE.Mesh(new RoundedBoxGeometry(1.1, 4.8, 1.1, 3, 0.12), dark);
        mono.position.set(sx, 2.4, -1.6);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.2, 1.16), violet);
        strip.position.set(sx, 2.4, -1.6);
        g.add(mono, strip);
        this.physics.addCylinderObstacle({ id: `obs_sanc_${sx}`, x: st.pos.x + sx, y: st.pos.y, z: st.pos.z - 1.6, radius: 0.85, height: 5.0 });
      }

      // Warp Gate Portal at the northern crest of Server Sanctum (leads to World 2: CPU Dyson Core)
      const gate = new THREE.Group();
      gate.position.set(0, 2.6, -6.2);
      const outerTorus = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.16, 12, 42), dark);
      const innerTorus = new THREE.Mesh(new THREE.TorusGeometry(2.08, 0.06, 10, 42), violet);
      this.portalDiscMat = new THREE.ShaderMaterial({
        uniforms: { uTime: this.u.uTime, uOn: this.u.uVictory },
        transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: /* glsl */`
          uniform float uTime, uOn; varying vec2 vUv;
          void main(){
            float r = length(vUv) * 2., a = atan(vUv.y, vUv.x);
            if (r > 1.) discard;
            float swirl = .5 + .5 * sin(a * 5. - r * 9. + uTime * 3.5);
            vec3 col = mix(vec3(.24, .12, .45), vec3(.35, .95, 1.), swirl);
            float alpha = (1. - r * .75) * (.18 + .65 * uOn) * (.55 + .45 * swirl);
            gl_FragColor = vec4(col * alpha, alpha);
          }`,
      });
      const portalDisc = new THREE.Mesh(new THREE.CircleGeometry(2.05, 36), this.portalDiscMat);
      gate.add(outerTorus, innerTorus, portalDisc);
      g.add(gate);

      this.physics.addInteractable({
        id: 'warp_portal_cpu',
        kind: 'portal',
        x: st.pos.x, y: st.pos.y + 1.2, z: st.pos.z - 5.4,
        radius: 3.1,
        label: { ka: 'ვარპ-კარიბჭე: CPU Dyson Core', en: 'Warp Gate: CPU Dyson Core' },
      });
    }
  }

  buildNpcsAndConsoles() {
    // Helper: Cute hovering Droid NPC
    const placeNpc = (npcId, station, offsetX, offsetZ) => {
      const def = NPCS[npcId];
      const pos = new THREE.Vector3(station.pos.x + offsetX, station.pos.y, station.pos.z + offsetZ);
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
        id: `npc_${npcId}`,
        kind: 'npc',
        data: npcId,
        x: pos.x, y: pos.y + 1.1, z: pos.z,
        radius: 2.9,
        label: def.name,
      });
      this.waypointPos.set(`npc_${npcId}`, pos.clone().add(new THREE.Vector3(0, 2.3, 0)));
    };

    placeNpc('aria', STATIONS.origin, 2.5, -1.6);
    placeNpc('hop', STATIONS.router, -2.9, 1.5);
    placeNpc('echo', STATIONS.sanctum, -2.6, 1.8);

    // Helper: Holographic Puzzle Terminal Pedestal
    const placeConsole = (id, puzzleKind, station, ox, oz, color, label) => {
      const pos = new THREE.Vector3(station.pos.x + ox, station.pos.y, station.pos.z + oz);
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
      this.physics.addInteractable({
        id,
        kind: 'console',
        data: puzzleKind,
        x: pos.x, y: pos.y + 1.0, z: pos.z,
        radius: 2.9,
        label,
      });
      this.waypointPos.set(id, pos.clone().add(new THREE.Vector3(0, 2.35, 0)));
    };

    placeConsole('console_switch', 'switch', STATIONS.switch, 0, -1.8, '#58eec6', {
      ka: 'Switch L2 ჰოლო-კონსოლი', en: 'Switch L2 Holo-Console',
    });
    placeConsole('console_router', 'router', STATIONS.router, 2.6, 1.5, '#ffb84d', {
      ka: 'Default Gateway კონსოლი', en: 'Default Gateway Console',
    });
    placeConsole('console_dns', 'dns', STATIONS.dns, 2.0, 1.2, '#70b5ff', {
      ka: 'DNS ტელესკოპის კონსოლი', en: 'DNS Telescope Console',
    });
    placeConsole('console_relay', 'relay', STATIONS.relay, 0, -1.5, '#ff8a5c', {
      ka: 'Transit Routing & TTL კონსოლი', en: 'Transit Routing & TTL Console',
    });
    placeConsole('console_sanctum', 'sanctum', STATIONS.sanctum, 0, 0.8, '#c68bff', {
      ka: 'Server Sanctum TCP ბირთვი', en: 'Server Sanctum TCP Core',
    });
  }

  buildArtifacts() {
    for (const art of ARTIFACTS) {
      const [x, y, z] = art.pos;
      const isSecret = art.id === 'art_secret_tcp';
      const col = new THREE.Color(isSecret ? '#ffd166' : '#58eec6');
      const g = new THREE.Group();
      g.position.set(x, y, z);

      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: col }));
      const wire = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), new THREE.MeshBasicMaterial({ color: col, wireframe: true, transparent: true, opacity: 0.5 }));
      g.add(crystal, wire);
      this.group.add(g);

      this.artifactMeshes.set(art.id, { group: g, baseY: y });
      this.physics.addCollectible({ id: art.id, x, y, z, radius: 1.35, data: art });
    }
  }

  buildPacketStreamPool() {
    // 14 Crisp Overhead 3D Data-Comet Packets soaring above bridges along live NetworkSim hops!
    const orbGeo = new THREE.SphereGeometry(0.14, 12, 10);
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x4be8ff });
      const mesh = new THREE.Mesh(orbGeo, mat);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), new THREE.MeshBasicMaterial({
        color: 0x4be8ff, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      mesh.add(halo);
      this.group.add(mesh);
      this.packets.push({ mesh, mat, haloMat: halo.material, progress: i / 14 });
    }
  }

  buildWaypointBeacon() {
    // Floating 3D holographic objective diamond above the current mission console!
    this.waypointGroup = new THREE.Group();
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.04, 8, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    this.waypointGroup.add(diamond, ring);
    this.scene.add(this.waypointGroup);
  }

  nodeWorldPos(hopId) {
    if (STATIONS[hopId]) return STATIONS[hopId].pos.clone().add(new THREE.Vector3(0, 2.85, 0));
    if (RELAY_PODS[hopId]) return RELAY_PODS[hopId].clone();
    if (hopId === 'broken_link') return new THREE.Vector3(11, 5.8, -71);
    return STATIONS.origin.pos.clone().add(new THREE.Vector3(0, 2.85, 0));
  }

  syncNetworkState(diag, dnsDishTarget, collectedSet, activeMission) {
    this.lastDiag = diag;
    this.u.uVictory.value = diag.connected ? 1 : 0;

    // Sync Hard-Light Bridges (both 3D shader & physical walkable collider!)
    for (const [id, on] of Object.entries(diag.bridges)) {
      const b = this.bridgeMeshes.get(id);
      if (!b) continue;
      b.u.uActive.value = on ? 1 : 0;
      this.physics.setSurfaceEnabled(b.physId, on);
    }

    // Visual station indicators
    if (this.auxBeaconMat) this.auxBeaconMat.color.setHex(diag.lanOk ? 0x58eec6 : 0xff4b5c);
    if (this.routerBeaconMat) this.routerBeaconMat.color.setHex(diag.gatewayOk ? 0x58eec6 : 0xff4b5c);

    // DNS Laser Dish aim target
    this.dnsAimPoint = dnsDishTarget === 'sanctum'
      ? STATIONS.sanctum.pos.clone().add(new THREE.Vector3(0, 3.2, 0))
      : dnsDishTarget === 'relay'
        ? RELAY_PODS.alpha.clone()
        : new THREE.Vector3(-48, 16, -68);

    // Sync collected artifacts visibility
    for (const [id, o] of this.artifactMeshes) {
      const got = collectedSet.has(id);
      o.group.visible = !got;
      const physCol = this.physics.collectibles.find(c => c.id === id);
      if (physCol) physCol.collected = got;
    }

    // Sync 3D Waypoint marker
    const wpId = activeMission && !diag.connected ? activeMission.waypoint : null;
    const wpPos = wpId && this.waypointPos.get(wpId);
    this.waypointCurrent = wpPos || null;
    this.waypointGroup.visible = !!this.waypointCurrent;
  }

  update(t, dt, camera, telemetry) {
    this.u.uTime.value = t;
    if (this.globe) this.globe.update(t, dt, 0.8, camera);
    if (this.switchGyro) {
      this.switchGyro.rotation.y = t * 0.9;
      this.switchGyro.rotation.x = Math.sin(t * 0.6) * 0.35;
    }

    // Motherboard Ark Reactor responds to Simulation or Live PC Pulse CPU load!
    if (this.arkCore) {
      const load = (telemetry?.cpu ?? 20) / 100;
      this.arkCore.rotation.y += dt * (1.2 + load * 4.5);
      this.arkRing.rotation.x = t * (0.9 + load * 2.0);
      this.arkRing.rotation.y = t * 0.7;
      this.arkCoreMat.color.setHex(telemetry?.source === 'live' ? 0x58eec6 : 0x4be8ff);
    }

    // Smoothly rotate DNS Observatory dish toward selected cosmic target
    if (this.dnsMount && this.dnsAimPoint) {
      this.dnsMount.lookAt(this.dnsAimPoint);
    }

    // Animate hovering NPC droids
    for (const n of this.npcMeshes) {
      n.group.position.y = n.baseY + Math.sin(t * 2.3 + n.phase) * 0.14;
      n.halo.rotation.z = t * 1.4;
    }

    // Animate floating Codex Artifacts
    for (const [, o] of this.artifactMeshes) {
      if (!o.group.visible) continue;
      o.group.position.y = o.baseY + Math.sin(t * 2.6 + o.baseY) * 0.18;
      o.group.rotation.y = t * 1.5;
    }

    // Animate Relay Pods & Ambient Asteroids
    if (this.relayPodMeshes) {
      for (const [k, pod] of Object.entries(this.relayPodMeshes)) {
        pod.rotation.y = t * 0.8;
        pod.position.y = RELAY_PODS[k].y + Math.sin(t * 1.7 + RELAY_PODS[k].x) * 0.25;
      }
    }
    if (this.asteroids) {
      for (let i = 0; i < this.asteroids.length; i++) {
        this.asteroids[i].rotation.y += dt * (0.12 + (i % 4) * 0.05);
        this.asteroids[i].rotation.x += dt * 0.06;
      }
    }

    // Animate 3D Waypoint marker
    if (this.waypointCurrent) {
      this.waypointGroup.position.copy(this.waypointCurrent);
      this.waypointGroup.position.y += Math.sin(t * 3.4) * 0.24;
      this.waypointGroup.rotation.y = t * 2.2;
    }

    // Animate 3D Packet Comets flying hop-by-hop along NetworkSim's live path!
    const hops = this.lastDiag?.hops ?? ['origin', 'switch'];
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

      // High overhead cosmic arc above bridges (never blocks player's 3rd-person camera!)
      pkt.mesh.position.lerpVectors(pA, pB, localT);
      pkt.mesh.position.y += Math.sin(localT * Math.PI) * 2.6;

      const atDeadEnd = !healthy && idx === segCount - 1 && localT > 0.78;
      const colHex = atDeadEnd ? 0xff4b5c : connected ? 0x58eec6 : healthy ? 0x4be8ff : 0xffb84d;
      pkt.mat.color.setHex(colHex);
      pkt.haloMat.color.setHex(colHex);
      const pulseScale = atDeadEnd ? 1.55 * (1 - (localT - 0.78) / 0.22 + 0.3) : 1.0;
      pkt.mesh.scale.setScalar(pulseScale);
    }
  }
}
