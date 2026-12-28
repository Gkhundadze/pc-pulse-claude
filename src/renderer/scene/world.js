import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLOBE_POS, GLOBE_R } from './globe.js';
import { legLine, toVec } from './lines.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Paint a BufferGeometry with per-vertex material attributes:
//   aPart = vec4(r, g, b, tintMix)
//   where tintMix = 0 uses realistic hardware material color (dark PCB, brushed silver, gold pins, red/green LEDs),
//   and tintMix = 1 blends the node's signature accent color (lit glass, screen UI, active LED, core)!
function part(geo, hex, tintMix = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    arr[i * 4] = c.r;
    arr[i * 4 + 1] = c.g;
    arr[i * 4 + 2] = c.b;
    arr[i * 4 + 3] = tintMix;
  }
  g.setAttribute('aPart', new THREE.BufferAttribute(arr, 4));
  return g;
}

// Realistic multi-part miniature 3D hardware & digital objects for every node kind!
const SHAPE_CACHE = new Map();
function buildShape(kind) {
  if (SHAPE_CACHE.has(kind)) return SHAPE_CACHE.get(kind);
  const P = [];
  const add = (geo, hex, mix = 0) => P.push(part(geo, hex, mix));

  switch (kind) {
    case 'ram': { // Realistic Dual DDR5 DIMM Memory Modules (dark teal PCB, 8 NAND chips, gold contact fingers, RGB lightbar)
      for (const z of [-0.24, 0.24]) {
        add(new RoundedBoxGeometry(1.78, 0.62, 0.11, 2, 0.025).translate(0, -0.04, z), '#0d3138', 0.08);
        add(new RoundedBoxGeometry(1.80, 0.15, 0.13, 2, 0.03).translate(0, 0.34, z), '#ffffff', 0.92); // RGB diffuser top bar
        for (let i = 0; i < 6; i++) {
          const x = -0.65 + i * 0.26;
          add(new RoundedBoxGeometry(0.19, 0.30, 0.145, 1, 0.015).translate(x, -0.02, z), '#11161f', 0.0); // black DRAM chips
        }
        for (let i = 0; i < 14; i++) {
          if (i === 5) continue; // DIMM notch
          add(new THREE.BoxGeometry(0.075, 0.11, 0.12).translate(-0.74 + i * 0.114, -0.39, z), '#dba743', 0.0); // gold fingers
        }
      }
      break;
    }
    case 'ssd': { // Realistic NVMe M.2 Solid-State Drive (dark aluminum heatsink, teal PCB, gold M.2 pins, controller & NAND dies)
      add(new RoundedBoxGeometry(1.76, 0.14, 0.78, 2, 0.03).rotateX(0.38), '#0f353c', 0.1);
      add(new RoundedBoxGeometry(1.36, 0.15, 0.68, 2, 0.03).translate(-0.1, 0.11, 0).rotateX(0.38), '#263241', 0.22);
      for (const x of [-0.46, 0.08]) {
        add(new RoundedBoxGeometry(0.42, 0.08, 0.52, 1, 0.02).translate(x, 0.17, 0).rotateX(0.38), '#131922', 0.0);
      }
      add(new RoundedBoxGeometry(0.28, 0.09, 0.32, 1, 0.02).translate(0.50, 0.16, 0).rotateX(0.38), '#8a99ab', 0.15); // controller
      for (let i = 0; i < 7; i++) {
        add(new THREE.BoxGeometry(0.11, 0.05, 0.065).translate(0.86, 0.02, -0.24 + i * 0.08).rotateX(0.38), '#e0aa42', 0.0);
      }
      add(new RoundedBoxGeometry(1.26, 0.05, 0.08, 1, 0.02).translate(-0.1, 0.20, 0.30).rotateX(0.38), '#ffffff', 0.95);
      break;
    }
    case 'cpu': { // Realistic Processor Package (green substrate, brushed nickel IHS heatspreader, gold corner triangle, glowing core)
      add(new RoundedBoxGeometry(1.48, 0.14, 1.48, 2, 0.04).rotateX(0.48), '#114144', 0.12);
      add(new RoundedBoxGeometry(1.16, 0.16, 1.16, 3, 0.06).translate(0, 0.12, 0).rotateX(0.48), '#8b99a8', 0.22);
      add(new RoundedBoxGeometry(0.68, 0.08, 0.68, 2, 0.03).translate(0, 0.21, 0).rotateX(0.48), '#ffffff', 0.92);
      for (let i = -2; i <= 2; i++) {
        add(new THREE.BoxGeometry(0.08, 0.09, 1.54).translate(i * 0.28, -0.06, 0).rotateX(0.48), '#d9a43e', 0.0);
        add(new THREE.BoxGeometry(1.54, 0.09, 0.08).translate(0, -0.06, i * 0.28).rotateX(0.48), '#d9a43e', 0.0);
      }
      break;
    }
    case 'gpu': { // Realistic Dual-Fan Graphics Card (dark shroud, twin cooling fan rings & hubs, copper heatpipes, PCIe gold connector)
      add(new RoundedBoxGeometry(1.78, 0.88, 0.34, 3, 0.06), '#1d2633', 0.14);
      for (const x of [-0.46, 0.46]) {
        add(new THREE.TorusGeometry(0.31, 0.045, 10, 28).translate(x, 0, 0.18), '#ffffff', 0.88);
        add(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 18).rotateX(Math.PI / 2).translate(x, 0, 0.17), '#7c8b9c', 0.15);
        for (let b = 0; b < 6; b++) {
          const a = (b / 6) * Math.PI * 2;
          add(new THREE.BoxGeometry(0.24, 0.055, 0.03).rotateZ(a).translate(x + Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.16), '#3b4859', 0.2);
        }
      }
      add(new THREE.CylinderGeometry(0.04, 0.04, 1.55, 12).rotateZ(Math.PI / 2).translate(0, 0.47, 0), '#c56e38', 0.0); // copper pipe
      add(new THREE.BoxGeometry(0.95, 0.12, 0.08).translate(-0.2, -0.49, 0), '#dda740', 0.0); // PCIe gold edge
      break;
    }
    case 'bios': { // Realistic Motherboard SOIC-8 BIOS Chip + Silver CR2032 CMOS Coin Battery
      add(new RoundedBoxGeometry(0.88, 0.32, 0.72, 2, 0.04).translate(-0.32, 0, 0.1).rotateX(0.35), '#171d26', 0.1);
      add(new RoundedBoxGeometry(0.56, 0.06, 0.42, 1, 0.02).translate(-0.32, 0.18, 0.1).rotateX(0.35), '#ffffff', 0.88);
      for (let i = 0; i < 4; i++) {
        const z = -0.18 + i * 0.13 + 0.1;
        add(new THREE.BoxGeometry(1.12, 0.05, 0.06).translate(-0.32, -0.06, z).rotateX(0.35), '#9aa8b8', 0.0);
      }
      add(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 28).translate(0.50, 0.04, -0.12).rotateX(0.35), '#aebbc8', 0.15); // CR2032 coin
      add(new THREE.TorusGeometry(0.43, 0.035, 8, 28).rotateX(Math.PI / 2).translate(0.50, 0.04, -0.12).rotateX(0.35), '#1c2430', 0.0);
      break;
    }
    case 'binary': { // Realistic Silicon Wafer with sculpted 3D "0" and "1" illuminated logic gates & gold traces
      add(new THREE.CylinderGeometry(0.95, 0.95, 0.14, 36).rotateX(Math.PI / 2), '#102936', 0.18);
      add(new THREE.TorusGeometry(0.95, 0.04, 10, 36), '#dba642', 0.0);
      // "0" torus on the left, "1" pillar on the right
      add(new THREE.TorusGeometry(0.26, 0.085, 12, 28).translate(-0.30, 0.04, 0.14), '#ffffff', 0.95);
      add(new RoundedBoxGeometry(0.17, 0.68, 0.16, 2, 0.04).translate(0.36, 0.04, 0.14), '#ffffff', 0.95);
      add(new RoundedBoxGeometry(0.26, 0.13, 0.15, 2, 0.03).translate(0.29, 0.28, 0.14).rotateZ(0.45), '#ffffff', 0.95);
      break;
    }
    case 'browser': { // Realistic 3D Desktop Web Browser Window (frame, red/yellow/green window dots, address bar, hero + cards)
      add(new RoundedBoxGeometry(1.76, 1.24, 0.14, 3, 0.05), '#132436', 0.16);
      add(new RoundedBoxGeometry(1.70, 0.24, 0.16, 2, 0.03).translate(0, 0.47, 0.01), '#1f3952', 0.25);
      add(new THREE.SphereGeometry(0.055, 12, 10).translate(-0.68, 0.47, 0.09), '#ff5f56', 0.0);
      add(new THREE.SphereGeometry(0.055, 12, 10).translate(-0.52, 0.47, 0.09), '#ffbd2e', 0.0);
      add(new THREE.SphereGeometry(0.055, 12, 10).translate(-0.36, 0.47, 0.09), '#27c93f', 0.0);
      add(new RoundedBoxGeometry(0.92, 0.11, 0.05, 1, 0.02).translate(0.24, 0.47, 0.08), '#0b1724', 0.1); // URL bar
      add(new RoundedBoxGeometry(1.52, 0.40, 0.08, 2, 0.03).translate(0, 0.09, 0.08), '#ffffff', 0.92);  // Hero banner
      for (const x of [-0.48, 0, 0.48]) {
        add(new RoundedBoxGeometry(0.44, 0.34, 0.08, 2, 0.025).translate(x, -0.34, 0.08), '#7ebee0', 0.65);
      }
      break;
    }
    case 'router':
    case 'dns': { // Realistic Home Wi-Fi Router (sleek dark chassis, 3 dipole antennas with glowing tips, 4 front LEDs)
      add(new RoundedBoxGeometry(1.58, 0.34, 0.96, 3, 0.07).translate(0, -0.24, 0), '#1b2634', 0.15);
      add(new RoundedBoxGeometry(1.62, 0.06, 1.0, 2, 0.02).translate(0, -0.24, 0), '#ffffff', 0.75);
      for (const [x, tilt] of [[-0.58, 0.18], [0, 0], [0.58, -0.18]]) {
        add(new THREE.CapsuleGeometry(0.05, 0.78, 6, 12).rotateZ(tilt).translate(x - tilt * 0.35, 0.32, -0.36), '#2a384a', 0.15);
        add(new THREE.SphereGeometry(0.085, 14, 10).translate(x - tilt * 0.78, 0.76, -0.36), '#ffffff', 0.95);
      }
      for (let i = 0; i < 4; i++) {
        add(new THREE.BoxGeometry(0.14, 0.06, 0.06).translate(-0.45 + i * 0.30, -0.20, 0.48), i === 0 ? '#3fdc7f' : '#ffffff', i === 0 ? 0.0 : 0.92);
      }
      break;
    }
    case 'edge': { // Realistic Undersea Fiber-Optic Cable Cutaway / Global Dish (armored steel sheath, copper layer, glowing glass fibers!)
      add(new THREE.CylinderGeometry(0.62, 0.62, 0.85, 28).rotateZ(0.85).rotateY(0.4), '#202b38', 0.15);
      add(new THREE.CylinderGeometry(0.48, 0.48, 1.05, 24).rotateZ(0.85).rotateY(0.4), '#b96c35', 0.05); // copper power tube
      for (const [ox, oy, hex, mix] of [[0, 0.18, '#ffffff', 0.95], [-0.17, -0.1, '#58eec6', 0.3], [0.17, -0.1, '#ff9d42', 0.2]]) {
        add(new THREE.CylinderGeometry(0.10, 0.10, 1.55, 14).translate(ox, oy, 0).rotateZ(0.85).rotateY(0.4), hex, mix);
      }
      break;
    }
    case 'server': { // Realistic 4U Data Center Server Rack Cabinet (dark frame, 4 blade units, status LEDs, brushed rails)
      add(new RoundedBoxGeometry(1.18, 1.66, 0.92, 3, 0.07), '#16202c', 0.12);
      for (const s of [-0.52, 0.52]) add(new THREE.BoxGeometry(0.07, 1.58, 0.95).translate(s, 0, 0), '#7a8a9c', 0.15);
      for (let i = 0; i < 4; i++) {
        const y = 0.54 - i * 0.36;
        add(new RoundedBoxGeometry(0.94, 0.26, 0.08, 2, 0.03).translate(0, y, 0.45), '#253547', 0.3);
        add(new THREE.BoxGeometry(0.46, 0.07, 0.05).translate(0.14, y, 0.49), '#ffffff', 0.92);
        add(new THREE.SphereGeometry(0.045, 10, 8).translate(-0.34, y, 0.49), i === 0 ? '#3fdc7f' : '#58eec6', 0.2);
      }
      break;
    }
    case 'db': { // Realistic 3-Platter Enterprise Storage / Database Vault (metallic platters, glowing index tracks, actuator spine)
      for (const y of [-0.48, 0, 0.48]) {
        add(new THREE.CylinderGeometry(0.82, 0.82, 0.30, 36).translate(0, y, 0), '#1d2b3b', 0.25);
        add(new THREE.TorusGeometry(0.83, 0.048, 10, 36).rotateX(Math.PI / 2).translate(0, y, 0), '#ffffff', 0.95);
      }
      add(new RoundedBoxGeometry(0.18, 1.38, 0.22, 2, 0.04).translate(0.76, 0, 0.22), '#8898aa', 0.15);
      break;
    }
    case 'cache':
    case 'cdn': { // Realistic Edge CDN Cluster (central primary node + 3 orbiting regional cache towers)
      add(new THREE.CylinderGeometry(0.46, 0.46, 0.96, 28), '#ffffff', 0.85);
      add(new THREE.TorusGeometry(0.88, 0.035, 8, 40).rotateX(Math.PI / 2), '#ffffff', 0.7);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const x = Math.cos(a) * 0.88, z = Math.sin(a) * 0.88;
        add(new RoundedBoxGeometry(0.36, 0.62, 0.36, 2, 0.05).translate(x, -0.08, z), '#1e3246', 0.35);
        add(new THREE.SphereGeometry(0.13, 14, 10).translate(x, 0.32, z), '#ffffff', 0.95);
      }
      break;
    }
    case 'shield': { // Realistic Cyber Padlock + Armored Beveled Shield (brushed steel shackle, armored body, glowing keyhole)
      const s = new THREE.Shape();
      s.moveTo(0, 1.0); s.quadraticCurveTo(0.55, 0.80, 0.90, 0.72);
      s.quadraticCurveTo(0.94, -0.42, 0, -1.04);
      s.quadraticCurveTo(-0.94, -0.42, -0.90, 0.72); s.quadraticCurveTo(-0.55, 0.80, 0, 1.0);
      add(new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 18 }).center(), '#1c2d40', 0.42);
      add(new RoundedBoxGeometry(0.68, 0.56, 0.24, 2, 0.06).translate(0, -0.14, 0.16), '#ffffff', 0.9); // Padlock body
      add(new THREE.TorusGeometry(0.22, 0.06, 10, 24, Math.PI).translate(0, 0.16, 0.16), '#c6d4e2', 0.1); // Steel shackle
      add(new THREE.CylinderGeometry(0.07, 0.04, 0.28, 12).rotateX(Math.PI / 2).translate(0, -0.14, 0.22), '#09131d', 0.0);
      break;
    }
    case 'atom': { // Realistic Neural AI / React Core (glowing faceted nucleus + 3 metallic orbital rings + satellite neurons)
      add(new THREE.IcosahedronGeometry(0.38, 1), '#ffffff', 0.95);
      for (const [ry, hex] of [[0, '#ffffff'], [Math.PI / 3, '#8fb8d8'], [-Math.PI / 3, '#ffffff']]) {
        add(new THREE.TorusGeometry(0.96, 0.048, 10, 48).rotateX(Math.PI / 3).rotateY(ry), hex, 0.78);
      }
      for (const [x, y, z] of [[0.92, 0.18, 0.1], [-0.52, 0.74, -0.28], [-0.46, -0.76, 0.30]]) {
        add(new THREE.SphereGeometry(0.12, 14, 12).translate(x, y, z), '#ffffff', 0.98);
      }
      break;
    }
    case 'loop': { // Realistic Precision Gyroscope / Event-Loop Escapement
      add(new THREE.TorusGeometry(0.90, 0.095, 14, 48), '#ffffff', 0.92);
      add(new THREE.TorusGeometry(0.62, 0.065, 12, 40).rotateX(Math.PI / 2.4), '#8ea4ba', 0.3);
      add(new THREE.OctahedronGeometry(0.32), '#ffffff', 0.95);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        add(new THREE.ConeGeometry(0.13, 0.24, 10).rotateZ(a - Math.PI / 2).translate(Math.cos(a) * 0.90, Math.sin(a) * 0.90, 0), '#ffffff', 0.98);
      }
      break;
    }
    case 'tree': { // Realistic 3D Hierarchy / File & DOM Tree (golden/accent root, silver pipes, colored child nodes)
      add(new RoundedBoxGeometry(0.88, 0.28, 0.44, 2, 0.06).translate(0, 0.62, 0), '#ffffff', 0.95);
      for (const sx of [-0.54, 0.54]) {
        add(new RoundedBoxGeometry(0.64, 0.24, 0.40, 2, 0.05).translate(sx, -0.02, 0), '#243a50', 0.55);
        add(new THREE.CylinderGeometry(0.04, 0.04, 0.62, 8).rotateZ(sx < 0 ? -0.68 : 0.68).translate(sx * 0.48, 0.30, 0), '#8fa6bc', 0.2);
      }
      for (const lx of [-0.76, 0, 0.76]) {
        add(new RoundedBoxGeometry(0.42, 0.22, 0.36, 2, 0.04).translate(lx, -0.64, 0), '#ffffff', 0.82);
      }
      add(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 8).rotateZ(-0.38).translate(-0.65, -0.33, 0), '#8fa6bc', 0.2);
      add(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 8).rotateZ(0.62).translate(-0.26, -0.33, 0), '#8fa6bc', 0.2);
      add(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 8).rotateZ(0.38).translate(0.65, -0.33, 0), '#8fa6bc', 0.2);
      break;
    }
    case 'layers': { // Realistic 3D Stacked UI Design Cards (base dark card, mid layout card, bright floating top UI layer)
      add(new RoundedBoxGeometry(1.52, 0.12, 1.24, 2, 0.04).translate(0, -0.44, 0), '#18293b', 0.25);
      add(new RoundedBoxGeometry(1.38, 0.12, 1.12, 2, 0.04).translate(0, 0.0, 0), '#284560', 0.55);
      add(new RoundedBoxGeometry(1.24, 0.13, 1.0, 2, 0.04).translate(0, 0.44, 0), '#ffffff', 0.94);
      break;
    }
    case 'bundler':
    case 'box': { // Realistic 3D Code Editor Window (`</>` sculpted code brackets inside a sleek dark terminal frame!)
      add(new RoundedBoxGeometry(1.68, 1.22, 0.18, 3, 0.06), '#111e2d', 0.16);
      add(new RoundedBoxGeometry(1.62, 0.22, 0.20, 2, 0.03).translate(0, 0.46, 0.01), '#1f364d', 0.3);
      // `<` bracket
      add(new RoundedBoxGeometry(0.38, 0.10, 0.12, 1, 0.03).rotateZ(0.65).translate(-0.46, 0.04, 0.12), '#ffffff', 0.95);
      add(new RoundedBoxGeometry(0.38, 0.10, 0.12, 1, 0.03).rotateZ(-0.65).translate(-0.46, -0.18, 0.12), '#ffffff', 0.95);
      // `/` slash
      add(new RoundedBoxGeometry(0.10, 0.62, 0.12, 1, 0.03).rotateZ(-0.28).translate(0, -0.07, 0.12), '#f9cc21', 0.35);
      // `>` bracket
      add(new RoundedBoxGeometry(0.38, 0.10, 0.12, 1, 0.03).rotateZ(-0.65).translate(0.46, 0.04, 0.12), '#ffffff', 0.95);
      add(new RoundedBoxGeometry(0.38, 0.10, 0.12, 1, 0.03).rotateZ(0.65).translate(0.46, -0.18, 0.12), '#ffffff', 0.95);
      break;
    }
    case 'stack': { // Realistic Execution Stack Rack (metallic side rails + 5 glowing execution frame cartridges)
      for (const sx of [-0.66, 0.66]) add(new RoundedBoxGeometry(0.10, 1.56, 0.72, 1, 0.03).translate(sx, 0, 0), '#56687a', 0.15);
      [-0.60, -0.30, 0, 0.30, 0.60].forEach((y, i) => {
        add(new RoundedBoxGeometry(1.14, 0.20, 0.84, 2, 0.04).translate(0, y, 0), '#ffffff', 0.35 + i * 0.15);
      });
      break;
    }
    case 'queue': { // Realistic Packet Conveyor Pipeline (rail track + 3 color-coded digital packet envelopes)
      add(new RoundedBoxGeometry(1.86, 0.12, 0.76, 2, 0.03).translate(0, -0.44, 0), '#243546', 0.18);
      [-0.62, 0, 0.62].forEach((x, i) => {
        add(new RoundedBoxGeometry(0.48, 0.56, 0.64, 2, 0.06).translate(x, 0.02, 0), '#ffffff', i === 0 ? 0.98 : 0.65);
        add(new THREE.BoxGeometry(0.30, 0.08, 0.68).translate(x, 0.14, 0), '#0f1c29', 0.0);
      });
      break;
    }
    case 'heap': { // Realistic Allocated Memory Matrix (PCB baseplate + 3D memory allocation blocks of varied height)
      add(new RoundedBoxGeometry(1.52, 0.12, 1.52, 2, 0.04).translate(0, -0.48, 0), '#112a34', 0.15);
      for (const [x, z, hgt, mix] of [[-0.42, -0.42, 0.85, 0.95], [0.42, -0.38, 0.55, 0.6], [-0.36, 0.42, 0.62, 0.7], [0.38, 0.42, 1.05, 0.95], [0, 0, 0.72, 0.85]]) {
        add(new RoundedBoxGeometry(0.42, hgt, 0.42, 2, 0.05).translate(x, -0.42 + hgt / 2, z), '#ffffff', mix);
      }
      break;
    }
    case 'git': { // Realistic 3D Git Commit & Branch Graph
      add(new THREE.CylinderGeometry(0.075, 0.075, 1.58, 12).translate(-0.34, 0, 0), '#7d92a6', 0.25);
      add(new THREE.CylinderGeometry(0.068, 0.068, 0.98, 12).rotateZ(-0.58).translate(0.08, 0.06, 0), '#ffffff', 0.85);
      for (const y of [-0.66, 0, 0.66]) add(new THREE.SphereGeometry(0.22, 18, 14).translate(-0.34, y, 0), '#ffffff', 0.88);
      add(new THREE.SphereGeometry(0.25, 18, 14).translate(0.46, 0.44, 0), '#3fdc7f', 0.25);
      break;
    }
    case 'projects': { // Realistic 3D Mini Arcade / App Console (screen + joystick + action buttons)
      add(new RoundedBoxGeometry(1.52, 1.06, 0.72, 3, 0.08).translate(0, -0.1, 0), '#19283a', 0.2);
      add(new RoundedBoxGeometry(1.26, 0.62, 0.08, 2, 0.04).translate(0, 0.14, 0.35), '#ffffff', 0.92);
      add(new THREE.CylinderGeometry(0.04, 0.04, 0.26, 10).rotateX(0.5).translate(-0.38, -0.32, 0.46), '#9aaaba', 0.1);
      add(new THREE.SphereGeometry(0.11, 14, 10).translate(-0.38, -0.22, 0.54), '#ff5468', 0.1);
      add(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 14).rotateX(Math.PI / 2).translate(0.24, -0.34, 0.40), '#3fdc7f', 0.15);
      add(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 14).rotateX(Math.PI / 2).translate(0.48, -0.26, 0.40), '#f9cc21', 0.15);
      break;
    }
    case 'form': { // Realistic Interactive UI Form & Peripheral Panel
      add(new RoundedBoxGeometry(1.36, 1.56, 0.22, 3, 0.07), '#162738', 0.18);
      add(new RoundedBoxGeometry(1.02, 0.20, 0.10, 2, 0.04).translate(0, 0.42, 0.12), '#0b1622', 0.1);
      add(new RoundedBoxGeometry(1.02, 0.20, 0.10, 2, 0.04).translate(0, 0.06, 0.12), '#0b1622', 0.1);
      add(new RoundedBoxGeometry(0.76, 0.26, 0.12, 2, 0.05).translate(0, -0.42, 0.13), '#ffffff', 0.95);
      break;
    }
    case 'gate':
    case 'parser': { // Architectural Gateway Portal Arch with glowing scanner beam
      add(new THREE.TorusGeometry(0.76, 0.13, 12, 36, Math.PI).translate(0, -0.06, 0), '#ffffff', 0.88);
      for (const sx of [-0.76, 0.76]) add(new RoundedBoxGeometry(0.28, 0.82, 0.36, 2, 0.05).translate(sx, -0.45, 0), '#24374a', 0.35);
      add(new RoundedBoxGeometry(1.88, 0.15, 0.58, 2, 0.04).translate(0, -0.84, 0), '#1a2a3a', 0.2);
      add(new RoundedBoxGeometry(1.18, 0.07, 0.08, 1, 0.02).translate(0, -0.22, 0), '#ffffff', 0.98);
      break;
    }
    case 'kernel': { // Realistic OS Conductor Core (central precision gear + armored kernel ring)
      add(new THREE.CylinderGeometry(0.54, 0.54, 0.28, 28).rotateX(Math.PI / 2), '#ffffff', 0.9);
      add(new THREE.TorusGeometry(0.84, 0.08, 10, 36), '#293e52', 0.35);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        add(new RoundedBoxGeometry(0.18, 0.24, 0.24, 1, 0.03).rotateZ(a).translate(Math.cos(a) * 0.84, Math.sin(a) * 0.84, 0), '#ffffff', 0.82);
      }
      break;
    }
    case 'live': { // Realistic Signal Transmitter Tower & Radio Waves
      add(new THREE.ConeGeometry(0.26, 1.05, 8).translate(0, -0.32, 0), '#33485c', 0.25);
      add(new THREE.SphereGeometry(0.22, 18, 14).translate(0, 0.30, 0), '#ffffff', 0.98);
      add(new THREE.TorusGeometry(0.58, 0.045, 10, 36).translate(0, 0.30, 0), '#ffffff', 0.88);
      add(new THREE.TorusGeometry(0.90, 0.038, 10, 40).translate(0, 0.30, 0), '#ffffff', 0.65);
      break;
    }
    case 'compass':
    case 'a11y': { // Precision Gyro-Compass Rose
      add(new THREE.TorusGeometry(0.92, 0.075, 12, 44), '#2a4056', 0.35);
      add(new THREE.ConeGeometry(0.22, 0.82, 8).translate(0, 0.41, 0), '#ffffff', 0.96);
      add(new THREE.ConeGeometry(0.22, 0.82, 8).rotateZ(Math.PI).translate(0, -0.41, 0), '#6d8399', 0.2);
      add(new THREE.ConeGeometry(0.16, 0.62, 8).rotateZ(-Math.PI / 2).translate(0.31, 0, 0), '#ffffff', 0.72);
      add(new THREE.ConeGeometry(0.16, 0.62, 8).rotateZ(Math.PI / 2).translate(-0.31, 0, 0), '#ffffff', 0.72);
      break;
    }
    case 'jit': { // High-Voltage Lightning / Translator Core
      add(new THREE.TorusGeometry(0.88, 0.06, 10, 40), '#283d52', 0.35);
      add(new RoundedBoxGeometry(0.28, 0.86, 0.22, 2, 0.04).rotateZ(-0.35).translate(-0.08, 0.22, 0), '#ffffff', 0.96);
      add(new RoundedBoxGeometry(0.26, 0.86, 0.22, 2, 0.04).rotateZ(-0.35).translate(0.10, -0.22, 0), '#f9cc21', 0.35);
      break;
    }
    case 'globe': { // Miniature Planet Globe with Orbital Ring
      add(new THREE.SphereGeometry(0.76, 32, 24), '#ffffff', 0.85);
      add(new THREE.TorusGeometry(1.02, 0.045, 10, 44).rotateX(1.1).rotateY(0.3), '#88c9e8', 0.4);
      break;
    }
    default: {
      add(new THREE.DodecahedronGeometry(0.86), '#ffffff', 0.88);
      add(new THREE.TorusGeometry(1.04, 0.045, 10, 40).rotateX(Math.PI / 2), '#6d8aa0', 0.35);
    }
  }

  const body = mergeGeometries(P);
  const edges = kind === 'globe' ? null : new THREE.EdgesGeometry(body, 32);
  const res = { body, edges };
  SHAPE_CACHE.set(kind, res);
  return res;
}

const quad = new THREE.PlaneGeometry(2, 2);
const beamCone = new THREE.CylinderGeometry(0.82, 0.40, 1, 36, 1, true).translate(0, 0.5, 0);
const SPINS = new Set(['loop', 'atom', 'jit', 'kernel', 'heap', 'compass', 'a11y', 'bundler']);

// One 3D interactive architectural node rendered with realistic multi-material lighting, hover, portal ring, and alarm ring.
class ArchNode {
  constructor(def, beamUniform) {
    this.def = def;
    this.id = def.id;
    this.color = new THREE.Color(def.color);
    this.spins = SPINS.has(def.kind);
    this.pos = V(...def.pos);
    this.r = def.radius ?? 0.75;
    this.radius = this.r;
    this.scale = 0.01;
    this.seed = Math.random() * 10;
    this.hover = 0;
    this.active = 0;
    this.alarm = 0;
    this.portal = !!def.enterWorld;

    this.group = new THREE.Group();
    this.group.position.copy(this.pos);
    this.u = {
      uTint: { value: this.color.clone() },
      uPower: { value: 0 },
      uHover: { value: 0 },
      uAlarm: { value: 0 },
      uFade: { value: 1 },
      uTime: { value: 0 },
    };

    const { body, edges } = buildShape(def.kind);
    this.ball = new THREE.Mesh(body, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true,
      vertexShader: /* glsl */`
        attribute vec4 aPart;
        varying vec3 vN, vV; varying vec4 vPart;
        void main(){
          vPart = aPart;
          vec4 p = modelViewMatrix * vec4(position, 1.);
          vN = normalMatrix * normal;
          vV = -p.xyz;
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uTint; uniform float uPower, uHover, uAlarm, uFade, uTime;
        varying vec3 vN, vV; varying vec4 vPart;
        void main(){
          vec3 n = normalize(vN), v = normalize(vV);
          vec3 l1 = normalize(vec3(-.48, .85, .58)), l2 = normalize(vec3(.65, -.35, .45));
          float diff = max(0., dot(n, l1)) * .78 + max(0., dot(n, l2)) * .28 + .22;
          float fres = pow(clamp(1. - max(0., dot(n, v)), 0., 1.), 2.3);
          float spec = pow(max(0., dot(n, normalize(v + l1))), 52.) * (.55 + vPart.w * .45);
          vec3 matCol = mix(vPart.rgb, uTint * vPart.rgb, vPart.w);
          float pulse = .5 + .5 * sin(uTime * 7.);
          matCol = mix(matCol, vec3(1.0, .24, .34), uAlarm * (.45 + .45 * vPart.w) * (.65 + .35 * pulse));
          float glow = vPart.w * (.18 + uPower * .52 + uHover * .55 + uAlarm * .7);
          vec3 c = matCol * diff + matCol * (fres * (.45 + uHover * .55) + glow) + vec3(.92, .97, 1.) * spec;
          gl_FragColor = vec4(c, (.90 + vPart.w * .08) * uFade);
        }`,
    }));
    this.ball.userData.pick = { type: 'node', id: def.id };
    this.ball.renderOrder = 4;
    this.shape = new THREE.Group();
    this.shape.add(this.ball);
    if (edges) {
      this.edge = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: this.color, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending }));
      this.edge.renderOrder = 5;
      this.shape.add(this.edge);
    }

    // Status + Portal Halo Ring around the node
    this.ringU = { uV: { value: 0.25 }, uPortal: { value: this.portal ? 1 : 0 }, uAlarm: { value: 0 }, uHover: { value: 0 }, uFade: this.u.uFade, uC: { value: this.color.clone() }, uTime: this.u.uTime };
    this.ring = new THREE.Mesh(quad, new THREE.ShaderMaterial({
      uniforms: this.ringU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uV, uPortal, uAlarm, uHover, uFade, uTime; uniform vec3 uC; varying vec2 vUv;
        void main(){
          float r = length(vUv), w = fwidth(r);
          float a = fract(atan(vUv.x, vUv.y) / 6.28318 + 1.);
          float track = (1. - smoothstep(0., w * 1.8, abs(r - .84))) * (.12 + uHover * .28);
          float band = 1. - smoothstep(.020, .020 + w, abs(r - .84));
          float arcOn = step(a, clamp(uV, 0., 1.)) * band;
          float dashes = step(.35, fract(a * 12. - uTime * .35)) * (1. - smoothstep(.010, .010 + w, abs(r - .96))) * uPortal * (.42 + uHover * .58);
          float alarmRing = (1. - smoothstep(.024, .024 + w, abs(r - (.88 + .08 * fract(uTime * 1.4))))) * uAlarm * (1. - fract(uTime * 1.4));
          vec3 col = mix(uC, vec3(1.0, .25, .36), uAlarm);
          gl_FragColor = vec4((vec3(.55, .80, .95) * track + col * (arcOn * 1.05 + dashes * 1.15) + vec3(1.0, .24, .32) * alarmRing * 1.8) * uFade, 1.);
        }`,
    }));
    this.ring.renderOrder = 7;

    this.pool = new THREE.Mesh(quad, new THREE.ShaderMaterial({
      uniforms: { ...this.u, uBeam: beamUniform }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 uTint; uniform float uPower, uBeam, uAlarm, uFade, uTime; varying vec2 vUv; void main(){
        float r = length(vUv), w = fwidth(r);
        vec3 col = mix(uTint, vec3(1.0, .22, .32), uAlarm);
        float ring = (1. - smoothstep(.008, .008 + w, abs(r - .30))) + (1. - smoothstep(.004, .004 + w, abs(r - .40))) * step(.25, fract(atan(vUv.x, vUv.y) * 1.2732 + uTime * .14));
        gl_FragColor = vec4((col * (.09 + uPower * .26 + uAlarm * .35) * exp(-r * r * 6.5) * (1. - smoothstep(.65, 1., r)) + col * ring * (uBeam * .65 + uAlarm * .5)) * uFade, 1.); }`,
    }));
    this.pool.rotation.x = -Math.PI / 2;
    this.pool.layers.set(1);

    this.beam = new THREE.Mesh(beamCone, new THREE.ShaderMaterial({
      uniforms: { ...this.u, uBeam: beamUniform }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying float vY; varying vec3 vN, vV; void main(){ vY = position.y; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform vec3 uTint; uniform float uBeam, uAlarm, uFade, uTime; varying float vY; varying vec3 vN, vV; void main(){ float c = abs(dot(normalize(vN), normalize(vV))); vec3 col = mix(uTint, vec3(1.0, .22, .32), uAlarm); gl_FragColor = vec4(col * max(uBeam, uAlarm * .4) * pow(c, 1.5) * (.05 + .22 * pow(1. - vY, 2.)) * (.8 + .2 * sin(vY * 60. - uTime * 5.)) * uFade, 1.); }',
    }));
    this.beam.renderOrder = 3;

    this.group.add(this.shape, this.ring);
  }

  dispose() {
    for (const m of [this.ball, this.ring, this.pool, this.beam, this.edge]) m?.material.dispose();
  }
}

class FiberOverlay {
  constructor() {
    this.group = new THREE.Group();
    this.u = { uTime: { value: 0 }, uCdn: { value: 0 }, uCut: { value: 0 } };
    const tbilisi = toVec(41.7, 44.8), frankfurt = toVec(50.1, 8.7), virginia = toVec(39.0, -77.5);
    const makeArc = (a, b, sea, hex, isFar) => {
      const pts = legLine(a, b, sea, GLOBE_R, 0.14, 48, 0.14);
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 52, 0.032, 8, false);
      const mat = new THREE.ShaderMaterial({
        uniforms: { ...this.u, uColor: { value: new THREE.Color(hex) }, uFar: { value: isFar ? 1 : 0 } },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: /* glsl */`
          uniform float uTime, uCdn, uCut, uFar; uniform vec3 uColor; varying vec2 vUv;
          void main(){
            float dim = mix(1., .18, uFar * uCdn);
            vec3 col = mix(uColor, vec3(1., .32, .2), uFar * uCut);
            float pulse = pow(.5 + .5 * sin(vUv.x * 26. - uTime * 5.), 10.);
            gl_FragColor = vec4(col * (.35 + pulse * 1.4) * dim, 1.);
          }`,
      });
      return new THREE.Mesh(geo, mat);
    };
    this.group.add(
      makeArc(tbilisi, frankfurt, true, '#58eec6', false),
      makeArc(frankfurt, virginia, true, '#4aa3ff', true),
    );
  }
}

export class WorldManager {
  constructor(stage) {
    this.stage = stage;
    this.root = new THREE.Group();
    stage.scene.add(this.root);
    this.nodes = new Map();
    this.beam = { value: 0 };
    this.fade = 1;
    this.hovered = null;
    this.world = null;
    this.tmp = V();

    this.fiber = new FiberOverlay();
    stage.globe.spin.add(this.fiber.group);

    this.pedestalU = { uTime: { value: 0 }, uTint: { value: new THREE.Color('#42acd2') }, uFade: { value: 1 } };
    this.pedestal = new THREE.Mesh(new THREE.RingGeometry(0.4, 6.2, 72).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: this.pedestalU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime, uFade; uniform vec3 uTint; varying vec2 vP;
        void main(){
          float r = length(vP), a = atan(vP.y, vP.x);
          float rings = exp(-pow((fract(r * .45) - .5) * 18., 2.)) * .35;
          float sweep = pow(.5 + .5 * cos(a - uTime * .45), 14.) * .22;
          float outer = exp(-pow((r - 5.95) * 8., 2.)) * .65;
          float fade = smoothstep(.5, 1.4, r) * (1. - smoothstep(5.8, 6.2, r));
          gl_FragColor = vec4(uTint * (rings + sweep + outer) * fade * uFade, 1.);
        }`,
    }));
    this.pedestal.position.y = 0.015;
    this.pedestal.layers.set(1);
    this.root.add(this.pedestal);
  }

  load(world) {
    for (const n of this.nodes.values()) {
      this.root.remove(n.group, n.pool, n.beam);
      n.dispose();
    }
    this.nodes.clear();
    this.world = world;

    const showLaptop = world.id === 'macro' || world.id === 'hardware';
    const showGlobe = world.id === 'macro' || world.id === 'internet' || world.id === 'cloud';
    const showRouter = world.id === 'macro' || world.id === 'internet';
    this.stage.laptop.group.visible = showLaptop;
    this.stage.globe.group.visible = showGlobe;
    this.stage.net.group.visible = showRouter;
    this.fiber.group.visible = showGlobe;
    this.pedestal.visible = !showLaptop;

    if (world.nodes[0]) this.pedestalU.uTint.value.set(world.nodes[0].color);

    if (showGlobe) {
      this.stage.globe.setPlaces([
        { id: 'GE', at: [41.7, 44.8], rate: 5e6 },
        { id: 'DE', at: [50.1, 8.7], rate: 4e6 },
        { id: 'US', at: [39.0, -77.5], rate: 3e6 },
      ], [41.7, 44.8]);
      this.stage.globe.targetLon = 18;
    }

    let idx = 0;
    for (const def of world.nodes) {
      if (def.kind === 'laptop' || def.kind === 'globe' || def.onBoard) continue;
      const n = new ArchNode(def, this.beam);
      n.scale = Math.max(0.01, 0.12 - idx * 0.015);
      idx++;
      this.nodes.set(def.id, n);
      this.root.add(n.group, n.pool, n.beam);
    }
  }

  anchor(nodeId, out = V()) {
    const n = this.nodes.get(nodeId);
    if (n) return out.copy(n.group.position);
    const def = this.world?.nodes.find(x => x.id === nodeId);
    if (!def) return out.set(0, 0.6, 0);
    if (def.kind === 'globe') return out.copy(GLOBE_POS).add(V(0, 0.2, GLOBE_R * 0.92));
    return out.set(...def.pos);
  }

  radiusOf(nodeId) {
    const n = this.nodes.get(nodeId);
    if (n) return n.radius;
    const def = this.world?.nodes.find(x => x.id === nodeId);
    return def?.radius ?? 0.7;
  }

  pickableMeshes() {
    const list = [...this.nodes.values()].map(n => n.ball);
    if (this.stage.globe.group.visible) list.push(...this.stage.globe.pickables);
    if (this.world?.id === 'macro') {
      this.stage.laptop.panel.userData.pick = { type: 'node', id: 'hardware' };
      this.stage.globe.body.userData.pick = { type: 'node', id: 'cloud' };
      this.stage.net.routerHit.userData.pick = { type: 'node', id: 'router-net' };
      list.push(this.stage.laptop.panel, this.stage.globe.body, this.stage.net.routerHit);
    } else if (this.world?.id === 'hardware') {
      this.stage.laptop.panel.userData.pick = { type: 'node', id: 'cpu' };
      list.push(this.stage.laptop.panel);
    } else if (this.world?.id === 'internet') {
      this.stage.globe.body.userData.pick = { type: 'node', id: 'isp-sea' };
      this.stage.net.routerHit.userData.pick = { type: 'node', id: 'home-router' };
      list.push(this.stage.globe.body, this.stage.net.routerHit);
    } else if (this.world?.id === 'cloud') {
      this.stage.globe.body.userData.pick = { type: 'node', id: 'datacenter' };
      list.push(this.stage.globe.body);
    }
    return list;
  }

  update(t, dt, camera, selectedId, sim) {
    this.pedestalU.uTime.value = t;
    this.pedestalU.uFade.value = this.fade;
    this.fiber.u.uTime.value = t;
    const flags = new Set(sim?.whatIf ?? []);
    this.fiber.u.uCdn.value += ((flags.has('cdn') ? 1 : 0) - this.fiber.u.uCdn.value) * Math.min(1, dt * 4);
    this.fiber.u.uCut.value += (((flags.has('cutCable') || flags.has('offline')) ? 1 : 0) - this.fiber.u.uCut.value) * Math.min(1, dt * 4);

    // Light up satellite backup/uplink beam when undersea cable is cut or in Internet/Cloud satellite inspection!
    this.stage.globe.setSatelliteTraffic(flags.has('cutCable') || flags.has('satLink'));

    const k = Math.min(1, dt * 4);
    for (const [id, n] of this.nodes) {
      n.scale += (1 - n.scale) * Math.min(1, dt * 5.2);
      const isHover = this.hovered === id || selectedId === id;
      n.hover += ((isHover ? 1 : 0) - n.hover) * Math.min(1, dt * 9);
      const act = sim?.activeNodes?.[id] ?? 0.12;
      const bad = sim?.errorNodes?.has(id) || sim?.blockedNodes?.has(id) ? 1 : 0;
      n.active += (act - n.active) * k;
      n.alarm += (bad - n.alarm) * Math.min(1, dt * 6);

      n.group.position.copy(n.pos);
      n.group.position.y += Math.sin(t * 0.85 + n.seed) * 0.075;
      const r = n.radius = n.r * n.scale * (1 + n.hover * 0.09 + n.active * 0.05);
      n.shape.scale.setScalar(r);

      this.tmp.copy(camera.position).sub(n.group.position);
      const face = Math.atan2(this.tmp.x, this.tmp.z);
      if (n.def.kind === 'loop') {
        const spinRate = sim?.blockedNodes?.has(id) ? 0.02 : (sim?.playing ? (0.45 + n.active * 1.8) : 0);
        n.shape.rotation.z += dt * spinRate;
        n.shape.rotation.y = face + Math.sin(t * 0.4 + n.seed) * 0.22;
      } else {
        n.shape.rotation.set(n.spins ? 0.14 : 0, n.spins ? t * 0.26 + n.seed : face + Math.sin(t * 0.45 + n.seed) * 0.24, 0);
      }

      n.ring.scale.setScalar(r * 1.72);
      n.ring.quaternion.copy(camera.quaternion);
      n.pool.position.set(n.pos.x, 0.012, n.pos.z);
      n.pool.scale.setScalar(r * 3.2);
      n.beam.visible = this.beam.value > 0.01 || n.alarm > 0.05;
      n.beam.position.set(n.pos.x, 0.02, n.pos.z);
      n.beam.scale.set(r * 0.9, Math.max(0.01, n.group.position.y - r * 0.45), r * 0.9);

      n.u.uTime.value = t;
      n.u.uHover.value = n.hover;
      n.u.uPower.value = n.active;
      n.u.uAlarm.value = n.alarm;
      n.u.uFade.value = this.fade;
      n.ringU.uV.value = 0.2 + n.active * 0.8;
      n.ringU.uAlarm.value = n.alarm;
      n.ringU.uHover.value = n.hover;
      if (n.edge) {
        n.edge.material.color.copy(n.color).lerp(new THREE.Color('#ff3b52'), n.alarm);
        n.edge.material.opacity = (0.28 + n.hover * 0.34 + n.active * 0.18) * this.fade;
      }
    }
  }
}
