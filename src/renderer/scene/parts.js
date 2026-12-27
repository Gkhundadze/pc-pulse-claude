import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Building blocks for the parts on the board. Everything that never moves is melted into one mesh per material.
export class Kit {
  constructor(env) {
    const m = (color, metalness, roughness, envMapIntensity = 0.7, more = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, envMap: env, envMapIntensity, ...more });
    this.mat = {
      plastic: m(0x11161e, 0.15, 0.48, 0.75), die: m(0x1a2532, 0.9, 0.16, 1.1), steel: m(0x76828f, 1, 0.42, 0.6), dark: m(0x1a212c, 0.75, 0.42, 0.6), body: m(0x3b4656, 1, 0.34, 0.55),
      gold: m(0xb98a38, 1, 0.34, 0.7), copper: m(0x8a4a28, 1, 0.34, 0.6), ferrite: m(0x343a43, 0.35, 0.72, 0.6), module: m(0x0c2b31, 0.25, 0.5, 0.6), substrate: m(0x10393d, 0.2, 0.45, 0.6),
      ceramic: m(0xb7a184, 0.1, 0.5, 0.6), white: m(0x7f8b95, 0, 0.55, 0.4), rubber: m(0x07090c, 0, 0.8, 0.3), foil: m(0x232b36, 0.65, 0.5, 0.5),
    };
    this.heap = {};
  }
  add(mat, geo, x = 0, y = 0, z = 0, turn = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    if (turn) g.rotateY(turn);
    (this.heap[mat] ??= []).push(g.translate(x, y, z));
  }
  // y is always the bottom of the thing
  box(mat, w, h, d, x, y, z, r = 0, turn = 0) { this.add(mat, r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, turn); }
  can(mat, r, h, x, y, z, n = 24, r2 = r) { this.add(mat, new THREE.CylinderGeometry(r2, r, h, n), x, y + h / 2, z); }
  tube(mat, points, r, flat = 1, n = 48) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => V(...p)), false, 'catmullrom', 0.2), n, r, 10); if (flat !== 1) { const y = points[0][1]; g.translate(0, -y, 0).scale(1, flat, 1).translate(0, y, 0); g.computeVertexNormals(); } this.add(mat, g); }
  screw(x, y, z, r = 0.06) { this.can('steel', r, 0.025, x, y, z, 20, r * 0.86); this.box('rubber', r * 1.1, 0.004, r * 0.22, x, y + 0.0235, z); this.box('rubber', r * 0.22, 0.004, r * 1.1, x, y + 0.0235, z); }
  // a black chip with legs on two or four sides
  chip(x, y, z, w, d, h = 0.055, legs = 0, four = true) {
    this.box('plastic', w, h, d, x, y + 0.008, z, 0.012);
    this.can('rubber', 0.012, 0.002, x - w / 2 + 0.035, y + h + 0.0075, z - d / 2 + 0.035, 12);
    for (let i = 0; i < legs; i++) { const o = (i - (legs - 1) / 2) / legs * 0.94; for (const s of [-1, 1]) { this.box('steel', 0.034, 0.014, d / legs * 0.45, x + s * (w / 2 + 0.012), y, z + o * d); if (four) this.box('steel', w / legs * 0.45, 0.014, 0.034, x + o * w, y, z + s * (d / 2 + 0.012)); } }
  }
  melt(group) {
    for (const [mat, list] of Object.entries(this.heap)) {
      const mesh = new THREE.Mesh(mergeGeometries(list), this.mat[mat]);
      list.length = 0;
      group.add(mesh);
    }
    this.heap = {};
  }

  // The small soldered parts: bodies in their own colours, all with bright metal ends.
  crumbs(list) {
    const TONE = { cap: 0xa98a63, res: 0x15191f, coil: 0x4d565f, tan: 0xd8a23c }, o = new THREE.Object3D(), c = new THREE.Color(), n = list.length;
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 1, 1).translate(0, 0.5, 0), this.mat.ceramic.clone(), n), ends = new THREE.InstancedMesh(mergeGeometries([-1, 1].map(s => new THREE.BoxGeometry(0.2, 1.04, 1.05).translate(s * 0.4, 0.5, 0))), this.mat.steel, n);
    body.material.color.set(0xffffff);
    list.forEach(({ x, y, z, w = 0.06, kind = 'cap', turn = false }, i) => {
      o.position.set(x, y, z); o.rotation.y = turn ? Math.PI / 2 : 0; o.scale.set(w, w * (kind === 'res' ? 0.34 : 0.58), w * 0.52); o.updateMatrix();
      body.setMatrixAt(i, o.matrix); ends.setMatrixAt(i, o.matrix); body.setColorAt(i, c.set(TONE[kind]));
    });
    const g = new THREE.Group();
    g.add(body, ends);
    return g;
  }
}

// Text burnt into a surface or printed on a sticker. It is drawn again when the words change.
export class Print {
  constructor(w, h, { px = 420, color = '#c9d6de', opacity = 0.62, weight = 600, back = null, align = 'center' } = {}) {
    const c = document.createElement('canvas');
    c.width = Math.round(w * px); c.height = Math.round(h * px);
    Object.assign(this, { c, color, weight, back, align, text: null });
    this.tex = new THREE.CanvasTexture(c);
    this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    this.mesh.renderOrder = 2;
  }
  at(x, y, z) { this.mesh.position.set(x, y, z); return this; }
  set(...lines) {
    const key = lines.join('\n');
    if (key === this.text) return this;
    this.text = key;
    const { c } = this, x = c.getContext('2d');
    x.clearRect(0, 0, c.width, c.height);
    if (this.back) { x.fillStyle = this.back; x.beginPath(); x.roundRect(0, 0, c.width, c.height, c.height * 0.08); x.fill(); }
    x.fillStyle = this.color; x.textAlign = this.align; x.textBaseline = 'middle';
    const n = lines.length, room = c.height / n;
    lines.forEach((t, i) => {
      let size = room * (i ? 0.56 : 0.72);
      x.font = `${this.weight} ${size}px FiraGO`;
      size *= Math.min(1, c.width * 0.94 / x.measureText(t).width);
      x.font = `${this.weight} ${size}px FiraGO`;
      x.fillText(t, this.align === 'center' ? c.width / 2 : c.width * 0.04, room * (i + 0.54));
    });
    this.tex.needsUpdate = true;
    return this;
  }
}

// The inside of memory chips, seen through their lids: a grid of cells. Lit cells hold something; a flash is a cell that is being used now.
// chips: [{ x, y, z, w, d, set, i, n, cols, rows }], set: 0 memory, 1 memory of the graphics card, 2 disk
export function cells(chips, colors) {
  const pos = [], uv = [], info = [], grid = [], idx = [];
  chips.forEach(({ x, y, z, w, d, set, i, n, cols, rows }, k) => {
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push(x + (a - 0.5) * w, y, z + (b - 0.5) * d); uv.push(a, b); info.push(set, i, n); grid.push(cols, rows); }
    idx.push(k * 4, k * 4 + 2, k * 4 + 1, k * 4, k * 4 + 3, k * 4 + 2);
  });
  const g = new THREE.BufferGeometry();
  for (const [name, a, s] of [['position', pos, 3], ['uv', uv, 2], ['aInfo', info, 3], ['aGrid', grid, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, s));
  g.setIndex(idx);
  const u = { uTime: { value: 0 }, uFill: { value: [0, 0, 0] }, uGet: { value: [0, 0, 0] }, uPut: { value: [0, 0, 0] }, uLit: { value: colors.lit }, uGetC: { value: colors.get }, uPutC: { value: colors.put } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'attribute vec3 aInfo; attribute vec2 aGrid; varying vec2 vUv, vGrid; varying vec3 vInfo; void main(){ vUv = uv; vGrid = aGrid; vInfo = aInfo; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`
      uniform float uTime, uFill[3], uGet[3], uPut[3]; uniform vec3 uLit[3], uGetC[3], uPutC[3]; varying vec2 vUv, vGrid; varying vec3 vInfo;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main(){ int s = int(vInfo.x + .5); vec2 q = vUv * vGrid, c = floor(q), f = abs(fract(q) - .5);
        vec2 w = fwidth(q); float fine = 1. - smoothstep(.35, .9, max(w.x, w.y));                       // from far away the cells melt into an even glow
        float cell = mix(.62, 1. - smoothstep(.36 - w.x * .5, .40 + w.x * .5, max(f.x, f.y)), fine);
        float at = (vInfo.y + (c.y * vGrid.x + c.x + .5) / (vGrid.x * vGrid.y)) / vInfo.z, lit = step(at, uFill[s]);
        float beat = floor(uTime * 9. + hash(vec3(c, vInfo.y)) * 9.), r = hash(vec3(c + beat * .37, vInfo.y + 3.)), g = step(1. - uGet[s] * .34, r) * lit, p = step(1. - uPut[s] * .34, fract(r * 7.13)) * lit;
        float fade = 1. - fract(uTime * 9. + hash(vec3(c, vInfo.y)) * 9.) * .7;
        vec3 col = uLit[s] * (.035 + lit * (.30 + .10 * hash(vec3(c, 7.)))) + (uGetC[s] * g + uPutC[s] * p) * fade;
        gl_FragColor = vec4(col * cell, cell * .92); }`,
  }));
  mesh.renderOrder = 2;
  return { mesh, u };
}
