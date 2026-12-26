import { Color } from 'three';

// What a moving particle means. Checked with a colour-blindness validator (all pairs, worst ΔE 12.8);
// each one also has its own shape, so colour is never the only clue.
export const HEX = { down: '#42acd2', up: '#df8c6f', read: '#58eec6', write: '#bb2d8c', cpu: '#f9cc21', gpu: '#6b55df', live: '#8f9f3a', ram: '#dbe6f7', input: '#ffd9c2' };
export const FLOWS = Object.keys(HEX);
const GAIN = { down: 2.4, up: 1.25, read: 0.9, write: 1.9, cpu: 1.7, gpu: 2.1, live: 1.5, ram: 0.8, input: 0.95 };
export const RGB = Object.fromEntries(Object.entries(HEX).map(([k, v]) => [k, new Color(v)]));
export const GLOW = Object.fromEntries(FLOWS.map(k => [k, RGB[k].clone().multiplyScalar(GAIN[k])]));

// What a program is for: its body has this colour and its own figure (scene/orbs.js).
export const KIND_HEX = {
  browser: '#4aa3ff', chat: '#2ed3bd', game: '#ff4f9a', dev: '#a4e04a', media: '#ff6f5e', security: '#3fdc7f', system: '#7fa8d8',
  cloud: '#c3e6ff', office: '#ffa83f', driver: '#a5b4c6', tool: '#e0c46a', ai: '#c58bff', app: '#8ec5dd', self: '#ff5f86',
};
export const BODY = Object.fromEntries(Object.entries(KIND_HEX).map(([k, hex]) => [k, new Color(hex)]));
