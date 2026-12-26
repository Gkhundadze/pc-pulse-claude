import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLOW, RGB } from '../palette.js';

const W = 6.4, D = 4.3, TOP = 0.34;

// Where each part sits on the board. Streams start and end here.
export const PARTS = {
  cpu: new THREE.Vector3(0, TOP, -0.62),
  ram: new THREE.Vector3(-2.08, TOP, -0.72),
  gpu: new THREE.Vector3(2.02, TOP, -0.72),
  disk: new THREE.Vector3(-1.72, TOP, 1.18),
  net: new THREE.Vector3(1.95, TOP, 1.28),
};
export const NIC = PARTS.net;
export const PORT = new THREE.Vector3(W / 2 + 0.15, 0.2, NIC.z);

function boardTexture() {
  // R = copper trace, G = progress along the trace (so light can travel), B = random phase
  const c = document.createElement('canvas');
  c.width = 1536; c.height = 1032;
  const x = c.getContext('2d');
  x.fillStyle = '#000';
  x.fillRect(0, 0, c.width, c.height);
  const px = v => [(v.x / W + 0.5) * c.width, (v.z / D + 0.5) * c.height];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const trace = (pts, phase, width) => {
    let total = 0;
    const len = pts.slice(1).map((p, i) => { const l = Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]); total += l; return l; });
    let done = 0;
    x.lineWidth = width;
    x.lineCap = 'round';
    for (let i = 1; i < pts.length; i++) {
      const steps = Math.max(1, Math.ceil(len[i - 1] / 9));
      for (let s = 0; s < steps; s++) {
        const f = k => [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
        const a = f(s / steps), b = f((s + 1) / steps);
        x.strokeStyle = `rgb(255 ${Math.round((done + len[i - 1] * s / steps) / total * 255)} ${phase})`;
        x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke();
      }
      done += len[i - 1];
    }
    for (const p of [pts[0], pts.at(-1)]) { x.fillStyle = `rgb(200 0 ${phase})`; x.beginPath(); x.arc(p[0], p[1], width * 1.6, 0, 7); x.fill(); }
  };
  // buses from the processor to every part, bent at 45 degrees like real boards
  const [cx, cy] = px(PARTS.cpu);
  for (const [name, lanes] of [['ram', 9], ['gpu', 9], ['disk', 6], ['net', 5]]) {
    const [tx, ty] = px(PARTS[name]);
    for (let i = 0; i < lanes; i++) {
      const o = (i - (lanes - 1) / 2) * 13;
      if (name === 'ram' || name === 'gpu') {
        const y0 = cy + o, y1 = ty + o * 1.5, mid = (cx + tx) / 2 + o * 0.4 * Math.sign(tx - cx);
        trace([[cx, y0], [mid, y0], [mid + (y1 - y0) * Math.sign(tx - cx), y1], [tx, y1]], Math.floor(rnd() * 255), 3);
      } else {
        const x0 = cx + o + Math.sign(tx - cx) * 60, knee = ty - Math.abs(tx - x0) * 0.35 + o * Math.sign(tx - cx) * -1;
        trace([[x0, cy], [x0, knee - 60], [x0 + Math.sign(tx - cx) * 60, knee], [tx, knee]], Math.floor(rnd() * 255), 3);
      }
    }
  }
  for (let i = 0; i < 80; i++) {
    let p = [40 + rnd() * (c.width - 80), 40 + rnd() * (c.height - 80)];
    const pts = [p];
    for (let k = 0; k < 3; k++) {
      const l = 24 + rnd() * 90, a = Math.floor(rnd() * 8) * Math.PI / 4;
      p = [Math.min(c.width - 30, Math.max(30, p[0] + Math.cos(a) * l)), Math.min(c.height - 30, Math.max(30, p[1] + Math.sin(a) * l))];
      pts.push(p);
    }
    x.globalAlpha = 0.4;
    trace(pts, Math.floor(rnd() * 255), 2);
    x.globalAlpha = 1;
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

export class Laptop {
  constructor(env) {
    this.group = new THREE.Group();
    this.u = { uTime: { value: 0 }, uLoad: { value: 0 }, uBeat: { value: 0 } };
    this.cores = [];
    this.v = { cpu: 0, ram: 0, gpu: 0, disk: 0, rx: 0, tx: 0 };
    this.t = { ...this.v };
    const metal = new THREE.MeshStandardMaterial({ color: 0x3b4656, metalness: 1, roughness: 0.34, envMap: env, envMapIntensity: 0.55 });
    const dark = this.dark = new THREE.MeshStandardMaterial({ color: 0x10161f, metalness: 0.7, roughness: 0.42, envMap: env, envMapIntensity: 0.5 });
    const chip = new THREE.MeshStandardMaterial({ color: 0x0b0f16, metalness: 0.35, roughness: 0.5, envMap: env, envMapIntensity: 0.6 });

    // body: metal tray with the board inside it
    const tray = new THREE.Mesh(new RoundedBoxGeometry(W + 0.3, 0.26, D + 0.3, 5, 0.12), metal);
    tray.position.y = 0.13;
    this.board = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { ...this.u, uMap: { value: boardTexture() } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform sampler2D uMap; uniform float uTime, uLoad; varying vec2 vUv;
        void main(){
          vec3 m = texture2D(uMap, vUv).rgb;
          float r = length((vUv - vec2(.5, .62)) * vec2(1.5, 1.));
          float run = fract(m.g * 1.3 - uTime * (.16 + uLoad * .9) + m.b * 3.);
          float pulse = smoothstep(.86, 1., run) * smoothstep(1., .985, run) * 1.4;
          vec3 c = vec3(.0035, .012, .017) + vec3(.004, .016, .020) * exp(-r * 2.);
          c += m.r * (vec3(.012, .060, .075) + vec3(.16, .72, .80) * pulse * (.35 + uLoad));
          vec2 e = min(vUv, 1. - vUv); c *= smoothstep(0., .02, min(e.x, e.y));
          gl_FragColor = vec4(c, 1.);
        }`,
    }));
    this.board.position.y = 0.265;
    this.group.add(tray, this.board);

    this.buildCpu(chip, metal);
    this.buildRam(chip, dark);
    this.buildGpu(chip, metal, dark);
    this.buildDisk(chip, dark);
    this.buildNet(chip, metal, dark);
    this.buildSmd(chip);
    this.buildScreen(metal, dark);

    // touch pad outline keeps the "laptop" silhouette readable
    const pad = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.2, 0.7).rotateX(-Math.PI / 2)), new THREE.LineBasicMaterial({ color: 0x2b5163, transparent: true, opacity: 0.8 }));
    pad.position.set(0.15, 0.29, 1.6);
    this.group.add(pad);
  }

  buildCpu(chip, metal) {
    const g = new THREE.Group();
    g.position.copy(PARTS.cpu).setY(0.27);
    const base = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.09, 1.7, 3, 0.04), chip);
    base.position.y = 0.045;
    const rim = new THREE.Mesh(new RoundedBoxGeometry(1.44, 0.06, 1.44, 3, 0.03), metal);
    rim.position.y = 0.1;
    g.add(base, rim);
    this.cpu = g;
    this.group.add(g);
  }

  // One column per processor thread: height and brightness are that thread's real load.
  setCoreCount(n) {
    if (this.coreMesh?.count === n) return;
    if (this.coreMesh) { this.cpu.remove(this.coreMesh); this.coreMesh.geometry.dispose(); }
    const cols = Math.ceil(Math.sqrt(n)), size = 1.24 / cols;
    this.grid = { cols, rows: Math.ceil(n / cols), size };
    this.coreMesh = new THREE.InstancedMesh(new RoundedBoxGeometry(size * 0.78, 1, size * 0.78, 2, 0.025).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), n);
    this.coreMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.coreMesh.frustumCulled = false;
    this.coreNow = new Float32Array(n);
    this.cpu.add(this.coreMesh);
  }

  // 16 memory chips light up one after another as memory fills.
  buildRam(chip, dark) {
    const g = new THREE.Group();
    g.position.copy(PARTS.ram).setY(0.27);
    this.ramChips = new THREE.InstancedMesh(new RoundedBoxGeometry(0.19, 0.07, 0.42, 2, 0.02), new THREE.MeshBasicMaterial(), 16);
    const m = new THREE.Matrix4();
    for (let s = 0; s < 2; s++) {
      const z = (s - 0.5) * 0.86;
      const stick = new THREE.Mesh(new RoundedBoxGeometry(2.06, 0.08, 0.72, 2, 0.03), dark);
      stick.position.set(0, 0.06, z);
      g.add(stick);
      const pins = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.02, 0.05), new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 1, roughness: 0.35, envMap: chip.envMap }));
      pins.position.set(0, 0.105, z + 0.32);
      g.add(pins);
      for (let i = 0; i < 8; i++) this.ramChips.setMatrixAt(s * 8 + i, m.makeTranslation(-0.84 + i * 0.24, 0.12, z - 0.04));
    }
    g.add(this.ramChips);
    this.group.add(g);
  }

  buildGpu(chip, metal, dark) {
    const g = new THREE.Group();
    g.position.copy(PARTS.gpu).setY(0.27);
    const card = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.2, 1.6, 3, 0.06), dark);
    card.position.y = 0.1;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 12, 64).rotateX(Math.PI / 2), metal);
    ring.position.y = 0.21;
    this.gpuGlow = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.018, 8, 72).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000 }));
    this.gpuGlow.position.y = 0.215;
    const blade = new THREE.Shape();
    blade.moveTo(0.1, -0.05);
    blade.quadraticCurveTo(0.34, -0.2, 0.57, -0.06);
    blade.quadraticCurveTo(0.5, 0.1, 0.36, 0.06);
    blade.quadraticCurveTo(0.22, 0.02, 0.1, 0.07);
    const bg = new THREE.ShapeGeometry(blade, 8).rotateX(-Math.PI / 2);
    this.fan = new THREE.Group();
    const bm = new THREE.MeshStandardMaterial({ color: 0x5c6b80, metalness: 0.9, roughness: 0.35, side: THREE.DoubleSide, envMap: metal.envMap, envMapIntensity: 0.8 });
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(bg, bm); b.rotation.y = i / 9 * Math.PI * 2; this.fan.add(b); }
    this.fan.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 24), metal));
    this.fan.position.y = 0.225;
    g.add(card, ring, this.gpuGlow, this.fan);
    this.group.add(g);
  }

  buildDisk(chip, dark) {
    const g = new THREE.Group();
    g.position.copy(PARTS.disk).setY(0.27);
    const stick = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.07, 0.72, 2, 0.03), dark);
    stick.position.y = 0.05;
    g.add(stick);
    for (const x of [-0.62, 0.02, 0.62]) { const c = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.08, 0.46, 2, 0.02), chip); c.position.set(x, 0.11, -0.05); g.add(c); }
    this.diskLeds = new THREE.InstancedMesh(new RoundedBoxGeometry(0.15, 0.03, 0.05, 1, 0.01), new THREE.MeshBasicMaterial(), 10);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 10; i++) this.diskLeds.setMatrixAt(i, m.makeTranslation(-0.9 + i * 0.2, 0.1, 0.27));
    g.add(this.diskLeds);
    this.group.add(g);
  }

  // Network card: signal bars, a light for incoming and one for outgoing data, and rings of signal around it.
  buildNet(chip, metal, dark) {
    const g = new THREE.Group();
    g.position.copy(NIC).setY(0.27);
    const plate = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.07, 1.15, 2, 0.03), dark);
    plate.position.y = 0.045;
    const can = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.11, 0.62, 2, 0.03), metal);
    can.position.set(-0.36, 0.12, 0.06);
    g.add(plate, can);
    this.bars = [];
    for (let i = 0; i < 4; i++) {
      const h = 0.14 + i * 0.13;
      const m = new THREE.Mesh(new RoundedBoxGeometry(0.1, h, 0.1, 2, 0.02), new THREE.MeshBasicMaterial());
      m.position.set(0.2 + i * 0.16, 0.08 + h / 2, 0.02);
      g.add(m);
      this.bars.push(m.material.color);
    }
    this.rxtx = ['down', 'up'].map((k, i) => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.05, 0.08, 1, 0.02), new THREE.MeshBasicMaterial());
      m.position.set(0.26 + i * 0.34, 0.1, 0.4);
      g.add(m);
      return m.material.color;
    });
    this.nicU = { uTime: this.u.uTime, uDown: { value: 0 }, uUp: { value: 0 }, uCDown: { value: GLOW.down }, uCUp: { value: GLOW.up } };
    const rings = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: this.nicU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz / 1.8; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime, uDown, uUp; uniform vec3 uCDown, uCUp; varying vec2 vP;
        float ring(float x){ float f = fract(x) - .5; return exp(-f * f * 90.); }
        void main(){ float r = length(vP), fade = smoothstep(.16, .34, r) * (1. - smoothstep(.55, 1., r));
          gl_FragColor = vec4((uCDown * ring(r * 3.2 + uTime * (.5 + uDown)) * uDown + uCUp * ring(r * 3.2 - uTime * (.5 + uUp) + .5) * uUp) * fade * .55, 1.); }`,
    }));
    rings.position.y = 0.24;
    rings.renderOrder = 7;
    g.add(rings);

    // Ethernet socket on the right edge with its two little lights
    const socket = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.2, 0.36, 2, 0.02), dark);
    socket.position.set(PORT.x - NIC.x - 0.06, PORT.y - 0.27 + 0.02, 0);
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.22), new THREE.MeshBasicMaterial({ color: 0x010203 }));
    hole.position.set(PORT.x - NIC.x + 0.115, PORT.y - 0.27, 0);
    g.add(socket, hole);
    this.portLeds = [-0.12, 0.12].map(z => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.06), new THREE.MeshBasicMaterial());
      m.position.set(PORT.x - NIC.x + 0.11, PORT.y - 0.27 + 0.085, z);
      g.add(m);
      return m.material.color;
    });
    this.group.add(g);
  }

  // small soldered parts, only to make the board worth a close look
  buildSmd(chip) {
    const n = 150, m = new THREE.InstancedMesh(new RoundedBoxGeometry(0.075, 0.05, 0.045, 1, 0.01), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.5, roughness: 0.45, envMap: chip.envMap, envMapIntensity: 0.7 }), n);
    const taken = [[PARTS.cpu, 1.0, 1.0], [PARTS.ram, 1.2, 1.0], [PARTS.gpu, 1.15, 0.95], [PARTS.disk, 1.3, 0.5], [NIC, 1.0, 0.7]];
    const o = new THREE.Object3D(), tones = [0xa88a5a, 0x2b3440, 0x6f7c8c, 0x8a5a48];
    let seed = 11, i = 0;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    while (i < n) {
      const x = (rnd() - 0.5) * (W - 0.3), z = (rnd() - 0.5) * (D - 0.3);
      if (taken.some(([p, a, b]) => Math.abs(p.x - x) < a && Math.abs(p.z - z) < b)) continue;
      o.position.set(x, 0.285, z);
      o.rotation.y = rnd() < 0.5 ? 0 : Math.PI / 2;
      o.scale.setScalar(0.8 + rnd() * 0.9);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i++, new THREE.Color(tones[Math.floor(rnd() * tones.length)]));
    }
    this.group.add(m);
  }

  buildScreen(metal, dark) {
    const lid = new THREE.Group();
    lid.position.set(0, 0.22, -D / 2 - 0.08);
    lid.rotation.x = -0.30;
    const H = 3.35;
    const shell = new THREE.Mesh(new RoundedBoxGeometry(W + 0.3, H, 0.12, 5, 0.06), metal);
    shell.position.set(0, H / 2, -0.03);
    const bezel = new THREE.Mesh(new RoundedBoxGeometry(W + 0.18, H - 0.12, 0.04, 3, 0.02), dark);
    bezel.position.set(0, H / 2, 0.035);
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
    this.t.cpu = s.cpu.total / 100;
    this.t.ram = s.mem.used / s.mem.total;
    this.t.gpu = (s.gpu?.util ?? 0) / 100;
    this.t.disk = Math.min(1, s.disk.active / 100 * 0.8 + Math.log10(1 + (s.disk.read + s.disk.write) / 2e5) * 0.18);
    const card = k => s.net.cards.filter(c => c.on).reduce((v, c) => v + c[k], 0), lg = v => Math.min(1, Math.log10(1 + v / 1500) / 3.6);
    this.t.rx = lg(card('down')); this.t.tx = lg(card('up'));
    this.signal = s.net.cards.find(c => c.kind === 'wifi' && c.on)?.signal ?? 0;
    this.lan = s.net.cards.some(c => c.kind === 'cable' && c.on);
  }

  update(t, dt, phase) {
    const v = this.v, k = Math.min(1, dt * 3.5);
    for (const n in v) v[n] += (this.t[n] - v[n]) * k;
    this.u.uTime.value = t;
    this.u.uLoad.value = v.cpu;
    this.screenU.uPhase.value = phase;

    if (this.coreMesh) {
      const { cols, rows, size } = this.grid, m = new THREE.Matrix4(), c = new THREE.Color();
      for (let i = 0; i < this.coreMesh.count; i++) {
        this.coreNow[i] += ((this.cores[i] ?? 0) / 100 - this.coreNow[i]) * Math.min(1, dt * 5);
        const l = this.coreNow[i], h = 0.05 + l * 0.75;
        m.makeScale(1, h, 1).setPosition((i % cols - (cols - 1) / 2) * size, 0.13, (Math.floor(i / cols) - (rows - 1) / 2) * size);
        this.coreMesh.setMatrixAt(i, m);
        this.coreMesh.setColorAt(i, c.setRGB(0.50, 0.17, 0.02).lerp(RGB.cpu, Math.pow(l, 1.2)).multiplyScalar(0.75 + l * 0.6));
      }
      this.coreMesh.instanceMatrix.needsUpdate = true;
      this.coreMesh.instanceColor.needsUpdate = true;
    }
    const c = new THREE.Color();
    for (let i = 0; i < 16; i++) {
      const on = THREE.MathUtils.clamp(v.ram * 16 - i, 0, 1);
      this.ramChips.setColorAt(i, c.copy(RGB.ram).multiplyScalar(0.035 + on * (0.5 + 0.06 * Math.sin(t * 1.6 + i * 0.7))));
    }
    this.ramChips.instanceColor.needsUpdate = true;
    this.fan.rotation.y -= dt * (0.7 + v.gpu * 26);
    this.gpuGlow.material.color.copy(GLOW.gpu).multiplyScalar(0.12 + v.gpu * 0.9);
    for (let i = 0; i < 10; i++) {
      const lit = v.disk * 10 > i ? 0.45 + 0.55 * Math.abs(Math.sin(t * (6 + i * 1.7) + i * 2.1)) : 0.06;
      this.diskLeds.setColorAt(i, c.copy(i % 2 ? RGB.write : RGB.read).multiplyScalar(lit * (i % 2 ? 1.9 : 1.1)));
    }
    this.diskLeds.instanceColor.needsUpdate = true;
    this.bars.forEach((b, i) => b.copy(RGB.down).multiplyScalar(this.signal > i * 25 + 5 ? 0.9 + 0.5 * v.rx * Math.sin(t * 8 - i) : 0.07));
    const blink = (p, f, o) => (p < 0.02 ? 0.06 : 0.3 + 0.9 * Math.max(0, Math.sin(t * (5 + p * f) + o)));
    this.rxtx[0].copy(GLOW.down).multiplyScalar(blink(v.rx, 26, 0));
    this.rxtx[1].copy(GLOW.up).multiplyScalar(blink(v.tx, 26, 2));
    this.nicU.uDown.value = v.rx;
    this.nicU.uUp.value = v.tx;
    this.portLeds[0].setRGB(0.1, 0.95, 0.4).multiplyScalar(this.lan ? 1 : 0.05);
    this.portLeds[1].copy(RGB.cpu).multiplyScalar(this.lan ? blink(Math.max(v.rx, v.tx), 24, 1) : 0.05);
  }
}
