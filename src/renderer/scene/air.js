import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Y } from './pcb.js';

// The case of a 15-inch MacBook Air: 340.4 × 237.6 mm. The board inside keeps its size, the case is drawn around it.
// hole: how far in from the edge the opening for the board begins.
const AIR = { w: 6.7, d: 6.7 * 237.6 / 340.4, r: 0.30, thick: 0.15, top: Y + 0.015, hole: 0.20 };
export const CASE = { ...AIR };
const AIR_LID = { w: CASE.w, r: CASE.r, thick: CASE.thick, h: CASE.d - 0.06, tilt: -0.34, y: CASE.top + 0.025, z: -CASE.d / 2 + 0.075 }, AIR_SCREEN = { w: 6.46, h: 6.46 * 1864 / 2880, up: 0.05, r: 0.15 };
export const LID = { ...AIR_LID };
export const SCREEN = { ...AIR_SCREEN }; // 2880 × 1864 points, 15.3 inches

// The other Macs. All MacBooks have nearly the same proportions (within 1%); a Pro is thicker and its lid thinner. An iMac, a mini and a
// Studio have no lid: their screen stands behind the board, which lies in front of it as if it had been pulled out on its tray.
export function shape({ form }) {
  Object.assign(CASE, AIR); Object.assign(LID, AIR_LID); Object.assign(SCREEN, AIR_SCREEN);
  if (form === 'pro') { CASE.thick = 0.23; LID.thick = 0.11; }
  if (form === 'imac') { Object.assign(LID, { w: 5.7, r: 0.12, thick: 0.10, h: 3.86, tilt: -0.05, y: 0.78, z: -3.0 }); Object.assign(SCREEN, { w: 5.46, h: 5.46 * 9 / 16, up: 0.275, r: 0.03 }); }
  if (form === 'mini' || form === 'studio') {
    Object.assign(CASE, { w: 7.0, d: 4.97, r: 0.75, hole: 0.35 });
    Object.assign(LID, { w: 5.7, r: 0.08, thick: 0.09, h: 3.28, tilt: -0.04, y: 1.42, z: -3.0 }); Object.assign(SCREEN, { w: 5.56, h: 5.56 * 9 / 16, up: 0, r: 0.02 });
  }
}

// Anodised aluminium: the metal, and the same colour in the settings. The lights of the scene are blue, so the metal is warmer here than on paper.
export const FINISHES = {
  starlight: [0xf3e2c8, '#e6dcc8'], midnight: [0x2c333f, '#2e3642'], silver: [0xe4e2de, '#dfe1e3'], space: [0x85827f, '#84858a'], black: [0x303236, '#33343a'], sky: [0xb9cbd8, '#c3d5e2'], gold: [0xeec4a4, '#ecd0ba'],
  blue: [0x3f78b5, '#4c86c4'], green: [0x3f9478, '#4f9c82'], pink: [0xe0585f, '#e2737a'], yellow: [0xeeb030, '#f0ba45'], orange: [0xec7434, '#ee834a'], purple: [0x7a70bd, '#8279c2'],
};
// The colour of the mark and of the name: they shine on dark metal, are darker on bright metal, and nearly white on a coloured iMac.
export function shine(id) {
  const c = new THREE.Color(FINISHES[id][0]);
  if (id === 'midnight' || id === 'black') return c.multiplyScalar(id === 'black' ? 2.6 : 1.9);
  if (['blue', 'green', 'pink', 'yellow', 'orange', 'purple'].includes(id)) return c.lerp(new THREE.Color(0xffffff), 0.7);
  return c.multiplyScalar(0.34);
}

// Matt metal: a wide soft reflection wanders over it when the camera turns, and no edge is ever so bright that it glows like a lamp.
export function matt(m) {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
      { vec3 mirrored = reflect(-normalize(vViewPosition), normalize(vNormal)); float band = mirrored.x * .8 + mirrored.y * .6;
        vec3 c = gl_FragColor.rgb * (.80 + .42 * exp(-band * band * 5.)); float top = max(c.r, max(c.g, c.b)), over = max(0., top - .55);
        gl_FragColor.rgb = c * (top - over + .27 * (1. - exp(-over / .27))) / max(top, 1e-4); }`);
  };
  return m;
}

// Sweeps a profile around a rectangle with round corners. The profile goes from the top to the bottom: how far in from the edge,
// the height, and the normal (outwards, up). `caps` closes the top and the bottom.
export function slab(w, d, r, profile, caps = [true, true], n = 12) {
  const rim = [], pos = [], nor = [], idx = [], put = (x, y, z, a, b, c) => { pos.push(x, y, z); nor.push(a, b, c); return pos.length / 3 - 1; };
  for (let q = 0; q < 4; q++) for (let i = 0; i <= n; i++) {
    const a = (q + i / n) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    rim.push([(q === 0 || q === 3 ? 1 : -1) * (w / 2 - r), (q < 2 ? 1 : -1) * (d / 2 - r), c, s]);
  }
  const m = rim.length, ring = ([inset, y, out, up], flat) => { const from = pos.length / 3; for (const [x, z, c, s] of rim) put(x + c * (r - inset), y, z + s * (r - inset), flat ? 0 : c * out, flat || up, flat ? 0 : s * out); return from; };
  const rows = profile.map(p => ring(p));
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < m; i++) { const a = rows[j - 1] + i, b = rows[j - 1] + (i + 1) % m, c = rows[j] + i, e = rows[j] + (i + 1) % m; idx.push(a, b, c, b, e, c); }
  [[0, profile[0], 1], [1, profile.at(-1), -1]].forEach(([k, p, up]) => {
    if (!caps[k]) return;
    const mid = put(0, p[1], 0, 0, up, 0), from = ring(p, up);
    for (let i = 0; i < m; i++) { const a = from + i, b = from + (i + 1) % m; idx.push(mid, ...(up > 0 ? [b, a] : [a, b])); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
// the soft edge: a quarter of a circle from the flat top (or to the flat bottom)
const edge = (y, e, down, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const a = (down ? n - i : i) / n * Math.PI / 2, s = Math.sin(a), c = Math.cos(a); return [e * (1 - s), y + (down ? e * (1 - c) : -e * (1 - c)), s, down ? -c : c]; });

const SOFT = 0.045;
export function base() {
  const { w, d, r, thick, top, hole } = CASE;
  return slab(w, d, r, [[hole, top - 0.07, -1, 0], [hole, top - 0.008, -1, 0], [hole - 0.008, top, 0, 1], ...edge(top, SOFT, false), ...edge(top - thick, SOFT, true)], [false, true]);
}
// stands on its lower edge, the screen looks to +z
export function lid() {
  const half = LID.thick / 2, soft = Math.min(SOFT, half * 0.9);
  return slab(LID.w, LID.h, LID.r, [...edge(half, soft, false), ...edge(-half, soft, true)]).rotateX(Math.PI / 2).translate(0, LID.h / 2, 0);
}
// a closed box that stands on y = 0: the Mac mini and the Mac Studio, in the scale of their screen
export const block = (w, h, d, r) => slab(w, d, r, [...edge(h, 0.05, false), ...edge(0, 0.03, true)]);

// a flat plate with round corners, which looks to +z; the picture on it goes from 0 to 1
export function plate(w, h, r, below = r) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2, q = Math.PI / 2;
  s.moveTo(-x, y - r); s.absarc(-x + r, y - r, r, 2 * q, q, true); s.absarc(x - r, y - r, r, q, 0, true);
  s.absarc(x - below, -y + below, below, 0, -q, true); s.absarc(-x + below, -y + below, below, -q, -2 * q, true);
  const g = new THREE.ShapeGeometry(s, 8), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}

// Our own mark on the lid, the beat of a heart, polished into the metal. Looks to -z.
export function mark() {
  const at = [[-0.76, 0], [-0.30, 0], [-0.15, 0.32], [0.08, -0.34], [0.23, 0], [0.76, 0]], r = 0.027, list = at.map(([x, y]) => new THREE.CircleGeometry(r, 20).translate(x, y, 0));
  for (let i = 1; i < at.length; i++) {
    const [ax, ay] = at[i - 1], [bx, by] = at[i];
    list.push(new THREE.PlaneGeometry(Math.hypot(bx - ax, by - ay), r * 2).rotateZ(Math.atan2(by - ay, bx - ax)).translate((ax + bx) / 2, (ay + by) / 2, 0));
  }
  return mergeGeometries(list).rotateY(Math.PI);
}

// ------------------------------------------------------------------ keyboard
const KEYS = [
  ['esc:1.5', ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`), ''],
  [...'`1234567890-=', 'delete:1.5'],
  ['tab:1.5', ...'QWERTYUIOP[]\\'],
  ['caps:1.75', ...'ASDFGHJKL', ';', "'", 'return:1.75'],
  ['shift:2.25', ...'ZXCVBNM,./', 'shift:2.25'],
  ['fn', 'ctrl', 'opt', 'cmd:1.25', ':5', 'cmd:1.25', 'opt', '◂', '▴▾', '▸'],
];
const UNIT = 0.372;
export const KEYBOARD = { x: 0, z: -0.98, w: 14.5 * UNIT, d: KEYS.length * UNIT };
// every key: its words, middle and size in units of the scene, from the left back corner
export function keys() {
  return KEYS.flatMap((row, j) => { let x = 0; return row.flatMap(k => {
    const cut = k.lastIndexOf(':'), wide = cut >= 0 ? +k.slice(cut + 1) : 1, name = cut >= 0 ? k.slice(0, cut) : k, z = (j + 0.5) * UNIT, w = wide * UNIT - 0.04, d = UNIT - 0.04, at = x + wide * UNIT / 2;
    x += wide * UNIT;
    if (name === '▴▾') return [{ name: '▴', x: at, z: z - d / 4, w, d: d / 2 - 0.008 }, { name: '▾', x: at, z: z + d / 4, w, d: d / 2 - 0.008 }];
    if (name === '◂' || name === '▸') return [{ name, x: at, z: z + d / 4, w, d: d / 2 - 0.008 }];
    return [{ name, x: at, z, w, d }];
  }); });
}

const ghost = (tex, w, d) => {
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.renderOrder = 3;
  return m;
};
const paper = (w, d, px) => { const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(d * px); const x = c.getContext('2d'); x.scale(c.width / w, c.height / d); return [c, x]; };

// Black keys and a large trackpad of dark glass: what lies below is seen through them.
export function deck() {
  const { w, d, x, z } = KEYBOARD, g = new THREE.Group(), [kc, k] = paper(w, d, 250);
  k.textAlign = 'center'; k.textBaseline = 'middle';
  for (const key of keys()) {
    k.beginPath(); k.roundRect(key.x - key.w / 2, key.z - key.d / 2, key.w, key.d, 0.045);
    k.fillStyle = 'rgb(3 5 9 / .50)'; k.fill();
    k.strokeStyle = 'rgb(190 212 232 / .34)'; k.lineWidth = 0.008; k.stroke();
    k.fillStyle = 'rgb(235 243 250 / .80)'; k.font = `500 ${key.name.length > 1 ? 0.075 : 0.125}px FiraGO, sans-serif`;
    k.fillText(key.name, key.x, key.z + 0.005);
  }
  const pw = 2.98, pd = 1.86, [pc, p] = paper(pw, pd, 150);
  p.beginPath(); p.roundRect(0.012, 0.012, pw - 0.024, pd - 0.024, 0.11);
  p.fillStyle = 'rgb(150 175 200 / .10)'; p.fill(); p.strokeStyle = 'rgb(205 222 238 / .55)'; p.lineWidth = 0.014; p.stroke();
  const board = ghost(new THREE.CanvasTexture(kc), w, d), pad = ghost(new THREE.CanvasTexture(pc), pw, pd);
  board.position.set(x, 0, z); pad.position.set(0, 0, 1.24);
  g.add(board, pad);
  g.position.y = Y + 0.118;
  return g;
}
// How much of the keyboard is there: all of it from far away, nothing when the camera comes to the chip or the battery.
export function present(cam) {
  const x = Math.max(0, Math.abs(cam.x) - CASE.w / 2), z = Math.max(0, Math.abs(cam.z) - CASE.d / 2), y = cam.y - Y;
  return y < 0 ? 0 : THREE.MathUtils.smoothstep(Math.hypot(x, y, z), 5.5, 11);
}
