import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLOW, RGB } from '../palette.js';
import { cells, Kit, Print } from './parts.js';
import { D, Pcb, SCREWS, SPOTS, VRAM, W, Y } from './pcb.js';

const TOP = 0.34;

// Where each part sits on the board. Streams start and end here.
export const PARTS = {
  cpu: new THREE.Vector3(0, TOP, -0.62),
  ram: new THREE.Vector3(-2.08, TOP, -0.72),
  gpu: new THREE.Vector3(1.72, TOP, -0.66),
  disk: new THREE.Vector3(-1.72, TOP, 1.18),
  net: new THREE.Vector3(1.95, TOP, 1.28),
};
export const NIC = PARTS.net;
export const PORT = new THREE.Vector3(W / 2 + 0.15, 0.2, NIC.z);

// Small things that explain themselves when pointed at: height above the board, and the big part they belong to
export const BITS = { chipset: [0.12], coin: [0.14], audio: [0.1], bios: [0.1], vrm: [0.2, 'cpu'], battery: [0.1], pad: [0.06], fan: [0.14, 'gpu'], fins: [0.16, 'gpu'], lan: [0.1, 'net'], magnet: [0.16, 'net'] };
export const LINES = { ram: 'ram', pcie: 'gpu', vram: 'gpu', ssd: 'disk', wifi: 'net', lan: 'net', power: 'cpu' }; // the same for the copper lines
const lg = v => Math.min(1, Math.log10(1 + v / 1500) / 3.6), clamp = THREE.MathUtils.clamp;
const short = name => (name ?? '').replace(/\((R|TM|C)\)|\d+th Gen|CPU|@.*$|NVIDIA|GeForce|Laptop GPU|Processor|\d+-Core|with Radeon.*$/gi, ' ').replace(/\s+/g, ' ').trim();

export class Laptop {
  constructor(env) {
    this.group = new THREE.Group();
    this.u = { uTime: { value: 0 }, uLoad: { value: 0 }, uBeat: { value: 0 } };
    this.cores = [];
    this.v = { cpu: 0, ram: 0, gpu: 0, disk: 0, rx: 0, tx: 0, read: 0, write: 0, vram: 0, full: 0, heat: 0, input: 0, wrx: 0, wtx: 0, lrx: 0, ltx: 0, move: 0 };
    this.t = { ...this.v };
    const kit = this.kit = new Kit(env);
    this.pcb = new Pcb(env);
    this.group.add(this.pcb.group);

    this.buildBody(kit);
    this.buildCpu(kit);
    this.buildRam(kit);
    this.buildGpu(kit);
    this.buildDisk(kit);
    this.buildNet(kit);
    this.buildRest(kit);
    this.buildCells();
    this.buildCrumbs(kit);
    kit.melt(this.group);
    this.buildScreen(kit);
  }

  print(w, h, x, y, z, options) { const p = new Print(w, h, options).at(x, y, z); this.group.add(p.mesh); return p; }
  lamp(w, h, d, x, y, z) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * 0.3), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); this.group.add(m); return m.material.color; }

  // The metal tray with its ports.
  buildBody(k) {
    k.box('body', W + 0.3, 0.26, D + 0.3, 0, 0, 0, 0.12);
    for (const s of [-1, 1]) { k.box('dark', 0.05, 0.035, D + 0.1, s * (W / 2 + 0.035), Y - 0.012, 0, 0.012); k.box('dark', W + 0.1, 0.035, 0.05, 0, Y - 0.012, s * (D / 2 + 0.035), 0.012); }
    for (const [x, z] of SCREWS) k.screw(x, Y, z);
    const slot = (side, z, w, h, tongue) => { const x = side * (W / 2 + 0.146); k.box('steel', 0.02, h + 0.03, w + 0.03, x, 0.13 - (h + 0.03) / 2, z, 0.008); k.box('rubber', 0.02, h, w, x + side * 0.003, 0.13 - h / 2, z); k.box(tongue, 0.024, h * 0.26, w * 0.7, x + side * 0.003, 0.13 - h * 0.13, z); };
    slot(-1, -1.80, 0.12, 0.12, 'gold'); slot(-1, -0.2, 0.26, 0.09, 'white'); slot(-1, 0.3, 0.17, 0.055, 'steel'); slot(-1, 0.62, 0.17, 0.055, 'steel'); slot(1, 0.44, 0.26, 0.09, 'white'); slot(1, 0.02, 0.28, 0.08, 'steel');
    for (let i = 0; i < 26; i++) k.box('rubber', 0.05, 0.10, 0.02, 1.5 + i * 0.066, 0.08, -D / 2 - 0.145); // vents behind the fan
  }

  buildCpu(k) {
    const [x, z] = SPOTS.cpu;
    k.box('plastic', 1.78, 0.03, 1.78, x, Y, z, 0.01);                                   // socket
    k.box('substrate', 1.66, 0.045, 1.66, x, Y + 0.026, z, 0.012);                       // the green plate of the processor
    for (const s of [-1, 1]) { k.box('steel', 1.66, 0.035, 0.055, x, Y + 0.068, z + s * 0.80, 0.012); k.box('steel', 0.055, 0.035, 1.66, x + s * 0.80, Y + 0.068, z, 0.012); for (const q of [-1, 1]) k.screw(x + s * 0.80, Y + 0.095, z + q * 0.80, 0.036); }
    k.box('die', 1.30, 0.03, 1.30, x, Y + 0.068, z, 0.006);                              // the crystal itself
    k.add('gold', new THREE.CylinderGeometry(0.035, 0.035, 0.004, 3), x - 0.71, Y + 0.0735, z + 0.71, 0.5);
    this.cpuName = this.print(1.1, 0.075, x, Y + 0.0725, z + 0.712, { opacity: 0.8 });
    this.cpu = new THREE.Group();
    this.cpu.position.set(x, Y + 0.098, z);
    this.group.add(this.cpu);
    // a fine grid on the crystal between the columns
    this.dieU = { uTime: this.u.uTime, uLoad: this.u.uLoad };
    const grid = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 1.28).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: this.dieU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime, uLoad; varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){ vec2 q = vUv * 32., c = floor(q), f = abs(fract(q) - .5); float w = fwidth(q.x), wire = smoothstep(.40 - w, .5, max(f.x, f.y)) * (1. - smoothstep(.4, 1.2, w));
          float r = hash(c), t = fract(uTime * (.4 + uLoad * 2.) * (.5 + r) + r * 9.), on = step(1. - .10 - uLoad * .5, hash(c + floor(uTime * (.4 + uLoad * 2.) * (.5 + r) + r * 9.)));
          gl_FragColor = vec4(vec3(1., .62, .12) * (wire * .10 + on * (1. - t) * (1. - wire) * (.10 + uLoad * .5)), 1.); }`,
    }));
    grid.position.y = 0.003;
    this.cpu.add(grid);
  }

  // One column per processor thread: height and brightness are that thread's real load.
  setCoreCount(n) {
    if (this.coreMesh?.count === n) return;
    if (this.coreMesh) { this.cpu.remove(this.coreMesh); this.coreMesh.geometry.dispose(); }
    const cols = Math.ceil(Math.sqrt(n)), size = 1.2 / cols, g = new RoundedBoxGeometry(size * 0.7, 1, size * 0.7, 2, 0.022).translate(0, 0.5, 0);
    this.grid = { cols, rows: Math.ceil(n / cols), size };
    this.load = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    this.load.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aLoad', this.load);
    this.coreMesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      uniforms: { uTime: this.u.uTime, uC: { value: RGB.cpu } },
      vertexShader: /* glsl */`
        attribute float aLoad; varying vec3 vN, vV; varying vec2 vY; varying float vLoad;
        void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vY = vec2(position.y, position.y * instanceMatrix[1][1]); vLoad = aLoad; vN = normal; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`
        uniform float uTime; uniform vec3 uC; varying vec3 vN, vV; varying vec2 vY; varying float vLoad;
        void main(){ vec3 n = normalize(vN), v = normalize(vV); float f = pow(1. - max(0., dot(n, v)), 2.), up = smoothstep(.6, .95, n.y);
          float ring = smoothstep(.75, 1., sin(vY.y * 130. - uTime * (1. + vLoad * 9.)) * .5 + .5), l = .5 + .5 * dot(n, normalize(vec3(-.4, .7, .6)));
          vec3 deep = vec3(.16, .055, .008), c = mix(deep, uC, pow(vY.x, 1.6) * (.10 + vLoad * .90)) * (.55 + .6 * l);
          c += uC * (ring * (1. - up) * (.05 + vLoad * .5) + up * (.13 + vLoad * 1.4) + f * .16);
          c += vec3(1.) * pow(max(0., dot(n, normalize(v + normalize(vec3(-.4, .8, .45))))), 60.) * .35;
          gl_FragColor = vec4(c, 1.); }`,
    }), n);
    this.coreMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.coreMesh.frustumCulled = false;
    this.coreNow = new Float32Array(n);
    this.cpu.add(this.coreMesh);
  }

  // Two modules in their sockets. The cells of the chips light up as memory fills.
  buildRam(k) {
    this.chips = [];
    for (const [s, id] of ['ram1', 'ram2'].entries()) {
      const [x, z, w, d] = SPOTS[id], edge = s ? -1 : 1, y = Y + 0.05; // both modules turn their contacts to the corridor between them
      k.box('plastic', w + 0.06, 0.075, 0.075, x, Y, z + edge * (d / 2 - 0.02), 0.012);
      for (const q of [-1, 1]) { k.box('steel', 0.03, 0.085, d * 0.78, x + q * (w / 2 + 0.022), Y, z - edge * 0.05, 0.008); k.box('plastic', 0.07, 0.10, 0.08, x + q * (w / 2 + 0.012), Y, z - edge * d * 0.42, 0.014); }
      k.box('module', w, 0.028, d - 0.08, x, y, z - edge * 0.02, 0.006);
      for (let i = 0; i < 54; i++) if (i !== 21) k.box('gold', 0.018, 0.004, 0.055, x - w / 2 + 0.06 + i * 0.0328, y + 0.027, z + edge * (d / 2 - 0.095));
      for (let i = 0; i < 8; i++) {
        const cx = x - w / 2 + 0.135 + i * 0.205 + (i > 3 ? 0.155 : 0), cz = z - edge * 0.075;
        k.box('plastic', 0.176, 0.045, 0.32, cx, y + 0.027, cz, 0.008);
        this.chips.push({ x: cx, y: y + 0.0735, z: cz, w: 0.146, d: 0.285, set: 0, i: s * 8 + i, n: 16, cols: 6, rows: 12 });
      }
      k.chip(x, y + 0.02, z - edge * 0.07, 0.07, 0.10, 0.02); // the little chip that tells the size of the module
    }
    const [x, z] = SPOTS.ram2;
    this.ramName = this.print(0.7, 0.07, x, Y + 0.079, z + 0.268, { opacity: 0.85 });
  }

  buildGpu(k) {
    const [x, z] = SPOTS.gpu;
    k.box('plastic', 0.70, 0.022, 0.70, x, Y, z, 0.008);
    k.box('substrate', 0.64, 0.035, 0.64, x, Y + 0.02, z, 0.01);
    for (const s of [-1, 1]) { k.box('steel', 0.64, 0.016, 0.03, x, Y + 0.054, z + s * 0.305); k.box('steel', 0.03, 0.016, 0.64, x + s * 0.305, Y + 0.054, z); }
    k.box('die', 0.40, 0.03, 0.40, x, Y + 0.054, z, 0.005);
    VRAM.forEach(([vx, vz], i) => { k.box('plastic', 0.27, 0.042, 0.21, vx, Y + 0.006, vz, 0.01); this.chips.push({ x: vx, y: Y + 0.0495, z: vz, w: 0.232, d: 0.172, set: 1, i, n: 6, cols: 10, rows: 7 }); });
    this.gpuName = this.print(0.36, 0.13, x, Y + 0.0855, z + 0.11, { opacity: 0.85 });
    // little triangles drawn on the crystal: the painter at work
    this.dieGpu = { uTime: this.u.uTime, uLoad: { value: 0 }, uC: { value: RGB.gpu } };
    const art = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.38).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: this.dieGpu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime, uLoad; uniform vec3 uC; varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){ vec2 q = vUv * vec2(9., 9.); q.x += q.y * .5; vec2 c = floor(q), f = fract(q); float t = step(f.x, f.y), e = min(min(f.x, f.y), min(min(1. - f.x, 1. - f.y), abs(f.x - f.y) * .7)), w = fwidth(q.y);
          vec2 id = c + t * 31.; float r = hash(id), k = uTime * (.5 + uLoad * 3.) * (.5 + r) + r * 9., on = step(.88 - uLoad * .7, hash(id + floor(k))) * (1. - fract(k));
          float frame = smoothstep(.5, .46, abs(vUv.x - .5)) * smoothstep(.5, .46, abs(vUv.y - .5));
          gl_FragColor = vec4(uC * ((1. - smoothstep(.02, .06 + w, e)) * .30 + on * (.5 + uLoad * 1.6)) * frame, 1.); }`,
    }));
    art.position.set(x, Y + 0.0865, z);
    art.renderOrder = 3;
    this.group.add(art);

    // blower: a flat house with a round mouth, many thin blades and a ring of light
    const [fx, fz, fw] = SPOTS.fan, R = 0.41, plate = new THREE.Shape(), hole = new THREE.Path(), a = fw / 2 - 0.02, r = 0.12;
    plate.moveTo(-a + r, -a); plate.lineTo(a - r, -a); plate.quadraticCurveTo(a, -a, a, -a + r); plate.lineTo(a, a); plate.lineTo(-a, a); plate.lineTo(-a, -a + r); plate.quadraticCurveTo(-a, -a, -a + r, -a);
    hole.absarc(0, 0, R, 0, Math.PI * 2);
    plate.holes.push(hole);
    k.add('dark', new THREE.ExtrudeGeometry(plate, { depth: 0.085, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, curveSegments: 48 }).rotateX(-Math.PI / 2), fx, Y + 0.008, fz);
    k.can('rubber', R, 0.004, fx, Y + 0.002, fz, 48);
    for (const [sx, sz] of [[-1, 1], [1, 1]]) k.screw(fx + sx * (a - 0.06), Y + 0.096, fz + sz * (a - 0.06), 0.03);
    const blades = [], n = 33;
    for (let i = 0; i < n; i++) {
      const pts = [], t0 = i / n * Math.PI * 2;
      for (let j = 0; j <= 7; j++) { const e = j / 7, rr = 0.14 + e * 0.25, t = t0 + e * e * 0.55; pts.push([Math.cos(t) * rr, Math.sin(t) * rr]); }
      const pos = [], idx = [];
      pts.forEach(([px, pz], j) => { pos.push(px, 0, pz, px, 0.062 - j * 0.002, pz); if (j) idx.push(j * 2 - 2, j * 2 - 1, j * 2, j * 2 - 1, j * 2 + 1, j * 2); });
      const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.setIndex(idx); b.computeVertexNormals();
      blades.push(b.toNonIndexed());
    }
    const steel = this.kit.mat.steel.clone(); steel.side = THREE.DoubleSide; steel.color.set(0x7f8ea2);
    const hub = new THREE.CylinderGeometry(0.135, 0.15, 0.07, 32).translate(0, 0.036, 0).toNonIndexed(); hub.deleteAttribute('uv');
    this.fan = new THREE.Group();
    this.fan.add(new THREE.Mesh(mergeGeometries([...blades, hub]), steel));
    const cap = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.008, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    cap.position.y = 0.073;
    this.fanCap = cap.material.color;
    this.fan.add(cap);
    this.fan.position.set(fx, Y + 0.012, fz);
    this.gpuGlow = new THREE.Mesh(new THREE.TorusGeometry(R + 0.012, 0.010, 8, 80).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    this.gpuGlow.position.set(fx, Y + 0.100, fz);
    this.group.add(this.fan, this.gpuGlow);

    // copper pipes carry the heat of both chips to the fins, where the fan blows it out
    const y = Y + 0.05, pipes = new Kit(null), heat = this.kit.mat.copper.clone();
    pipes.tube('copper', [[-0.93, y, -1.30], [-0.93, y, -1.74], [-0.80, y, -1.94], [-0.4, y, -1.97], [1.0, y, -1.97], [2.2, y, -1.97], [3.06, y, -1.97]], 0.046, 0.62, 90);
    pipes.tube('copper', [[1.18, y, -1.12], [1.12, y, -1.50], [1.22, y, -1.72], [1.5, y, -1.77], [2.2, y, -1.77], [3.06, y, -1.77]], 0.046, 0.62, 70);
    this.heat = new THREE.Mesh(mergeGeometries(pipes.heap.copper), heat);
    this.group.add(this.heat);
    k.box('copper', 0.12, 0.022, 0.34, -0.93, Y + 0.012, -1.22, 0.006); k.box('copper', 0.13, 0.022, 0.26, 1.18, Y + 0.012, -1.05, 0.006);
    const [hx, hz, hw, hd] = SPOTS.fins;
    for (let i = 0; i < 34; i++) k.box('steel', 0.008, 0.115, hd, hx - hw / 2 + 0.015 + i * (hw - 0.03) / 33, Y + 0.004, hz);
    k.box('dark', hw, 0.01, 0.06, hx, Y + 0.119, hz + hd / 2 - 0.03); k.box('dark', hw, 0.01, 0.06, hx, Y + 0.119, hz - hd / 2 + 0.03);
  }

  buildDisk(k) {
    const [x, z, w, d] = SPOTS.ssd, y = Y + 0.05;
    k.box('plastic', 0.13, 0.095, d + 0.08, x + w / 2 + 0.01, Y, z, 0.014);                      // connector
    k.box('module', w - 0.08, 0.03, d, x - 0.02, y, z, 0.006);
    for (let i = 0; i < 20; i++) if (i !== 5) k.box('gold', 0.09, 0.004, 0.018, x + w / 2 - 0.10, y + 0.029, z - d / 2 + 0.07 + i * 0.0305);
    k.screw(x - w / 2 + 0.03, y + 0.026, z, 0.055); k.can('gold', 0.05, 0.05, x - w / 2 + 0.03, Y, z);
    for (const [i, cx] of [-0.72, -0.12].entries()) { k.box('plastic', 0.55, 0.055, 0.56, x + cx, y + 0.029, z, 0.01); this.chips.push({ x: x + cx, y: y + 0.0855, z, w: 0.49, d: 0.50, set: 2, i, n: 2, cols: 16, rows: 16 }); }
    k.box('plastic', 0.34, 0.05, 0.34, x + 0.42, y + 0.029, z - 0.13, 0.01); k.box('steel', 0.27, 0.006, 0.27, x + 0.42, y + 0.078, z - 0.13, 0.002);
    k.box('plastic', 0.28, 0.045, 0.19, x + 0.42, y + 0.029, z + 0.21, 0.008);
    k.chip(x + 0.76, y + 0.025, z + 0.22, 0.10, 0.10, 0.03, 4);
    this.diskName = this.print(0.24, 0.13, x + 0.42, y + 0.0855, z - 0.13, { color: '#0b1218', opacity: 0.9 });
    this.diskLeds = [this.lamp(0.05, 0.022, 0.03, x + 0.76, y + 0.04, z - 0.24), this.lamp(0.05, 0.022, 0.03, x + 0.76, y + 0.04, z - 0.14)];
  }

  // Network: a Wi-Fi card with its antenna cables, a chip and a socket for the cable, lights for both directions and rings of signal.
  buildNet(k) {
    const [x, z, w, d] = SPOTS.wifi, y = Y + 0.05;
    k.box('plastic', 0.09, 0.09, d * 0.9, x - w / 2 - 0.02, Y, z, 0.012);
    k.box('module', w, 0.028, d, x, y, z, 0.006);
    k.box('steel', 0.66, 0.075, 0.60, x + 0.03, y + 0.026, z + 0.10, 0.02);
    for (const s of [-1, 1]) { k.box('dark', 0.56, 0.002, 0.008, x + 0.03, y + 0.1005, z + 0.10 + s * 0.24); k.box('dark', 0.008, 0.002, 0.48, x + 0.03 + s * 0.28, y + 0.1005, z + 0.10); }
    for (let i = 0; i < 18; i++) if (i !== 4) k.box('gold', 0.07, 0.004, 0.02, x - w / 2 + 0.05, y + 0.027, z - d / 2 + 0.09 + i * 0.042);
    k.screw(x + w / 2 - 0.05, y + 0.026, z + 0.40, 0.045);
    this.wifiName = this.print(0.46, 0.17, x + 0.03, y + 0.1025, z + 0.12, { color: '#16202b', opacity: 0.85, weight: 600 }).set('Wi-Fi');
    for (const [i, cx] of [x + 0.16, x + 0.34].entries()) {
      k.can('gold', 0.036, 0.03, cx, y + 0.027, z - 0.35, 20); k.can('steel', 0.028, 0.02, cx, y + 0.055, z - 0.35, 20);
      k.tube(i ? 'white' : 'rubber', [[cx, y + 0.068, z - 0.35], [cx + 0.08, y + 0.075, z - 0.44], [cx + 0.26, y + 0.05, 0.71 + i * 0.03], [2.52, y + 0.03, 0.76 + i * 0.03], [2.62, y + 0.03, 0.62], [2.66, y + 0.03, 0.24 + i * 0.03], [2.9, y + 0.03, 0.02 + i * 0.03], [3.12 + i * 0.03, y + 0.03, -0.10], [3.145 + i * 0.022, y + 0.03, -0.5], [3.145 + i * 0.022, y + 0.03, -1.4], [3.13 + i * 0.022, y + 0.03, -2.0], [3.05 + i * 0.03, y + 0.06, -2.16]], 0.013, 1, 110);
    }
    // four glass rods show the strength of the signal
    this.bars = [];
    for (let i = 0; i < 4; i++) {
      const h = 0.13 + i * 0.12, bx = 2.26 + i * 0.145;
      k.can('dark', 0.055, 0.03, bx, Y, 1.30, 20); k.can('steel', 0.058, 0.008, bx, Y + 0.028, 1.30, 20);
      const u = { uC: { value: new THREE.Color() }, uTime: this.u.uTime, uFlow: { value: 0 }, uH: { value: h } };
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, h - 0.06, 6, 18).translate(0, h / 2, 0), new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: 'varying vec3 vN, vV; varying float vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vN = mat3(modelMatrix) * normal; vV = cameraPosition - w.xyz; vY = position.y; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: 'uniform vec3 uC; uniform float uTime, uFlow, uH; varying vec3 vN, vV; varying float vY; void main(){ vec3 n = normalize(vN), v = normalize(vV); float c = max(0., dot(n, v)), run = pow(.5 + .5 * sin(vY * 34. - uTime * (2. + uFlow * 14.)), 6.); gl_FragColor = vec4(uC * (.30 + .75 * c * c + run * (.25 + uFlow)) + vec3(.8, .95, 1.) * pow(max(0., dot(n, normalize(v + normalize(vec3(-.4, .8, .45))))), 50.) * .5, 1.); }',
      }));
      m.position.set(bx, Y + 0.03, 1.30);
      this.group.add(m);
      this.bars.push(u);
    }
    this.rxtx = [this.lamp(0.2, 0.035, 0.06, 2.36, Y + 0.025, 1.60), this.lamp(0.2, 0.035, 0.06, 2.62, Y + 0.025, 1.60)];
    for (const cx of [2.36, 2.62]) k.box('dark', 0.24, 0.02, 0.10, cx, Y, 1.60, 0.008);

    const [lx, lz, lw] = SPOTS.lan, [mx, mz, mw, md] = SPOTS.magnet;
    k.chip(lx, Y, lz, lw, lw, 0.05, 10); this.print(0.2, 0.07, lx, Y + 0.0595, lz + 0.03).set('LAN');
    k.box('plastic', mw, 0.13, md, mx, Y + 0.01, mz, 0.016); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) k.box('steel', 0.024, 0.016, 0.05, mx - mw / 2 + 0.05 + i * 0.034, Y, mz + s * (md / 2 + 0.015));
    this.print(0.26, 0.09, mx, Y + 0.1415, mz).set('1:1');

    this.nicU = { uTime: this.u.uTime, uDown: { value: 0 }, uUp: { value: 0 }, uCDown: { value: GLOW.down }, uCUp: { value: GLOW.up } };
    const rings = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: this.nicU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz / 1.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime, uDown, uUp; uniform vec3 uCDown, uCUp; varying vec2 vP;
        float ring(float x){ float f = fract(x) - .5; return exp(-f * f * 160.); }
        void main(){ float r = length(vP), fade = smoothstep(.14, .30, r) * (1. - smoothstep(.45, 1., r));
          gl_FragColor = vec4((uCDown * ring(r * 3.2 + uTime * (.5 + uDown)) * uDown + uCUp * ring(r * 3.2 - uTime * (.5 + uUp) + .5) * uUp) * fade * .34, 1.); }`,
    }));
    rings.position.set(NIC.x, 0.52, NIC.z);
    rings.renderOrder = 7;
    this.group.add(rings);

    // Ethernet socket on the right edge: metal shell, eight contacts, two lights
    const px = PORT.x - 0.17, py = PORT.y - 0.09;
    k.box('steel', 0.34, 0.03, 0.38, px, py + 0.19, PORT.z, 0.008); k.box('steel', 0.34, 0.22, 0.02, px, py, PORT.z - 0.18); k.box('steel', 0.34, 0.22, 0.02, px, py, PORT.z + 0.18); k.box('plastic', 0.30, 0.19, 0.34, px - 0.02, py, PORT.z);
    k.box('rubber', 0.02, 0.12, 0.24, PORT.x - 0.022, py + 0.03, PORT.z);
    for (let i = 0; i < 8; i++) k.box('gold', 0.03, 0.012, 0.012, PORT.x - 0.018, py + 0.125, PORT.z - 0.084 + i * 0.024);
    this.portLeds = [-0.13, 0.13].map(o => this.lamp(0.03, 0.035, 0.055, PORT.x - 0.01, py + 0.17, PORT.z + o));
  }

  // Everything that keeps the big parts running.
  buildRest(k) {
    { const [x, z, w] = SPOTS.chipset; k.box('substrate', w, 0.03, w, x, Y, z, 0.008); k.box('die', w * 0.56, 0.028, w * 0.50, x, Y + 0.028, z, 0.004); this.print(0.24, 0.09, x, Y + 0.0575, z).set('PCH'); }
    { const [x, z] = SPOTS.coin; k.can('plastic', 0.225, 0.04, x, Y, z, 40); k.can('steel', 0.19, 0.06, x, Y + 0.02, z, 48, 0.182); for (const s of [-1, 1]) k.box('gold', 0.05, 0.075, 0.10, x + s * 0.205, Y, z, 0.01); this.print(0.24, 0.15, x, Y + 0.0815, z, { color: '#27323d', opacity: 0.85 }).set('+', '3V'); }
    { const [x, z, w, d] = SPOTS.audio; k.chip(x, Y, z, w, d, 0.045, 9); this.print(0.2, 0.06, x, Y + 0.0545, z + 0.02).set('AUDIO'); }
    { const [x, z, w, d] = SPOTS.bios; k.chip(x, Y, z, w, d, 0.06, 4, false); this.print(0.19, 0.07, x, Y + 0.0695, z + 0.01).set('BIOS'); }
    // power for the processor: coils, switches and capacitors
    const [vx, vz] = SPOTS.vrm;
    for (let i = 0; i < 7; i++) {
      const x = vx + (i - 3) * 0.2;
      k.box('ferrite', 0.165, 0.10, 0.165, x, Y + 0.012, vz + 0.05, 0.02); k.box('copper', 0.09, 0.02, 0.20, x, Y, vz + 0.05); k.can('ferrite', 0.05, 0.006, x, Y + 0.111, vz + 0.05, 20);
      k.box('plastic', 0.11, 0.03, 0.09, x, Y + 0.004, vz - 0.12, 0.006); k.box('steel', 0.09, 0.006, 0.12, x, Y, vz - 0.12);
    }
    for (const [x, z] of [[-1.12, -1.92], [-1.27, -1.92], [-1.42, -1.92], [0.82, -1.62], [0.96, -1.62], [2.2, 0.02], [2.34, 0.02], [2.48, 0.02], [-0.72, 0.42]]) { k.can('steel', 0.056, 0.11, x, Y + 0.006, z, 28); k.can('plastic', 0.062, 0.016, x, Y, z, 28); k.add('dark', new THREE.CircleGeometry(0.054, 20, 0, Math.PI * 0.8).rotateX(-Math.PI / 2), x, Y + 0.1165, z); }
    k.box('steel', 0.12, 0.03, 0.06, -0.52, Y, 0.92, 0.012); k.box('steel', 0.12, 0.03, 0.06, 2.06, Y, 0.72, 0.012); // quartz crystals: they give the rhythm
    // where the charger comes in
    k.box('plastic', 0.2, 0.09, 0.2, -3.06, Y, -1.80, 0.02); k.box('gold', 0.04, 0.03, 0.14, -2.94, Y, -1.80);
    // ribbon to the screen
    k.box('plastic', 0.34, 0.04, 0.09, 0.62, Y, -2.03, 0.008); k.box('white', 0.30, 0.004, 0.02, 0.62, Y + 0.039, -2.0);
    { const g = new THREE.PlaneGeometry(0.28, 0.24, 1, 8).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const e = (0.12 - p.getZ(i)) / 0.24; p.setY(i, Math.sin(e * 1.6) * 0.07 + e * 0.06); } g.computeVertexNormals(); k.add('rubber', g, 0.62, Y + 0.035, -2.14); }

    // battery: real charge as a row of lights
    const [bx, bz, bw, bd] = SPOTS.battery;
    for (let i = 0; i < 3; i++) k.box('foil', bw / 3 - 0.03, 0.062, bd, bx + (i - 1) * bw / 3, Y, bz, 0.02);
    k.box('plastic', bw, 0.05, 0.05, bx, Y, bz - bd / 2 + 0.01, 0.01); k.box('white', 0.12, 0.03, 0.07, bx - bw / 2 + 0.02, Y + 0.05, bz - bd / 2 + 0.01, 0.006);
    this.cellsLit = Array.from({ length: 10 }, (_, i) => this.lamp(0.115, 0.012, 0.10, bx - 0.52 + i * 0.135 - 0.38, Y + 0.063, bz + 0.05));
    this.batName = this.print(0.42, 0.20, bx + 0.92, Y + 0.0645, bz + 0.05, { opacity: 0.9 });

    // touch pad: a sheet of glass that answers to the hand
    const [tx, tz, tw, td] = SPOTS.pad;
    k.box('plastic', 0.3, 0.02, 0.06, tx, Y, tz - td / 2 - 0.02, 0.004);
    k.box('dark', tw + 0.03, 0.018, td + 0.03, tx, Y, tz, 0.008);
    this.padU = { uTime: this.u.uTime, uOn: { value: 0 }, uC: { value: RGB.input } };
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(tw, td).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: this.padU,
      vertexShader: 'varying vec2 vUv; varying vec3 vV; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */`
        uniform float uTime, uOn; uniform vec3 uC; varying vec2 vUv; varying vec3 vV;
        void main(){ vec2 p = (vUv - .5) * vec2(${(tw / td).toFixed(3)}, 1.), e = min(vUv, 1. - vUv) * vec2(${(tw / td).toFixed(3)}, 1.); float rim = 1. - smoothstep(.008, .022, min(e.x, e.y));
          vec2 g = abs(fract(p * 14.) - .5); float dots = 1. - smoothstep(.05, .10, length(g - .5));
          vec2 at = vec2(sin(uTime * .9) * .42, cos(uTime * 1.3) * .24); float r = length(p - at), wave = exp(-pow((r - fract(uTime * .7) * .6) * 18., 2.)) * (1. - fract(uTime * .7)), tip = exp(-r * r * 160.);
          vec3 v = normalize(vV); float sheen = pow(max(0., dot(reflect(-v, vec3(0., 1., 0.)), normalize(vec3(-.3, .7, -.65)))), 14.);
          gl_FragColor = vec4(vec3(.010, .020, .030) + vec3(.05, .09, .12) * dots * .5 + vec3(.14, .30, .38) * rim + vec3(.10, .14, .18) * sheen + uC * (wave * .5 + tip * .8) * uOn, 1.); }`,
    }));
    pad.position.set(tx, Y + 0.0195, tz);
    this.group.add(pad);
  }

  buildCells() {
    const c = this.cells = cells(this.chips, { lit: [RGB.ram.clone().multiplyScalar(0.92), RGB.gpu.clone().multiplyScalar(1.5), new THREE.Color(0.10, 0.34, 0.30)], get: [new THREE.Color(0.5, 0.75, 1.0), GLOW.gpu, GLOW.read], put: [new THREE.Color(0.5, 0.75, 1.0), GLOW.gpu, GLOW.write] });
    this.group.add(c.mesh);
  }

  // small capacitors and resistors: in rows around the chips, where real boards have them, and in the free corners
  buildCrumbs(k) {
    const list = [], solid = [...Object.values(SPOTS), ...VRAM.map(([x, z]) => [x, z, 0.3, 0.24]), ...SCREWS.map(([x, z]) => [x, z, 0.16, 0.16])];
    let seed = 23;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, clear = (x, z, m = 0.04) => solid.every(([a, b, w, d]) => Math.abs(x - a) > w / 2 + m || Math.abs(z - b) > d / 2 + m);
    const row = (x, z, dx, dz, n, o) => { for (let i = 0; i < n; i++) { const p = { x: x + dx * (i - (n - 1) / 2), y: Y, z: z + dz * (i - (n - 1) / 2), ...o }; list.push(p); } };
    const [cx, cz] = SPOTS.cpu, cy = Y + 0.071; // on the processor, between frame and crystal
    for (const s of [-1, 1]) { row(cx + s * 0.712, cz, 0, 0.085, 13, { y: cy, w: 0.05, turn: false }); row(cx, cz - 0.712, 0.085, 0, 13, { y: cy, w: 0.05, turn: true }); }
    const [gx, gz] = SPOTS.gpu;
    for (const s of [-1, 1]) { row(gx + s * 0.25, gz, 0, 0.055, 8, { y: Y + 0.054, w: 0.034 }); row(gx, gz + s * 0.25, 0.055, 0, 7, { y: Y + 0.054, w: 0.034, turn: true }); row(gx + s * 0.44, gz, 0, 0.09, 7, { w: 0.06 }); }
    for (const [vx, vz] of VRAM) row(vx, vz + (vz < -0.6 ? -0.16 : 0.16), 0.07, 0, 4, { w: 0.045, turn: true });
    for (const id of ['chipset', 'lan', 'audio']) { const [x, z, w, d] = SPOTS[id]; for (const s of [-1, 1]) row(x + s * (w / 2 + 0.085), z, 0, 0.075, Math.round(d / 0.085), { w: 0.05, kind: s > 0 ? 'res' : 'cap' }); }
    for (const [id, s] of [['ram1', -1], ['ram2', 1]]) { const [x, z, , d] = SPOTS[id]; row(x, z + s * (d / 2 + 0.075), 0.115, 0, 15, { w: 0.055, turn: true }); }
    for (const id of ['ram1', 'ram2']) { const [x, z] = SPOTS[id], edge = id === 'ram1' ? -1 : 1; row(x, z + edge * 0.245, 0.205, 0, 8, { y: Y + 0.078, w: 0.034, kind: 'res' }); }
    { const [x, z] = SPOTS.ssd; row(x + 0.20, z, 0, 0.07, 8, { y: Y + 0.08, w: 0.034 }); row(x + 0.65, z, 0, 0.06, 5, { y: Y + 0.08, w: 0.03, kind: 'res' }); }
    { const [x, z] = SPOTS.wifi; row(x - 0.36, z + 0.12, 0, 0.055, 9, { y: Y + 0.077, w: 0.03 }); row(x - 0.08, z - 0.33, 0.05, 0, 5, { y: Y + 0.077, w: 0.03, kind: 'res', turn: true }); }
    for (let i = 0, made = 0; i < 4000 && made < 34; i++) { // loose groups on free ground
      const x = (rnd() - 0.5) * (W - 0.5), z = (rnd() - 0.5) * (D - 0.4), n = 2 + Math.floor(rnd() * 4), along = rnd() < 0.5, kind = ['cap', 'cap', 'res', 'res', 'coil', 'tan'][Math.floor(rnd() * 6)], w = kind === 'tan' || kind === 'coil' ? 0.10 : 0.05 + rnd() * 0.02, step = w * 0.52 + 0.028;
      const spots = Array.from({ length: n }, (_, j) => [x + (along ? 0 : (j - (n - 1) / 2) * step), z + (along ? (j - (n - 1) / 2) * step : 0)]);
      if (!spots.every(([a, b]) => clear(a, b, 0.09) && this.pcb.free(a, b) && list.every(p => Math.hypot(p.x - a, p.z - b) > 0.09))) continue;
      made++;
      for (const [a, b] of spots) list.push({ x: a, y: Y, z: b, w, kind, turn: !along });
    }
    this.group.add(k.crumbs(list));
  }

  buildScreen(k) {
    const lid = new THREE.Group(), { body: metal, dark } = k.mat;
    lid.position.set(0, 0.22, -D / 2 - 0.08);
    lid.rotation.x = -0.30;
    const H = 3.35;
    const shell = new THREE.Mesh(new RoundedBoxGeometry(W + 0.3, H, 0.12, 5, 0.06), metal);
    shell.position.set(0, H / 2, -0.03);
    const bezel = new THREE.Mesh(new RoundedBoxGeometry(W + 0.18, H - 0.12, 0.04, 3, 0.02), dark);
    bezel.position.set(0, H / 2, 0.035);
    // hinges, camera and its light, rubber feet of the frame
    k.add('dark', new THREE.CylinderGeometry(0.085, 0.085, 0.95, 28).rotateZ(Math.PI / 2), -2.25, 0.02, 0.02); k.add('dark', new THREE.CylinderGeometry(0.085, 0.085, 0.95, 28).rotateZ(Math.PI / 2), 2.25, 0.02, 0.02);
    for (const x of [-2.735, -1.765, 1.765, 2.735]) k.add('steel', new THREE.CylinderGeometry(0.088, 0.088, 0.02, 28).rotateZ(Math.PI / 2), x, 0.02, 0.02);
    k.add('rubber', new THREE.CylinderGeometry(0.04, 0.04, 0.012, 24).rotateX(Math.PI / 2), 0, H - 0.115, 0.058); k.add('die', new THREE.SphereGeometry(0.022, 16, 12).scale(1, 1, 0.4), 0, H - 0.115, 0.064);
    for (const x of [-2.6, 2.6]) k.box('rubber', 0.3, 0.03, 0.012, x, H - 0.105, 0.055, 0.005);
    k.melt(lid);
    this.text = document.createElement('canvas');
    this.text.width = 1280; this.text.height = 612;
    this.textTex = new THREE.CanvasTexture(this.text);
    this.textTex.anisotropy = 8;
    this.screenU = { ...this.u, uText: { value: this.textTex }, uPhase: { value: 0 } };
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.12, H - 0.36), new THREE.ShaderMaterial({
      uniforms: this.screenU,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform sampler2D uText; uniform float uPhase, uLoad, uTime; varying vec2 vUv;
        // a heartbeat, one per unit of x
        float ecg(float x){ x = fract(x);
          return .10 * exp(-pow((x - .22) * 26., 2.)) - .16 * exp(-pow((x - .355) * 62., 2.)) + 1. * exp(-pow((x - .39) * 58., 2.))
               - .30 * exp(-pow((x - .425) * 60., 2.)) + .20 * exp(-pow((x - .62) * 18., 2.)); }
        void main(){
          float amp = .10 + .26 * sqrt(uLoad);
          float x = vUv.x * 3.2, head = fract(uPhase / 3.2);
          float behind = fract(head - vUv.x);                       // 0 right behind the pen
          float y = .30 + amp * ecg(x);
          float w = fwidth(vUv.y) * 1.3, slope = abs(ecg(x + .004) - ecg(x)) * amp / .004 * .5;
          float d = abs(vUv.y - y) / sqrt(1. + slope * slope);
          float trail = pow(1. - behind, 1.7) * smoothstep(1., .96, behind);
          float line = smoothstep(w * 2.2, w * .4, d) * trail, glow = exp(-d * 34.) * trail * .22;
          vec2 g = abs(fract(vUv * vec2(24., 13.)) - .5); float grid = smoothstep(.47, .5, max(g.x, g.y));
          vec3 cold = vec3(.22, .86, .98), warm = vec3(1.15, .55, .16);
          vec3 c = vec3(.004, .016, .026) + vec3(.004, .020, .028) * vUv.y + vec3(.006, .026, .034) * grid;
          c += mix(cold, warm, smoothstep(.5, .95, uLoad)) * (line * 1.25 + glow);
          vec4 t = texture2D(uText, vUv);
          c = mix(c, t.rgb * .92, t.a);
          c *= .96 + .04 * sin(vUv.y * 720. * 3.14159);
          gl_FragColor = vec4(c, 1.);
        }`,
    }));
    panel.position.set(0, H / 2 + 0.02, 0.058);
    // the back of the lid, for those who walk around
    const back = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.95).rotateY(Math.PI), new THREE.ShaderMaterial({
      uniforms: this.screenU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uPhase, uLoad; varying vec2 vUv;
        float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, r = b - a; return length(q - r * clamp(dot(q, r) / dot(r, r), 0., 1.)); }
        void main(){ vec2 p = (vUv - .5) * vec2(2., 1.);
          float d = min(min(min(seg(p, vec2(-.8, 0.), vec2(-.32, 0.)), seg(p, vec2(-.32, 0.), vec2(-.16, .34))), min(seg(p, vec2(-.16, .34), vec2(.08, -.36)), seg(p, vec2(.08, -.36), vec2(.24, 0.)))), seg(p, vec2(.24, 0.), vec2(.8, 0.)));
          float beat = exp(-fract(uPhase) * 3.5);
          gl_FragColor = vec4(vec3(.30, .95, 1.1) * ((1. - smoothstep(.018, .034, d)) * (.35 + beat * .9) + exp(-d * 16.) * beat * .25), 1.); }`,
    }));
    back.position.set(0, H / 2, -0.1);
    lid.add(shell, bezel, panel, back);
    this.panel = panel;
    this.lid = lid;
    this.lidBox = new THREE.Box3(new THREE.Vector3(-(W + 0.3) / 2, 0, -0.1), new THREE.Vector3((W + 0.3) / 2, H, 0.07));
    this.group.add(lid);
  }

  drawScreen(load, [label, title]) {
    const c = this.text, x = c.getContext('2d');
    x.clearRect(0, 0, c.width, c.height);
    x.textBaseline = 'alphabetic';
    x.fillStyle = '#eaf4fb';
    x.font = '600 200px FiraGO';
    const n = String(Math.round(load));
    x.fillText(n, 70, 236);
    const w = x.measureText(n).width;
    x.fillStyle = '#8fb0c2';
    x.font = '500 84px FiraGO';
    x.fillText('%', 70 + w + 14, 236);
    x.font = '400 46px FiraGO';
    x.textAlign = 'right';
    x.fillText(label, c.width - 70, 116);
    x.fillStyle = '#cfe2ec';
    x.font = '500 46px FiraGO';
    x.fillText(title, c.width - 70, 186);
    x.textAlign = 'left';
    this.textTex.needsUpdate = true;
  }

  set(s) {
    this.setCoreCount(s.cpu.cores.length);
    this.cores = s.cpu.cores;
    const on = (kind, k) => s.net.cards.filter(c => c.on && (!kind || c.kind === kind)).reduce((v, c) => v + c[k], 0), t = this.t, much = v => clamp(Math.log10(1 + v / 60000) / 3.4, 0, 1), full = s.disk.drives.reduce((v, x) => v + x.total, 0);
    t.cpu = s.cpu.total / 100;
    t.ram = s.mem.used / s.mem.total;
    t.gpu = (s.gpu?.util ?? 0) / 100;
    t.vram = s.gpu?.total ? s.gpu.used / s.gpu.total : 0;
    t.disk = Math.min(1, s.disk.active / 100 * 0.8 + Math.log10(1 + (s.disk.read + s.disk.write) / 2e5) * 0.18);
    t.read = much(s.disk.read); t.write = much(s.disk.write);
    t.full = full ? 1 - s.disk.drives.reduce((v, x) => v + x.free, 0) / full : 0;
    t.rx = lg(on(null, 'down')); t.tx = lg(on(null, 'up'));
    t.wrx = lg(on('wifi', 'down')); t.wtx = lg(on('wifi', 'up')); t.lrx = lg(on('cable', 'down')); t.ltx = lg(on('cable', 'up'));
    t.heat = clamp(((s.gpu?.temp ?? 40 + s.cpu.total * 0.4) - 42) / 46, 0, 1);
    t.input = s.input ? 1 : 0;
    t.move = clamp(s.apps.reduce((v, a) => v + Math.abs(a.ramDelta), 0) / 4e7, 0, 1); // how fast memory is being taken and returned
    this.signal = s.net.cards.find(c => c.kind === 'wifi' && c.on)?.signal ?? 0;
    this.lan = s.net.cards.some(c => c.kind === 'cable' && c.on);
    this.bat = s.battery;
    this.cpuName.set(short(s.host?.cpu) || 'CPU');
    this.gpuName.set(short(s.gpu?.name) || 'GPU');
    this.ramName.set(`${Math.round(s.mem.total / 2 ** 30)} GB`);
    this.diskName.set('SSD', full ? `${full > 1e12 ? `${(full / 1e12).toFixed(1)} TB` : `${Math.round(full / 1e9)} GB`}` : '');
    this.batName.set(s.battery ? `${s.battery.pct}%` : '–');
  }

  update(t, dt, phase) {
    const v = this.v, k = Math.min(1, dt * 3.5);
    for (const n in v) v[n] += (this.t[n] - v[n]) * k;
    this.u.uTime.value = t;
    this.u.uLoad.value = v.cpu;
    this.screenU.uPhase.value = phase;

    if (this.coreMesh) {
      const { cols, rows, size } = this.grid, m = this.m4 ??= new THREE.Matrix4();
      for (let i = 0; i < this.coreMesh.count; i++) {
        this.coreNow[i] += ((this.cores[i] ?? 0) / 100 - this.coreNow[i]) * Math.min(1, dt * 5);
        const l = this.coreNow[i];
        m.makeScale(1, 0.05 + l * 0.75, 1).setPosition((i % cols - (cols - 1) / 2) * size, 0.004, (Math.floor(i / cols) - (rows - 1) / 2) * size);
        this.coreMesh.setMatrixAt(i, m);
        this.load.array[i] = l;
      }
      this.coreMesh.instanceMatrix.needsUpdate = this.load.needsUpdate = true;
    }

    // cells: how full, and how much of it is being read or written
    const u = this.cells.u, set = (name, i, x) => { u[name].value[i] = x; };
    u.uTime.value = t;
    set('uFill', 0, v.ram); set('uFill', 1, v.vram); set('uFill', 2, v.full);
    set('uGet', 0, 0.03 + v.cpu * 0.5); set('uPut', 0, v.move * 0.7); set('uGet', 1, v.gpu * 0.8); set('uGet', 2, v.read); set('uPut', 2, v.write);

    // light in the copper
    const p = this.pcb, mem = this.memTint ??= RGB.ram.clone().multiplyScalar(0.7), cool = this.coolTint ??= new THREE.Color(0.20, 0.62, 0.72), amber = RGB.cpu, green = this.greenTint ??= new THREE.Color(0.25, 0.95, 0.45), all = Math.min(1, v.cpu * 0.5 + 0.15 * (v.read + v.write + v.rx + v.tx));
    p.set('ram', 0.06 + v.cpu, 0.06 + v.cpu * 0.8, mem);
    p.set('pcie', 0.03 + v.gpu, 0.02 + v.gpu * 0.4, GLOW.gpu, RGB.gpu);
    p.set('vram', 0.03 + v.gpu, 0.03 + v.gpu, RGB.gpu);
    p.set('ssd', v.write, v.read, GLOW.write, GLOW.read);
    p.set('dmi', all, all, cool);
    p.set('wifi', v.wtx, v.wrx, GLOW.up, GLOW.down);
    p.set('lan', v.ltx, v.lrx, GLOW.up, GLOW.down);
    p.set('touch', v.input * 0.6, 0, RGB.input);
    p.set('bios', 0.02, 0.02, cool); p.set('sound', 0.02, 0, cool);
    p.set('power', 0.15 + v.cpu * 0.85, 0, amber);
    p.set('dc', !this.bat || this.bat.ac ? 0.2 + v.cpu * 0.5 : 0, 0, amber);
    p.set('charge', this.bat?.ac && this.bat.pct < 100 ? 0.5 : 0, 0, green);
    p.update(dt);

    this.dieGpu.uLoad.value = v.gpu;
    this.fan.rotation.y -= dt * (0.7 + v.gpu * 26);
    this.gpuGlow.material.color.copy(GLOW.gpu).multiplyScalar(0.12 + v.gpu * 0.9);
    this.fanCap.copy(GLOW.gpu).multiplyScalar(0.2 + v.gpu * 0.5);
    this.heat.material.emissive.setRGB(0.55, 0.10, 0.015).multiplyScalar(v.heat * (0.8 + 0.2 * Math.sin(t * 1.4)));
    const blink = (q, f, o) => (q < 0.02 ? 0.06 : 0.3 + 0.9 * Math.max(0, Math.sin(t * (5 + q * f) + o)));
    this.diskLeds[0].copy(GLOW.read).multiplyScalar(blink(v.read, 22, 0)); this.diskLeds[1].copy(GLOW.write).multiplyScalar(blink(v.write, 22, 2));
    this.bars.forEach((b, i) => { const on = this.signal > i * 25 + 5; b.uC.value.copy(RGB.down).multiplyScalar(on ? 1.1 : 0.10); b.uFlow.value = on ? Math.max(v.wrx, v.wtx) : 0; });
    this.rxtx[0].copy(GLOW.down).multiplyScalar(blink(v.rx, 26, 0));
    this.rxtx[1].copy(GLOW.up).multiplyScalar(blink(v.tx, 26, 2));
    this.nicU.uDown.value = v.wrx; // rings are radio waves: a cable makes none
    this.nicU.uUp.value = v.wtx;
    this.portLeds[0].setRGB(0.1, 0.95, 0.4).multiplyScalar(this.lan ? 1 : 0.05);
    this.portLeds[1].copy(RGB.cpu).multiplyScalar(this.lan ? blink(Math.max(v.lrx, v.ltx), 24, 1) : 0.05);
    this.padU.uOn.value = v.input;
    const pct = this.bat?.pct ?? 0, load = this.bat?.ac && pct < 100;
    this.cellsLit.forEach((l, i) => { const on = pct > i * 10 + (i ? 0 : -1); if (pct <= 20) l.setRGB(1.1, 0.35, 0.08); else l.copy(green); l.multiplyScalar(on ? (load ? 0.45 + 0.4 * Math.max(0, Math.sin(t * 3 - i * 0.7)) : 0.55) : 0.05); });
  }
}
