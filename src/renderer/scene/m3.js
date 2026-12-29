import * as THREE from 'three';
import { base, CASE, deck, FINISHES, LID, lid, mark, matt, plate, present, SCREEN } from './air.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLOW, RGB } from '../palette.js';
import { BITS, Laptop, LINES, NIC, PARTS, PORT, useParts } from './laptop.js';
import { CARD } from './lines.js';
import { bundle, D, mid, pairs, useBoard, W, Y } from './pcb.js';

// The inside of a MacBook Air with an M3: one chip in the middle of a narrow board, everything else is battery. There is no fan, no
// chipset, no BIOS chip and no memory of a graphics card, because the computer has none.
const C = -0.93, FRONT = 0.5, DIE = 0.082; // middle of the chip, where the board ends, height of the lines that run on the chip itself
export const SPOTS = {
  m3: [0, C, 3.9, 1.6], fast: [-1.36, -0.60, 0.76, 0.62], calm: [-0.69, -0.60, 0.46, 0.62], npu: [-1.10, -1.32, 1.28, 0.50], gpu: [0.15, C, 0.98, 1.28], ram: [1.50, C, 0.70, 1.36],
  ssd: [-2.55, C, 0.54, 1.36], wifi: [2.42, 0.04, 0.84, 0.80], pmic: [2.52, -1.30, 0.70, 0.60], magsafe: [-3.08, -1.86, 0.22, 0.34], usb1: [-3.08, -1.25, 0.22, 0.28], usb2: [-3.08, -0.80, 0.22, 0.28],
  pad: [0, 1.62, 2.30, 0.86], battery: [0, 1.30, 6.0, 1.50],
};
const SCREWS = [[3.05, -2.02], [-3.05, 0.34], [1.62, 0.34], [-1.62, 0.34], [0.5, 0.34], [-0.5, 0.34]];
const CELLS = [[-2.56, 1.30, 0.84, 1.42], [-1.68, 1.30, 0.84, 1.42], [1.68, 1.30, 0.84, 1.42], [2.56, 1.30, 0.84, 1.42], [-0.62, 0.84, 1.04, 0.50], [0.62, 0.84, 1.04, 0.50]]; // of the battery
const CHIPS = [-0.36, 0.36].map(z => C + z); // two chips of memory, two of storage: the same rows

// ------------------------------------------------------------------ lines
const BUSES = [];
const bus = (id, lines, dirs, w = 0.012, up = 0) => BUSES.push({ id, lines, dirs: lines.map((_, i) => dirs(i)), w, up });
const turn = i => (i >> 1) % 2 ? 1 : -1;
{
  // The one memory of the processor and the graphics: from each of the two there are lines to each of the memory chips.
  const end = SPOTS.ram[0] - 0.33;
  bus('mem-cpu', Array.from({ length: 6 }, (_, i) => {
    const z = -0.98 - mid(i, 6) * 0.024, to = [-0.69, -0.74, -0.79, -1.08, -1.13, -1.18][i];
    return [[-0.56 - i * 0.2, -0.905], [-0.56 - i * 0.2, z], [0.78, z], [0.78 + Math.abs(to - z), to], [end, to]];
  }), i => (i % 2 ? 1 : -1), 0.010, DIE);
  bus('mem-gpu', [-1.50, -1.44, -1.38, -0.50, -0.44, -0.38].map(z => [[0.66, z], [end, z]]), i => (i % 2 ? 1 : -1), 0.010, DIE);
  bus('ssd', bundle([[-2.28, C], [-1.95, C]], 16, 0, i => pairs(8)(i) * 1.5), turn);
  bus('wifi', bundle([[2.0, 0.10], [1.34, 0.10], [1.10, -0.08], [1.10, -0.13]], 8, 0, pairs(4)), turn);
  bus('touch', bundle([[0, 1.17], [0, -0.13]], 4, 0.03), () => 1, 0.009);
  bus('usb1', bundle([[-2.97, -1.20], [-2.90, -1.20], [-2.87, -1.17], [-2.87, -0.10], [-2.81, -0.04], [-1.36, -0.04], [-1.30, -0.10], [-1.30, -0.13]], 2, 0.022), i => (i ? 1 : -1), 0.010);
  bus('usb2', bundle([[-2.97, -0.76], [-2.93, -0.72], [-2.93, -0.06], [-2.85, 0.02], [-1.28, 0.02], [-1.22, -0.04], [-1.22, -0.13]], 2, 0.022), i => (i ? 1 : -1), 0.010);
  bus('dc', bundle([[-2.97, -1.86], [-2.90, -1.93], [2.42, -1.93], [2.52, -1.83], [2.52, -1.60]], 3, 0.05), () => 1, 0.030);
  bus('usbdc', bundle([[-2.97, -1.30], [-2.90, -1.37], [-2.90, -1.72], [-2.82, -1.80], [2.26, -1.80], [2.36, -1.70], [2.36, -1.60]], 2, 0.036), () => 1, 0.020);
  bus('power', bundle([[2.17, -1.30], [1.95, -1.30]], 5, 0.1), () => 1, 0.055);
  bus('charge', [-0.03, 0, 0.03].flatMap((o, k) => [0, 1].map(s => bundle([[2.87, -1.12], [2.92, -1.12], [2.99, -1.05], [2.99, 0.40], [2.87, 0.52], [2.87, 0.60]], 1, 0, () => o + (s - 0.5) * 0.014)[0])), i => (i % 2 ? 1 : -1), 0.012);
}

const LOOK = {
  lacquer: ['#17202a', '#111820', '#0b1016'], fibre: 'rgb(150 190 220 / .03)', line: '#4a7286', wide: '#6b5a3c', thin: ['#263f50', '#1f3341'], front: FRONT,
  pour: [[2.52, -1.30, 1.1, 1.0, '#1b2732'], [-2.55, C, 0.8, 1.6, '#18232d'], [2.42, 0.04, 1.1, 0.8, '#18232d'], [0, 0.2, 3.6, 0.44, '#151f28']],
  fan: ['m3', 'ssd', 'wifi', 'pmic'], contacts: [], corners: ['m3', 'ssd', 'wifi', 'pmic'], flat: ['fast', 'calm', 'npu', 'gpu', 'ram', 'pad', 'battery'],
  // in front of the board: the aluminium of the case, with a bed for every part of the battery
  finish({ a, r, b, X, Z, PX, CW, CH }) {
    const top = Z(FRONT);
    a.fillStyle = '#2b323b'; r.fillStyle = 'rgb(0 105 225)'; b.fillStyle = '#707070';
    for (const c of [a, r, b]) c.fillRect(0, top, CW, CH - top);
    for (const [x, z, w, d] of [...CELLS, SPOTS.pad]) { a.fillStyle = '#151a20'; b.fillStyle = '#404040'; for (const c of [a, b]) { c.beginPath(); c.roundRect(X(x - w / 2 - 0.03), Z(z - d / 2 - 0.03), (w + 0.06) * PX, (d + 0.06) * PX, 14); c.fill(); } }
    a.fillStyle = '#a9823c'; a.fillRect(0, top - 5, CW, 4);
    a.fillStyle = '#4a7286'; for (let i = 0; i < 4; i++) a.fillRect(X(mid(i, 4) * 0.03) - 1.5, top, 3, Z(1.17) - top); // the cable of the trackpad runs between the cells
  },
};
const LABELS = [['NAND', -2.78, -0.17], ['Wi-Fi', 2.0, -0.42], ['PMIC', 2.2, -0.86], ['MAGSAFE', -2.92, -2.03], ['USB-C', -2.92, 0.20], ['MACBOOK AIR  M3', -0.42, 0.20]];

const MAC_BITS = {
  m3: [0.07, 'cpu'], fast: [0.34, 'cpu'], calm: [0.34, 'cpu'], npu: [0.16, 'cpu'], pmic: [0.16, null], magsafe: [0.16, null], usb1: [0.16, null], usb2: [0.16, null], battery: [0.08, null], pad: [0.12, null],
};
const MAC_LINES = { 'mem-cpu': 'ram', 'mem-gpu': 'ram', ssd: 'disk', wifi: 'net', touch: null, usb1: null, usb2: null, dc: null, usbdc: null, power: 'cpu', charge: null };
// what can be pointed at besides the small things: place on the board and height
export const HITS = [['gpu', SPOTS.gpu, 0.4], ['ram', SPOTS.ram, 0.2], ['disk', SPOTS.ssd, 0.25], ['net', SPOTS.wifi, 0.7]];
export const NAMES = { cpu: [-0.06, 0.05, 0.66], ram: [1.08, 0.05, 0.80], gpu: [0.32, 0.05, 0.80], disk: [-0.1, 0.05, 0.86], net: [0.1, 0.05, 1.05] }; // where the name floats, from the middle of the part

// Puts the MacBook in the place of the Windows laptop. Everything that is built later takes its places from here.
export function useMacBook(pad) {
  useBoard({ SPOTS, SCREWS, VRAM: [], BUSES, LABELS, LOOK });
  useParts(MAC_BITS, MAC_LINES);
  const at = (p, [x, z]) => p.set(x, 0.36, z);
  at(PARTS.cpu, [-1.14, SPOTS.fast[1]]); at(PARTS.gpu, SPOTS.gpu); at(PARTS.ram, SPOTS.ram); at(PARTS.disk, SPOTS.ssd); at(NIC, SPOTS.wifi);
  PORT.set(-W / 2 - 0.15, 0.2, SPOTS.usb1[1]);
  CARD.at.set(NIC.x, 1.06, NIC.z);
  pad.set(SPOTS.pad[0], 0.34, SPOTS.pad[1]);
}

// watts as brightness 0..1: small powers are still seen, `most` is a full load
const glow = (w, most) => Math.sqrt(Math.min(1, Math.max(0, w ?? 0) / most));
// How busy the lines to the shared memory are. Measured are the watts of the memory and of its two users; the memory is divided between them in that proportion.
export function memoryShare(power, cpu, gpu) {
  if (typeof power?.dram !== 'number') return [cpu, gpu]; // without watts: how busy each of the two is
  const all = (power.cpu ?? 0) + (power.gpu ?? 0), m = glow(power.dram, 2.5);
  return all > 0 ? [m * Math.sqrt((power.cpu ?? 0) / all), m * Math.sqrt((power.gpu ?? 0) / all)] : [0, 0];
}
// macOS counts the efficiency cores first. Returns for every core its place inside its group.
export function cores(n, calm = 4) {
  const few = Math.min(n, calm);
  return Array.from({ length: n }, (_, i) => {
    const slow = i < few, k = slow ? i : i - few, of = slow ? few : n - few, cols = Math.ceil(Math.sqrt(of)), rows = Math.ceil(of / cols), [x, z, w, d] = slow ? SPOTS.calm : SPOTS.fast;
    return { fast: !slow, x: x + mid(k % cols, cols) * w / cols, z: z + mid(Math.floor(k / cols), rows) * d / rows, w: w / cols * 0.80, d: d / rows * 0.80 };
  });
}

export class MacBook extends Laptop {
  constructor(env) {
    super(env); // builds everything, and calls the methods below
    this.title = 'MACBOOK AIR · PULSE';
  }
  setFormFactor() {} // there is only one

  spots() { return { ...SPOTS, cpu: [-1.10, -0.60, 1.32, 0.66], disk: SPOTS.ssd, net: SPOTS.wifi }; }

  buildBody(k) {
    matt(k.mat.body).roughness = 0.50; k.mat.body.envMapIntensity = 0.60; // it lies under the lights
    this.cover = matt(k.mat.body.clone()); // the lid stands away from them
    this.cover.roughness = 0.38; this.cover.envMapIntensity = 1.25;
    this.setFinish('starlight');
    k.mat.foil.color.set(0x171b21); k.mat.foil.metalness = 0.25;
    k.add('body', base());
    const low = CASE.top - CASE.thick, side = CASE.w / 2, y = low + CASE.thick / 2;
    for (const x of [-1, 1]) for (const z of [-1, 1]) k.can('rubber', 0.15, low, x * 2.75, 0, z * 1.8, 28, 0.17); // the feet
    // sockets: MagSafe and two USB-C on the left, headphones on the right
    this.sockets = {};
    for (const [id, w, h] of [['magsafe', 0.30, 0.064], ['usb1', 0.176, 0.062], ['usb2', 0.176, 0.062]]) {
      const [x, z, sw, sd] = SPOTS[id], hole = (mat, a, b, by) => k.add(mat, plate(a, b, b / 2).rotateY(-Math.PI / 2), -side - by, y, z);
      hole('steel', w + 0.018, h + 0.018, 0.001); hole('rubber', w, h, 0.004);
      if (id === 'magsafe') for (let i = 0; i < 5; i++) k.box('gold', 0.006, 0.022, 0.022, -side - 0.005, y - 0.011, z + (i - 2) * 0.042); else k.box('steel', 0.006, 0.014, w * 0.62, -side - 0.005, y - 0.007, z);
      k.box('steel', sw, 0.10, sd, x, Y, z, 0.02); k.box('dark', sw * 0.5, 0.004, sd * 0.7, x, Y + 0.099, z);
      for (let i = 0; i < 6; i++) k.box('gold', 0.05, 0.012, 0.016, x + sw / 2 + 0.01, Y, z + mid(i, 6) * sd / 7);
      this.sockets[id] = this.lamp(0.04, 0.016, sd * 0.5, x + 0.04, Y + 0.102, z);
    }
    for (const [mat, r, by] of [['steel', 0.044, 0.001], ['rubber', 0.035, 0.004]]) k.add(mat, new THREE.CircleGeometry(r, 24).rotateY(Math.PI / 2), side + by, y, -1.7);
    for (const [x, z] of SCREWS) k.screw(x, Y, z, 0.05);
  }

  // One package: the chip and, on the same base, the memory.
  buildCpu(k) {
    const [x, z, w, d] = SPOTS.m3, dx = -0.54;
    k.box('substrate', w, 0.045, d, x, Y, z, 0.012);
    for (const s of [-1, 1]) { k.box('steel', w, 0.012, 0.018, x, Y + 0.045, z + s * (d / 2 - 0.012)); k.box('steel', 0.018, 0.012, d, x + s * (w / 2 - 0.012), Y + 0.045, z); }
    k.box('die', 2.56, 0.032, 1.40, dx, Y + 0.044, z, 0.006);
    for (const id of ['fast', 'calm', 'npu']) { const [a, b, u, v] = SPOTS[id]; k.box('dark', u + 0.03, 0.002, v + 0.03, a, Y + 0.0755, b); }
    this.cpuName = this.print(0.66, 0.085, SPOTS.ram[0], Y + 0.047, C - d / 2 + 0.062, { opacity: 0.9 });
    for (const [t, id, side] of [['4 FAST', 'fast', 1], ['4 EFFICIENT', 'calm', 1], ['10-CORE GPU', 'gpu', 1], ['NEURAL ENGINE', 'npu', -1]]) this.print(Math.min(0.8, SPOTS[id][2]), 0.07, SPOTS[id][0], Y + 0.047, C + side * (d / 2 - 0.062), { opacity: 0.8 }).set(t);
    this.cpu = new THREE.Group();
    this.group.add(this.cpu);

    // Neural Engine: 16 cores, dark until watts are measured there
    const [nx, nz, nw, nd] = SPOTS.npu;
    this.npuU = { uTime: this.u.uTime, uOn: { value: 0 }, uC: { value: new THREE.Color(1.15, 0.45, 0.82) } };
    const npu = new THREE.Mesh(new THREE.PlaneGeometry(nw, nd).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: this.npuU,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime, uOn; uniform vec3 uC; varying vec2 vUv;
        void main(){ vec2 q = vUv * vec2(8., 2.), c = floor(q), f = abs(fract(q) - .5); float w = fwidth(q.x), e = max(f.x, f.y), tile = 1. - smoothstep(.41 - w, .41 + w, e), rim = tile * smoothstep(.34 - w, .34 + w, e);
          vec2 m = (fract(q) - .5) * 5.; float dots = (1. - smoothstep(.12, .2, length(fract(m) - .5))) * tile;
          float run = .55 + .45 * sin(uTime * 7. - c.x * .9 - c.y * 1.7);
          gl_FragColor = vec4(vec3(.012, .015, .020) + vec3(.050, .060, .075) * rim + vec3(.028, .034, .042) * dots + uC * uOn * (tile * .25 + rim * .8 + dots * run), 1.); }`,
    }));
    npu.position.set(nx, Y + 0.079, nz);
    this.group.add(npu);
  }

  setCoreCount(n) {
    if (this.coreMesh?.count === n) return;
    if (this.coreMesh) { this.cpu.remove(this.coreMesh); this.coreMesh.geometry.dispose(); }
    this.places = cores(n, this.lastSnap?.host?.calm || 4);
    this.coreMesh = this.blocks(this.places.length, RGB.cpu);
    this.load = this.coreMesh.geometry.attributes.aLoad;
    this.coreNow = new Float32Array(n);
    this.cpu.add(this.coreMesh);
  }
  column(i, l, m) { const p = this.places[i]; m.makeScale(p.w, 0.035 + l * (p.fast ? 0.62 : 0.46), p.d).setPosition(p.x, Y + 0.078, p.z); }
  blocks(n, color, deep) {
    const g = new RoundedBoxGeometry(1, 1, 1, 2, 0.07).translate(0, 0.5, 0), a = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aLoad', a);
    const mesh = new THREE.InstancedMesh(g, this.columns(color, deep), n);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    return mesh;
  }

  buildRam(k) {
    this.chips = [];
    const [x] = SPOTS.ram;
    CHIPS.forEach((z, i) => {
      k.box('plastic', 0.66, 0.05, 0.62, x, Y + 0.044, z, 0.012);
      this.chips.push({ x, y: Y + 0.0955, z, w: 0.58, d: 0.54, set: 0, i, n: 2, cols: 16, rows: 15 });
    });
    this.ramName = this.print(0.66, 0.075, x, Y + 0.047, C + 0.738, { opacity: 0.9 });
  }

  // ten cores; macOS tells only how busy they are together
  buildGpu(k) {
    const [x, z, w, d] = SPOTS.gpu;
    k.box('dark', w + 0.03, 0.002, d + 0.03, x, Y + 0.0755, z);
    this.gpuMesh = this.blocks(10, RGB.gpu, new THREE.Vector3(0.035, 0.025, 0.12));
    this.gpuAt = Array.from({ length: 10 }, (_, i) => [x + mid(i % 5, 5) * w / 5, i < 5 ? -1.32 : -0.58, w / 5 * 0.80, i < 5 ? 0.48 : 0.54]);
    this.group.add(this.gpuMesh);
    this.gpuName = this.print(0.1, 0.1, x, -1, z); // the name is on the chip already
  }

  buildDisk(k) {
    const [x] = SPOTS.ssd;
    CHIPS.forEach((z, i) => {
      k.box('plastic', 0.50, 0.075, 0.62, x, Y + 0.004, z, 0.012);
      this.chips.push({ x, y: Y + 0.0805, z, w: 0.44, d: 0.50, set: 2, i, n: 2, cols: 14, rows: 16 });
    });
    this.diskName = this.print(0.46, 0.13, x, Y + 0.006, C + 0.86, { opacity: 0 });
    this.diskLeds = [this.lamp(0.05, 0.022, 0.03, x - 0.05, Y + 0.012, C), this.lamp(0.05, 0.022, 0.03, x + 0.05, Y + 0.012, C)];
  }

  buildNet(k) {
    const [x, z, w, d] = SPOTS.wifi;
    k.box('module', w, 0.028, d, x, Y, z, 0.006);
    k.box('steel', w - 0.10, 0.075, 0.40, x, Y + 0.026, z - 0.15, 0.02);
    this.wifiName = this.print(0.46, 0.17, x, Y + 0.1025, z - 0.14, { color: '#16202b', opacity: 0.85 }).set('Wi-Fi');
    this.signalBars(k, x - 0.22, z + 0.24);
    this.waves();
  }

  buildRest(k) {
    { // power: takes the current of the charger or of the battery and gives it to the chip
      const [x, z, w, d] = SPOTS.pmic;
      k.chip(x - 0.12, Y, z, 0.32, 0.36, 0.05, 8);
      this.print(0.28, 0.08, x - 0.12, Y + 0.0595, z).set('PMIC');
      this.coils = [];
      for (let i = 0; i < 4; i++) { const cz = z + mid(i, 4) * 0.145; k.box('ferrite', 0.13, 0.09, 0.12, x + 0.22, Y + 0.004, cz, 0.018); this.coils.push(this.lamp(0.05, 0.012, 0.05, x + 0.22, Y + 0.093, cz)); }
    }
    const [bx, bz] = SPOTS.battery;
    for (const [x, z, w, d] of CELLS) { k.box('foil', w, 0.055, d, x, Y - 0.004, z, 0.03); k.box('dark', w - 0.16, 0.002, d - 0.16, x, Y + 0.0505, z); }
    k.box('plastic', 0.34, 0.05, 0.10, 2.78, Y, 0.59, 0.012); k.box('white', 0.24, 0.006, 0.05, 2.78, Y + 0.05, 0.59);
    this.cellsLit = Array.from({ length: 10 }, (_, i) => this.lamp(0.11, 0.012, 0.16, bx + (i < 5 ? -2.12 : 2.12) + (i % 5 - 2) * 0.17, Y + 0.054, bz + 0.40));
    this.batName = this.print(0.62, 0.24, bx - 2.12, Y + 0.0535, bz, { opacity: 0.92 });
    this.print(0.9, 0.12, bx + 2.12, Y + 0.0535, bz, { opacity: 0.6 }).set('LITHIUM-ION');

    const [tx, tz, tw, td] = SPOTS.pad;
    k.box('dark', tw + 0.03, 0.05, td + 0.03, tx, Y, tz, 0.012);
    this.trackpad(tx, tz, tw, td, Y + 0.0515, this.group);
  }

  buildCrumbs(k) {
    const list = [], solid = [...Object.values(SPOTS), ...SCREWS.map(([x, z]) => [x, z, 0.16, 0.16]), [0, 0.12, 1.3, 0.24], [-2.7, 0.18, 0.7, 0.14]];
    const row = (x, z, dx, dz, n, o) => { for (let i = 0; i < n; i++) list.push({ x: x + dx * mid(i, n), y: Y, z: z + dz * mid(i, n), ...o }); };
    row(SPOTS.pmic[0] - 0.12, SPOTS.pmic[1] + 0.27, 0.075, 0, 5, { w: 0.05, turn: true });
    this.strew(list, solid, 60);
    this.group.add(k.crumbs(list));
  }
  buildDesktopKit() {}

  buildScreen(k) {
    super.buildScreen(k);
    const { lid: top, panel } = this, { dark, rubber, die } = k.mat, body = this.cover, z = CASE.thick / 2 + 0.006, mid = LID.h / 2 + SCREEN.up;
    for (const m of [...top.children]) if (m !== panel) { top.remove(m); m.geometry?.dispose(); }
    top.position.set(0, LID.y, LID.z);
    top.rotation.x = LID.tilt;
    const add = (geo, mat, x, y, at) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, at); top.add(m); return m; };
    add(lid(), body, 0, 0, 0);
    const black = new THREE.MeshBasicMaterial({ color: 0x020305 });
    add(plate(CASE.w - 0.07, LID.h - 0.07, CASE.r - 0.035), black, 0, LID.h / 2, z);
    panel.geometry.dispose();
    panel.geometry = plate(SCREEN.w, SCREEN.h, SCREEN.r, 0.04);
    panel.position.set(0, mid, z + 0.006);
    const high = mid + SCREEN.h / 2;
    add(plate(0.74, 0.18, 0.005, 0.06), black, 0, high - 0.085, z + 0.012); // the notch with the camera
    add(new THREE.CircleGeometry(0.026, 20), die, 0, high - 0.075, z + 0.017);
    this.polish = body.clone();
    this.polish.roughness = 0.14;
    add(mark(), this.polish, 0, LID.h / 2, -CASE.thick / 2 - 0.004);
    this.setFinish(this.finish);
    add(new THREE.CylinderGeometry(0.052, 0.052, 5.5, 20).rotateZ(Math.PI / 2), dark, 0, -0.012, -0.012); // one long hinge
    for (const x of [-1, 1]) add(new THREE.CylinderGeometry(0.054, 0.054, 0.03, 20).rotateZ(Math.PI / 2), rubber, x * 2.75, -0.012, -0.012);
    this.lidBox.set(new THREE.Vector3(-CASE.w / 2, 0, -CASE.thick / 2), new THREE.Vector3(CASE.w / 2, LID.h, CASE.thick / 2));
    this.text.height = Math.round(this.text.width * SCREEN.h / SCREEN.w);
    this.lift = 134;
    this.deck = deck();
    this.group.add(this.deck);
  }

  // the colour of the aluminium
  setFinish(id) {
    this.finish = id in FINISHES ? id : 'starlight';
    const c = this.kit.mat.body.color.set(FINISHES[this.finish][0]);
    this.cover.color.copy(c);
    this.polish?.color.copy(c).multiplyScalar(this.finish === 'midnight' ? 1.9 : 0.72);
  }

  // The keyboard makes room when the camera comes close.
  see(cam) {
    const on = present(cam);
    this.deck.visible = on > 0.01;
    for (const m of this.deck.children) m.material.opacity = on;
  }

  set(s) {
    this.lastSnap = s;
    super.set(s);
    const chip = s.temps?.chip, p = s.power ?? {}, ports = s.ports ?? {}, t = this.t;
    t.cpuHeat = t.heat = typeof chip === 'number' ? THREE.MathUtils.clamp((chip - 45) / 48, 0, 1) : 0; // only what the sensor says
    [t.memCpu, t.memGpu] = memoryShare(s.power, s.cpu.total / 100, (s.gpu?.util ?? 0) / 100);
    t.npu = glow(p.ane, 4);
    t.chip = glow((p.cpu ?? 0) + (p.gpu ?? 0) + (p.ane ?? 0) + (p.dram ?? 0), 25);
    t.drain = s.battery && !s.battery.ac ? Math.max(0.12, glow(p.system, 40)) : 0;
    for (const n of ['memCpu', 'memGpu', 'npu', 'chip', 'drain']) this.v[n] ??= 0;
    const usb = ports.usbc ?? [], ac = !!s.battery?.ac;
    this.plug = { magsafe: !!ports.magsafe, usb1: !!usb[0], usb2: !!usb[1] };
    this.feed = { dc: ac && (this.plug.magsafe || !usb.some(Boolean)), usbdc: ac && !this.plug.magsafe && usb.some(Boolean) };
    this.adapter = this.lan ? (this.plug.usb1 || !this.plug.usb2 ? 'usb1' : 'usb2') : null; // the network cable comes through a socket
    this.ramName.set(`UNIFIED ${Math.round(s.mem.total / 2 ** 30)} GB`);
  }

  live(t, dt) {
    const v = this.v, u = this.cells.u, set = (name, i, x) => { u[name].value[i] = x; }, amber = RGB.cpu, green = this.greenTint ??= new THREE.Color(0.25, 0.95, 0.45), off = 0.05;
    u.uTime.value = t;
    set('uFill', 0, v.ram); set('uFill', 2, v.full);
    set('uGet', 0, Math.min(1, (v.memCpu ?? 0) + (v.memGpu ?? 0)) * 0.6); set('uPut', 0, v.move * 0.7); set('uGet', 2, v.read); set('uPut', 2, v.write);

    const m = this.m4 ??= new THREE.Matrix4(), a = this.gpuMesh.geometry.attributes.aLoad;
    this.gpuAt.forEach(([x, z, w, d], i) => { m.makeScale(w, 0.035 + v.gpu * 0.34, d).setPosition(x, Y + 0.078, z); this.gpuMesh.setMatrixAt(i, m); a.array[i] = v.gpu; });
    this.gpuMesh.instanceMatrix.needsUpdate = a.needsUpdate = true;
    this.npuU.uOn.value = v.npu ?? 0;

    const p = this.pcb, feed = this.feed ?? {}, plug = this.plug ?? {};
    p.set('mem-cpu', v.memCpu ?? 0, v.memCpu ?? 0, GLOW.cpu);
    p.set('mem-gpu', v.memGpu ?? 0, v.memGpu ?? 0, GLOW.gpu);
    p.set('ssd', v.read, v.write, GLOW.read, GLOW.write);
    p.set('wifi', v.wrx, v.wtx, GLOW.down, GLOW.up);
    for (const id of ['usb1', 'usb2']) p.set(id, this.adapter === id ? v.lrx : 0, this.adapter === id ? v.ltx : 0, GLOW.down, GLOW.up);
    p.set('touch', v.input * 0.6, 0, RGB.input);
    p.set('power', v.chip ?? 0, 0, amber);
    p.set('dc', feed.dc ? 0.45 : 0, 0, green); p.set('usbdc', feed.usbdc ? 0.45 : 0, 0, green);
    p.set('charge', this.bat?.charging ? 0.55 : 0, v.drain ?? 0, green, amber);
    p.update(dt);

    for (const c of this.coils) c.copy(amber).multiplyScalar(off + (v.chip ?? 0) * 1.1);
    for (const [id, c] of Object.entries(this.sockets)) c.copy(green).multiplyScalar(plug[id] ? 0.9 : off);
    const blink = (q, f, o) => (q < 0.02 ? 0.06 : 0.3 + 0.9 * Math.max(0, Math.sin(t * (5 + q * f) + o)));
    this.diskLeds[0].copy(GLOW.read).multiplyScalar(blink(v.read, 22, 0)); this.diskLeds[1].copy(GLOW.write).multiplyScalar(blink(v.write, 22, 2));
    this.bars.forEach((b, i) => { const on = this.signal > i * 25 + 5; b.uC.value.copy(RGB.down).multiplyScalar(on ? 1.1 : 0.10); b.uFlow.value = on ? Math.max(v.wrx, v.wtx) : 0; });
    this.nicU.uDown.value = v.wrx; this.nicU.uUp.value = v.wtx;
    this.padU.uOn.value = v.input;

    const pct = this.bat?.pct ?? 0;
    this.cellsLit.forEach((l, i) => {
      if (pct <= 20) l.setRGB(1.15, 0.32, 0.08); else l.copy(green);
      l.multiplyScalar(pct > i * 10 + (i ? 0 : -1) ? (this.bat?.charging ? 0.42 + 0.48 * Math.max(0, Math.sin(t * 3.4 - i * 0.65)) : 0.55) : off);
    });
  }
}
