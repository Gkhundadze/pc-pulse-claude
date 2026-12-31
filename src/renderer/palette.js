import { Color } from 'three';

// What a moving particle means. Checked with a colour-blindness validator (all pairs, worst ΔE 12.8);
// each one also has its own shape, so colour is never the only clue.
export const HEX = { down: '#42acd2', up: '#df8c6f', read: '#58eec6', write: '#bb2d8c', cpu: '#f9cc21', gpu: '#6b55df', live: '#8f9f3a', ram: '#dbe6f7', input: '#ffd9c2', energy: '#f2460d' }; // energy: only on a Mac
export const FLOWS = Object.keys(HEX);
const GAIN = { down: 2.4, up: 1.25, read: 0.9, write: 1.9, cpu: 1.7, gpu: 2.1, live: 1.5, ram: 0.8, input: 0.95, energy: 1.6 };
export const RGB = Object.fromEntries(Object.entries(HEX).map(([k, v]) => [k, new Color(v)]));
export const GLOW = Object.fromEntries(FLOWS.map(k => [k, RGB[k].clone().multiplyScalar(GAIN[k])]));

// What a program is for: its body has this colour and its own figure (scene/orbs.js).
export const KIND_HEX = {
  browser: '#4aa3ff', chat: '#2ed3bd', game: '#ff4f9a', dev: '#a4e04a', media: '#ff6f5e', security: '#3fdc7f', system: '#eef4fa',
  cloud: '#c3e6ff', office: '#ffa83f', driver: '#a5b4c6', tool: '#e0c46a', ai: '#c58bff', app: '#8ec5dd', self: '#ff5f86',
};
export const BODY = Object.fromEntries(Object.entries(KIND_HEX).map(([k, hex]) => [k, new Color(hex)]));

// Every program on the screen has its own colour, the same on its figure, its line to the internet and its row in the panel.
// It starts from the colour of its kind; when that is taken (or too close to one in use), it gets the most distant free one.
// Yellow and violet are missing on purpose: they mean the processor and the graphics card.
const QUIET = ['#eef4fa', '#b88560', '#9484a8', '#6482a4', '#8b9864', '#9aa0aa', '#ab7676']; // for the parts of Windows: they must not take the bright ones
const SPARE = ['#4aa3ff', '#2ed3bd', '#ff4f9a', '#a4e04a', '#ff6f5e', '#3fdc7f', '#ffa83f', '#c58bff', '#6fe3ff', ...QUIET];
let last = new Set(); // who was on the screen a moment ago
const own = new Map([['~', '#9db2c2']]);
const lab = hex => { // OKLab, where distance is close to what the eye sees
  const c = new Color(hex), l = Math.cbrt(0.4122 * c.r + 0.5363 * c.g + 0.0515 * c.b), m = Math.cbrt(0.2119 * c.r + 0.6807 * c.g + 0.1074 * c.b), s = Math.cbrt(0.0883 * c.r + 0.2817 * c.g + 0.6300 * c.b);
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.9780 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
};
export const apart = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const NEAR = 0.082;
export function dress(apps) {
  const used = new Map();
  const free = (hex, id) => [...used].every(([other, h]) => other === id || apart(h, hex) >= NEAR);
  const fresh = [], give = (a, hex) => { own.set(a.id, hex); used.set(a.id, hex); tints.delete(a.id); glows.delete(a.id); };
  for (const a of apps.concat().sort((a, b) => last.has(b.id) - last.has(a.id))) if (own.has(a.id) && free(own.get(a.id), a.id)) used.set(a.id, own.get(a.id)); else fresh.push(a); // a known program keeps its colour, unless somebody on the screen wears it now
  last = new Set(apps.map(a => a.id));
  fresh.sort((a, b) => (a.kindId === 'system') - (b.kindId === 'system'));
  const rest = fresh.filter(a => { const hex = KIND_HEX[a.kindId] ?? KIND_HEX.app; if (!free(hex, a.id)) return true; give(a, hex); return false; });
  for (const a of rest) {
    const gap = hex => Math.min(1, ...[...used.values()].map(h => apart(h, hex))), best = list => list.concat().sort((x, y) => gap(y) - gap(x))[0];
    const hex = a.kindId === 'system' ? best(QUIET) : best(SPARE);
    give(a, gap(hex) >= NEAR ? hex : best(SPARE));
  }
}
const tints = new Map(), glows = new Map();
export const hexOf = id => own.get(id) ?? KIND_HEX.app;
export function tintOf(id) { if (!tints.has(id)) tints.set(id, new Color(hexOf(id))); return tints.get(id); }
export function glowOf(id) { // as light: dark colours are lifted, so that all programs shine alike
  if (!glows.has(id)) {
    const c = tintOf(id), y = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, k = Math.min(2.6, Math.max(1, 0.62 / Math.sqrt(y)));
    glows.set(id, { light: c.clone().multiplyScalar(k * 1.9), solid: c.clone().multiplyScalar(k * 1.15) });
  }
  return glows.get(id);
}
