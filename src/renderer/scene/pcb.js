import * as THREE from 'three';

// The motherboard itself: where the parts sit, the copper lines that join them, and the light that runs along those lines.
export const W = 6.4, D = 4.3, Y = 0.265; // size of the board, height of its surface
export const mid = (i, n) => i - (n - 1) / 2;

// x, z, width, depth of everything that is soldered or plugged in
export let SPOTS = {
  cpu: [0, -0.62, 1.7, 1.7], gpu: [1.72, -0.66, 0.66, 0.66], ram1: [-2.16, -1.15, 1.86, 0.62], ram2: [-2.16, -0.29, 1.86, 0.62], ssd: [-1.72, 1.18, 2.3, 0.72],
  chipset: [0.12, 0.74, 0.5, 0.5], wifi: [1.63, 1.28, 0.94, 0.9], lan: [2.32, 0.46, 0.3, 0.3], magnet: [2.86, 0.72, 0.34, 0.42], port: [3.1, 1.28, 0.36, 0.42], fan: [2.66, -0.74, 0.98, 0.98],
  coin: [-2.72, 0.42, 0.46, 0.46], audio: [-2.06, 0.42, 0.26, 0.26], bios: [-1.42, 0.42, 0.24, 0.2], pad: [0.15, 1.62, 1.2, 0.7], battery: [-1.83, 1.88, 2.5, 0.42], vrm: [0, -1.68, 1.5, 0.34], fins: [2.62, -1.84, 1.0, 0.44],
};
export let SCREWS = [[-3.05, -2.0], [3.05, -2.0], [-3.05, 1.98], [3.05, 1.98], [0.98, 0.2], [-0.98, 0.2]];
export let VRAM = [-0.3, 0, 0.3].flatMap(dx => [[1.72 + dx, -1.3], [1.72 + dx, -0.02]]);

// Lines that run side by side and turn together at 45 degrees. off(i): the place of line i across the bundle.
export function bundle(path, n, pitch, off = i => mid(i, n) * pitch) {
  const side = path.map((p, i) => mitre(path, i));
  return Array.from({ length: n }, (_, i) => path.map((p, k) => [p[0] + side[k][0] * off(i), p[1] + side[k][1] * off(i)]));
}
function unit(a, b) { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d); return l < 1e-6 ? null : [d[0] / l, d[1] / l]; }
// sideways at point i of a line, longer in the bends, so that the edges stay parallel
function mitre(p, i) {
  const a = unit(p[Math.max(0, i - 1)], p[i]) ?? unit(p[i], p[i + 1]), b = unit(p[i], p[Math.min(p.length - 1, i + 1)]) ?? a, m = [a[1] + b[1], -a[0] - b[0]], k = 2 / (m[0] * m[0] + m[1] * m[1]);
  return [m[0] * k, m[1] * k];
}

// Every connection. dirs: which way the light runs on each line; w: width of the copper.
export const pairs = n => i => mid(i >> 1, n) * 0.058 + (i % 2 ? 0.010 : -0.010); // fast lines go in pairs
export let BUSES = [];
const bus = (id, lines, dirs, w = 0.012, down = '') => BUSES.push({ id, lines, dirs: lines.map((_, i) => dirs(i)), w, down }); // down: at which end it dives to another layer
{
  // memory: eight lines to each module, through the corridor between them, turning off one after another
  const ram = [];
  for (let i = 0; i < 16; i++) {
    const up = i < 8, k = up ? i : 15 - i, z = -0.72 + mid(i, 16) * 0.0145, x0 = -0.85, z0 = -0.72 + mid(i, 16) * 0.062, bend = Math.abs(z0 - z), x = -1.42 - k * 0.2;
    ram.push([[x0, z0], [x0 - 0.03, z0], [x0 - 0.03 - bend, z], [x, z], [x, up ? -0.86 : -0.58]]);
  }
  bus('ram', ram, i => (i % 2 ? 1 : -1));
  bus('pcie', bundle([[0.85, -0.46], [1.0, -0.46], [1.2, -0.66], [1.4, -0.66]], 16, 0, pairs(8)), i => (i >> 1) % 2 ? 1 : -1);
  bus('ssd', bundle([[-0.5, 0.23], [-0.5, 0.52], [-0.34, 0.68], [-0.34, 1.02], [-0.44, 1.12], [-0.6, 1.12]], 8, 0, pairs(4)), i => (i >> 1) % 2 ? 1 : -1);
  bus('dmi', bundle([[0.12, 0.23], [0.12, 0.5]], 8, 0, pairs(4)), i => (i >> 1) % 2 ? 1 : -1);
  bus('wifi', bundle([[0.37, 0.80], [0.66, 0.80], [0.98, 1.12], [1.17, 1.12]], 8, 0, pairs(4)), i => (i >> 1) % 2 ? 1 : -1);
  bus('lan', bundle([[0.37, 0.60], [1.02, 0.60], [1.16, 0.46], [2.18, 0.46]], 6, 0, pairs(3)), i => (i >> 1) % 2 ? 1 : -1);
  bus('lan', bundle([[2.47, 0.46], [2.72, 0.46], [2.86, 0.52]], 4, 0, pairs(2)), i => (i >> 1) % 2 ? 1 : -1);
  bus('lan', bundle([[2.86, 0.92], [2.86, 1.0], [2.98, 1.12]], 4, 0, pairs(2)), i => (i >> 1) % 2 ? 1 : -1);
  bus('touch', bundle([[0.15, 1.28], [0.15, 0.98]], 6, 0.03), () => 1, 0.009);
  bus('bios', bundle([[-1.30, 0.42], [-0.66, 0.42]], 4, 0.034), i => (i % 2 ? 1 : -1), 0.009, 'end'); // these two pass under the lines of the disk
  bus('bios', bundle([[-0.19, 0.70], [-0.13, 0.70]], 4, 0.034), i => (i % 2 ? 1 : -1), 0.009, 'start');
  bus('sound', bundle([[-0.13, 0.86], [-0.19, 0.86]], 3, 0.034), () => 1, 0.008, 'end');
  bus('sound', bundle([[-0.56, 0.74], [-0.66, 0.74], [-0.76, 0.64], [-1.86, 0.64], [-1.95, 0.55]], 3, 0.034), () => 1, 0.008, 'start');
  bus('power', bundle([[0, -1.56], [0, -1.46]], 7, 0.2), () => 1, 0.09);
  bus('dc', bundle([[-3.16, -1.80], [-2.6, -1.80], [-2.52, -1.72], [-0.8, -1.72]], 3, 0.06), () => 1, 0.036);
  bus('charge', bundle([[-3.13, -1.62], [-3.13, 1.60], [-3.05, 1.68]], 2, 0.034), () => 1, 0.018);
  for (const [x, z] of VRAM) { const up = z < -0.6; bus('vram', Array.from({ length: 6 }, (_, i) => { const a = 1.72 + (x - 1.72) * 0.66 + mid(i, 6) * 0.026, b = x + mid(i, 6) * 0.034, z0 = up ? -0.98 : -0.34, z1 = up ? -1.18 : -0.14, m = up ? -1.05 : -0.27; return [[a, z0], [a, m], [b, m + (up ? -1 : 1) * Math.abs(b - a)], [b, z1]]; }), i => (i % 2 ? 1 : -1), 0.010); }
}

// ------------------------------------------------------------------ the picture printed on the board
const PX = 330, CW = Math.round(W * PX), CH = Math.round(D * PX);
let LABELS = [['CPU', 0.42, 0.33], ['MEM A', -3.02, -1.61], ['MEM B', -2.42, 0.235], ['PCIe', 0.93, -0.28], ['SSD', -0.86, 1.61], ['M.2 WLAN', 1.17, 1.83], ['PCH', 0.27, 1.12], ['RTC', -3.02, 0.72], ['LAN', 2.2, 0.27], ['GPU', 1.4, 0.24], ['FAN', 2.2, -0.17], ['DC IN', -2.9, -1.98], ['PC PULSE  REV 3.2', 1.3, 2.06]];
// What else differs from board to board: colours, areas of copper, which parts have small lines, contacts and printed corners.
const CHIPS = ['cpu', 'gpu', 'chipset', 'lan', 'audio', 'bios', 'wifi', 'ssd', 'ram1', 'ram2'];
let LOOK = {
  lacquer: ['#0d3338', '#0a272d', '#071c22'], fibre: 'rgb(120 220 220 / .035)', line: '#2f9a94', wide: '#2b7a72', thin: ['#1f6d6c', '#1a5f60'], front: D / 2,
  pour: [[0, -1.64, 1.9, 0.62, '#12444a'], [2.62, -0.9, 1.1, 2.2, '#0e3b42'], [-1.8, 1.86, 2.6, 0.46, '#0e3b42'], [-2.2, 0.42, 1.9, 0.56, '#0d363d'], [1.72, -0.66, 1.24, 1.66, '#0f3f46'], [1.95, 0.46, 2.3, 0.46, '#0d383f']],
  fan: [...CHIPS, 'magnet', 'fan', 'coin'], contacts: [['chipset', 14], ['lan', 9], ['audio', 8], ['gpu', 18]], corners: [...CHIPS, 'coin', 'magnet'], flat: ['pad'],
};
// Another computer has another board (scene/m3.js). To be called before anything is built.
export function useBoard(b) { SPOTS = b.SPOTS; SCREWS = b.SCREWS; VRAM = b.VRAM; BUSES = b.BUSES; LABELS = b.LABELS; LOOK = b.LOOK; }

function paint() {
  const make = () => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; };
  const [color, a] = make(), [rough, r] = make(), [bump, b] = make(); // rough: green = roughness, blue = metal
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, X = x => (x / W + 0.5) * CW, Z = z => (z / D + 0.5) * CH;
  const g = a.createRadialGradient(CW / 2, CH * 0.38, 0, CW / 2, CH * 0.38, CW * 0.62);
  LOOK.lacquer.forEach((c, i) => g.addColorStop(i / 2, c));
  a.fillStyle = g; a.fillRect(0, 0, CW, CH);
  r.fillStyle = 'rgb(0 118 40)'; r.fillRect(0, 0, CW, CH);
  b.fillStyle = '#606060'; b.fillRect(0, 0, CW, CH);
  for (const [c, s] of [[a, LOOK.fibre], [b, 'rgb(255 255 255 / .05)']]) { c.fillStyle = s; for (let i = 0; i < 9000; i++) c.fillRect(rnd() * CW, rnd() * CH, 1.5, 1.5); } // the weave of the glass fibre

  // solid copper under the green lacquer
  const pour = (x, z, w, d, tone) => { a.fillStyle = tone; b.fillStyle = 'rgb(255 255 255 / .10)'; for (const c of [a, b]) { c.beginPath(); c.roundRect(X(x - w / 2), Z(z - d / 2), w * PX, d * PX, 14); c.fill(); } };
  for (const p of LOOK.pour) pour(...p);

  // an occupancy grid keeps the small lines apart from the big ones and from each other
  const S = 0.028, GW = Math.ceil(W / S), GH = Math.ceil(D / S), busy = new Uint8Array(GW * GH), at = (x, z) => Math.floor((x + W / 2) / S) + Math.floor((z + D / 2) / S) * GW;
  const inside = (x, z) => Math.abs(x) < W / 2 - 0.09 && z > 0.09 - D / 2 && z < LOOK.front - 0.09;
  const mark = (x, z, v) => { for (const [i, j] of [[0, 0], [S * 0.6, 0], [0, S * 0.6]]) if (inside(x + i, z + j)) busy[at(x + i, z + j)] = v; };
  const line = (p, w, tone, high) => {
    for (const [c, s, k] of [[b, high, 1.5], [a, tone, 1]]) { c.strokeStyle = s; c.lineWidth = Math.max(1.6, w * PX * k); c.lineJoin = c.lineCap = 'round'; c.beginPath(); p.forEach(([x, z], i) => (i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z)))); c.stroke(); }
  };
  const gold = (x, z, rr, hole) => { // a pad, or the end of a line that goes down to another layer
    a.fillStyle = '#d2a24a'; r.fillStyle = 'rgb(0 70 255)'; b.fillStyle = '#b8b8b8';
    for (const c of [a, r, b]) { c.beginPath(); c.arc(X(x), Z(z), rr * PX, 0, 7); c.fill(); }
    if (hole) for (const [c, s] of [[a, '#030a0c'], [b, '#101010']]) { c.fillStyle = s; c.beginPath(); c.arc(X(x), Z(z), rr * PX * 0.5, 0, 7); c.fill(); }
  };
  const bar = (x, z, w, d) => { a.fillStyle = '#d2a24a'; r.fillStyle = 'rgb(0 75 255)'; b.fillStyle = '#b0b0b0'; for (const c of [a, r, b]) c.fillRect(X(x - w / 2), Z(z - d / 2), w * PX, d * PX); };

  for (const { lines, w, up } of BUSES) for (const p of up ? [] : lines) {
    line(p, w, w > 0.03 ? LOOK.wide : LOOK.line, '#9a9a9a');
    for (let i = 1; i < p.length; i++) { const n = Math.ceil(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / (S * 0.6)); for (let k = 0; k <= n; k++) { const x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k / n, z = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k / n; for (const o of [-S, 0, S]) { mark(x + o, z, 1); mark(x, z + o, 1); } } }
  }
  for (const { lines, down } of BUSES) if (down) for (const p of lines) gold(...(down === 'end' ? p.at(-1) : p[0]), 0.013, true);
  const TYPE = 20;
  a.font = `600 ${TYPE}px FiraGO`;
  for (const [t, x, z] of LABELS) for (let i = -0.03, n = a.measureText(t).width / PX + 0.03; i < n; i += S * 0.5) for (let j = -0.075; j < 0.03; j += S * 0.5) mark(x + i, z + j, 1); // nothing runs through the words
  const DIR = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  // small lines: they leave a chip together, turn together, and end in holes to the layers below
  const fan = (x, z, d, n, steps, tone) => {
    const [dx, dz] = DIR[d], l = Math.hypot(dx, dz);
    for (let i = 0; i < n; i++) {
      let dir = d, px = x - dz / l * mid(i, n) * S * 2, pz = z + dx / l * mid(i, n) * S * 2, turn = 0;
      const p = [[px, pz]], cells = [];
      for (let k = 0; k < steps; k++) {
        const nx = px + DIR[dir][0] * S, nz = pz + DIR[dir][1] * S;
        if (!inside(nx, nz) || busy[at(nx, nz)]) break;
        cells.push([nx, nz]); px = nx; pz = nz;
        if (k > 4 && turn === 0 && k > steps * 0.3 + i) { p.push([px, pz]); dir = (dir + (steps % 2 ? 1 : 7)) % 8; turn = k; }
        else if (turn && turn > 0 && k > turn + steps * 0.28) { p.push([px, pz]); dir = (dir + (steps % 2 ? 7 : 1)) % 8; turn = -1; }
      }
      if (cells.length < 5) continue;
      p.push([px, pz]);
      for (const [cx, cz] of cells) mark(cx, cz, 1);
      line(p, 0.008, tone, '#7c7c7c');
      gold(px, pz, 0.014, true);
    }
  };
  for (const id of LOOK.fan) {
    const [x, z, w, d] = SPOTS[id];
    for (let e = 0; e < 4; e++) for (let k = 0, n = Math.max(1, Math.round((e % 2 ? d : w) / 0.42)); k < n; k++) {
      const o = mid(k, n) * 0.42 + (rnd() - 0.5) * 0.08, s = e < 2 ? 1 : -1, long = Math.round(9 + rnd() * 30);
      if (e % 2) fan(x + s * (w / 2 + 0.01), z + o, s > 0 ? 0 : 4, 3 + Math.floor(rnd() * 5), long, LOOK.thin[0]); else fan(x + o, z + s * (d / 2 + 0.01), s > 0 ? 2 : 6, 3 + Math.floor(rnd() * 5), long, LOOK.thin[0]);
    }
  }
  for (let i = 0; i < 260; i++) fan((rnd() - 0.5) * W, (rnd() - 0.5) * D, Math.floor(rnd() * 8), 2 + Math.floor(rnd() * 5), Math.round(8 + rnd() * 34), LOOK.thin[1]);
  for (let i = 0; i < 420; i++) { const x = (rnd() - 0.5) * (W - 0.3), z = (rnd() - 0.5) * (D - 0.3); if (!busy[at(x, z)]) gold(x, z, 0.007 + rnd() * 0.006, true); }

  // contacts under the parts, holes for the screws, the golden rim
  for (const [id, n] of LOOK.contacts) { const [x, z, w, d] = SPOTS[id]; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { bar(x + s * (w / 2 + 0.018), z + mid(i, n) * d / n * 0.96, 0.05, d / n * 0.5); bar(x + mid(i, n) * w / n * 0.96, z + s * (d / 2 + 0.018), w / n * 0.5, 0.05); } }
  for (const [x, z] of SCREWS) gold(x, z, 0.075, true);
  a.strokeStyle = '#a9823c'; r.strokeStyle = 'rgb(0 90 255)';
  for (const c of [a, r]) { c.lineWidth = 7; c.strokeRect(3, 3, CW - 6, CH - 6); }

  // white print
  a.fillStyle = a.strokeStyle = 'rgb(200 222 228 / .60)';
  a.textBaseline = 'alphabetic';
  for (const [t, x, z] of LABELS) a.fillText(t, X(x), Z(z));
  a.lineWidth = 1.8;
  for (const id of LOOK.corners) {
    const [x, z, w, d] = SPOTS[id], e = 0.05, l = Math.min(w, d) * 0.22;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const cx = X(x + sx * (w / 2 + e)), cz = Z(z + sz * (d / 2 + e)); a.beginPath(); a.moveTo(cx - sx * l * PX, cz); a.lineTo(cx, cz); a.lineTo(cx, cz - sz * l * PX); a.stroke(); }
  }
  // soft shadows where the parts stand
  for (const [id, [x, z, w, d]] of Object.entries(SPOTS)) { if (LOOK.flat.includes(id)) continue; a.save(); a.shadowColor = 'rgb(0 0 0 / .9)'; a.shadowBlur = 0.09 * PX; a.fillStyle = 'rgb(0 6 8 / .85)'; a.beginPath(); a.roundRect(X(x - w / 2 + 0.02), Z(z - d / 2 + 0.02), (w - 0.04) * PX, (d - 0.04) * PX, 6); a.fill(); a.restore(); }
  for (const [x, z] of VRAM) { a.save(); a.shadowColor = '#000'; a.shadowBlur = 0.05 * PX; a.fillStyle = 'rgb(0 6 8 / .8)'; a.fillRect(X(x - 0.12), Z(z - 0.09), 0.24 * PX, 0.18 * PX); a.restore(); }

  LOOK.finish?.({ a, r, b, X, Z, PX, CW, CH });

  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const t = { map: tex(color, true), rough: tex(rough), bump: tex(bump) };
  return { ...t, free: (x, z) => inside(x, z) && !busy[at(x, z)] };
}

export class Pcb {
  constructor(env) {
    this.group = new THREE.Group();
    const t = paint();
    this.free = t.free;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t.map, roughnessMap: t.rough, metalnessMap: t.rough, roughness: 1, metalness: 1, bumpMap: t.bump, bumpScale: 1.6, envMap: env, envMapIntensity: 0.55 }));
    top.position.y = Y;
    this.group.add(top, this.light());
  }

  // Light on the copper: one strip per line. Packets run along it, more of them when there is more to carry.
  light() {
    const ids = this.ids = [...new Set(BUSES.map(b => b.id))], n = ids.length;
    this.power = Object.fromEntries(ids.map(id => [id, { to: 0, back: 0, now: [0, 0], clock: [Math.random() * 9, Math.random() * 9], color: [new THREE.Color(), new THREE.Color()] }]));
    this.u = { uPow: { value: new Float32Array(n * 2) }, uClock: { value: new Float32Array(n * 2) }, uColor: { value: Array.from({ length: n * 2 }, () => new THREE.Color()) } };
    const pos = [], lane = [], info = [], idx = [];
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const { id, lines, dirs, w, up = 0 } of BUSES) lines.forEach((line, k) => {
      const back = dirs[k] < 0 ? 1 : 0, p = back ? line.concat().reverse() : line, wide = Math.max(0.022, w * 1.5 + 0.012), phase = rnd() * 7, slot = ids.indexOf(id) * 2 + back;
      let len = 0;
      const total = p.reduce((v, q, i) => v + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
      p.forEach((q, i) => {
        const prev = p[Math.max(0, i - 1)], m = mitre(p, i);
        if (i) len += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
        const at = pos.length / 3;
        for (const side of [-1, 1]) { pos.push(q[0] + m[0] * wide * side, Y + 0.004 + up, q[1] + m[1] * wide * side); lane.push(len, side, total); info.push(slot, phase, w / wide); }
        if (i) idx.push(at - 2, at, at - 1, at - 1, at, at + 1);
      });
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aLane', new THREE.Float32BufferAttribute(lane, 3));
    g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: /* glsl */`
        attribute vec3 aLane, aInfo; uniform float uPow[${n * 2}], uClock[${n * 2}]; uniform vec3 uColor[${n * 2}]; varying vec3 vLane, vColor; varying vec4 vInfo;
        void main(){ int k = int(aInfo.x + .5); vLane = aLane; vColor = uColor[k]; vInfo = vec4(uPow[k], uClock[k], aInfo.y, aInfo.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: /* glsl */`
        varying vec3 vLane, vColor; varying vec4 vInfo;
        float hash(float x){ return fract(sin(x * 78.233 + 3.1) * 43758.5453); }
        void main(){ float a = abs(vLane.y), core = 1. - smoothstep(vInfo.w * .7, vInfo.w * 1.15, a), halo = exp(-a * a * 5.) * .35, power = vInfo.x;
          float x = vLane.x * 2.6 - vInfo.y + vInfo.z, id = floor(x), f = fract(x), on = step(hash(id + floor(vInfo.z * 97.)), .10 + power * .85);
          float run = on * pow(f, 5.) * smoothstep(1., .93, f);                                 // a short train with a bright head
          float ends = smoothstep(0., .03, vLane.x) * smoothstep(0., .03, vLane.z - vLane.x);
          gl_FragColor = vec4(vColor * ends * (core * (.05 + power * .16) + (core + halo) * run * (.35 + power * 1.5)), 1.); }`,
    }));
    m.renderOrder = 4;
    return m;
  }

  // which connection lies under a point of the board
  static near(x, z, reach = 0.035, raised = false) {
    let best = null;
    for (const { id, lines, w, up } of BUSES) if (!up === !raised) for (const p of lines) for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1], dx = p[i][0] - ax, dz = p[i][1] - az, k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - dx * k, z - az - dz * k) - w / 2;
      if (d < reach) { reach = d; best = id; }
    }
    return best;
  }

  // how much runs from the first to the second end of a connection, and back: 0..1
  set(id, to, back, color, color2 = color) { const p = this.power[id]; p.to = to; p.back = back; p.color[0].copy(color); p.color[1].copy(color2); }
  update(dt) {
    this.ids.forEach((id, i) => {
      const p = this.power[id];
      for (const k of [0, 1]) {
        p.now[k] += ((k ? p.back : p.to) - p.now[k]) * Math.min(1, dt * 4);
        p.clock[k] = (p.clock[k] + dt * (p.now[k] < 0.003 ? 0 : 0.8 + p.now[k] * 4.2)) % 4096;
        this.u.uPow.value[i * 2 + k] = p.now[k]; this.u.uClock.value[i * 2 + k] = p.clock[k];
        this.u.uColor.value[i * 2 + k].copy(p.color[k]).multiplyScalar(Math.min(1, p.now[k] * 20));
      }
    });
  }
}
