import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLOW, RGB } from '../palette.js';
import { NIC, PORT } from './laptop.js';

export const ROUTER = new THREE.Vector3(4.9, 0, -3.9);
const ANTENNA = new THREE.Vector3(4.9, 1.2, -3.9);
const CARD = new THREE.Vector3();
const lg = (v, base, span) => Math.min(1, Math.log10(1 + v / base) / span);

// Router, Ethernet cable and Wi-Fi waves: the road between the internet and the network card.
export class Network {
  constructor(env) {
    CARD.set(NIC.x, 0.75, NIC.z);
    this.group = new THREE.Group();
    this.u = { uTime: { value: 0 } };
    this.wifi = { on: 0, down: 0, up: 0, signal: 0 };
    this.cable = { on: 0, down: 0, up: 0, present: 0 };
    this.target = { wifi: { ...this.wifi }, cable: { ...this.cable } };
    this.buildRouter(env);
    this.buildCable(env);
    this.buildWaves();
  }

  buildRouter(env) {
    const g = this.router = new THREE.Group();
    g.position.copy(ROUTER);
    g.rotation.y = -0.4;
    g.scale.setScalar(0.88);
    const shell = new THREE.MeshStandardMaterial({ color: 0x1b2430, metalness: 0.4, roughness: 0.38, envMap: env, envMapIntensity: 0.9 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x566579, metalness: 1, roughness: 0.3, envMap: env, envMapIntensity: 0.8 });
    const box = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.32, 1.25, 4, 0.13), shell);
    box.position.y = 0.24;
    const lip = new THREE.Mesh(new RoundedBoxGeometry(2.14, 0.05, 1.29, 2, 0.02), trim);
    lip.position.y = 0.2;
    g.add(box, lip);
    this.masts = [];
    for (const [x, tilt] of [[-0.85, 0.22], [0, 0], [0.85, -0.22]]) {
      const m = new THREE.Group();
      m.position.set(x, 0.3, -0.5);
      m.rotation.z = tilt;
      const rod = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 1.25, 6, 14), shell);
      rod.position.y = 0.72;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 12), new THREE.MeshBasicMaterial());
      tip.position.y = 1.42;
      m.add(rod, tip);
      g.add(m);
      this.masts.push(tip);
    }
    this.leds = [];
    for (let i = 0; i < 4; i++) {
      const l = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.045, 0.03, 1, 0.012), new THREE.MeshBasicMaterial());
      l.position.set(-0.42 + i * 0.28, 0.27, 0.635);
      g.add(l);
      this.leds.push(l.material.color);
    }
    this.group.add(g);
    this.routerHit = box;
  }

  buildCable(env) {
    // the same curve is used by the shader and by the particles that run inside it
    const left = this.left = PORT.x < 0, s = left ? -1 : 1; // on a Mac the socket is on the left, with an adapter in it, and the cable runs behind the screen
    this.path = [new THREE.Vector3(), ...(left ? [[-8.4, 0.02, -1.2], [-3.4, 0.05, -8.6]] : [[6.4, 0.02, 1.9], [7.0, 0.05, -2.6]]).map(p => new THREE.Vector3(...p)), new THREE.Vector3(5.75, 0.2, -4.35)];
    this.plugged = new THREE.Vector3(PORT.x + (left ? -0.62 : 0.10), PORT.y - 0.005, PORT.z); // its front sits inside the socket
    this.loose = new THREE.Vector3(PORT.x + s * 1.15, 0.07, PORT.z + 0.75);
    this.path[0].copy(this.loose);
    const seg = 140, ring = 12, pos = [], idx = [];
    for (let i = 0; i <= seg; i++) for (let j = 0; j <= ring; j++) pos.push(i / seg, j / ring * Math.PI * 2, 0);
    for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) { const a = i * (ring + 1) + j, b = a + ring + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    this.cu = { uTime: this.u.uTime, uP: { value: this.path }, uOn: { value: 0 }, uDown: { value: 0 }, uUp: { value: 0 }, uCDown: { value: GLOW.down }, uCUp: { value: GLOW.up } };
    const tube = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: this.cu, side: THREE.DoubleSide,
      vertexShader: /* glsl */`
        uniform vec3 uP[4]; varying vec3 vN, vW; varying float vT, vA;
        vec3 bez(float t){ float u=1.-t; return uP[0]*u*u*u + uP[1]*3.*u*u*t + uP[2]*3.*u*t*t + uP[3]*t*t*t; }
        void main(){ float t = position.x, a = position.y;
          vec3 p = bez(t), d = normalize(bez(t + .004) - bez(t - .004)), s = normalize(cross(d, vec3(0., 1., 0.))), n = cross(s, d);
          vN = s * cos(a) + n * sin(a); vT = t; vA = a;
          vec4 w = vec4(p + vN * .062, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`
        uniform float uTime, uOn, uDown, uUp; uniform vec3 uCDown, uCUp; varying vec3 vN, vW; varying float vT, vA;
        // short packets of light; more of them light up as traffic grows
        float packets(float x, float power, float seed){ float id = floor(x), f = fract(x);
          float r = fract(sin(id * 91.7 + seed) * 4373.5); return step(r, .06 + power * .9) * smoothstep(.0, .25, f) * (1. - smoothstep(.45, .7, f)); }
        void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
          float l = max(0., dot(n, normalize(vec3(-.4, .8, .45)))), f = pow(clamp(1. - max(0., dot(n, v)), 0., 1.), 2.);
          float s = pow(max(0., dot(n, normalize(v + normalize(vec3(-.4, .8, .45))))), 30.);
          vec3 c = mix(vec3(.030, .040, .052), vec3(.040, .085, .12), uOn) * (.4 + l) + vec3(.10, .18, .24) * (f * .5 + s * .6);
          float side = smoothstep(-.35, .35, sin(vA));                                     // two lanes: top is incoming, bottom outgoing
          c += uCDown * packets(vT * 46. + uTime * 9., uDown, 1.) * uOn * mix(.25, 1., side) * step(.001, uDown);
          c += uCUp * packets(vT * 46. - uTime * 9. + 20., uUp, 7.) * uOn * mix(.9, .25, side) * step(.001, uUp);
          gl_FragColor = vec4(c, 1.); }`,
    }));
    tube.frustumCulled = false;
    this.cableMesh = tube;

    // clear RJ45 plug on the end
    const plug = this.plug = new THREE.Group();
    const clear = new THREE.MeshStandardMaterial({ color: 0x9fc4d6, metalness: 0.2, roughness: 0.15, transparent: true, opacity: 0.55, envMap: env, envMapIntensity: 0.5 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.17, 0.22, 2, 0.025), clear);
    const boot = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.15, 0.17, 2, 0.05), new THREE.MeshStandardMaterial({ color: 0x24465a, roughness: 0.6 }));
    boot.position.x = 0.22;
    plug.add(body, boot);
    for (let i = 0; i < 8; i++) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.014), new THREE.MeshStandardMaterial({ color: 0xd9b23a, metalness: 1, roughness: 0.3, envMap: env }));
      w.position.set(-0.1, 0.08, -0.08 + i * 0.023);
      plug.add(w);
    }
    this.group.add(tube, plug);
    if (left) { // USB-C to Ethernet
      this.adapter = new THREE.Group();
      const white = new THREE.MeshStandardMaterial({ color: 0xb9c0c6, roughness: 0.45, envMap: env, envMapIntensity: 0.6 }), box = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.17, 0.27, 3, 0.04), white), stem = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.07, 0.17, 2, 0.02), white);
      box.position.x = -0.30; stem.position.x = -0.04;
      this.adapter.add(box, stem);
      this.group.add(this.adapter);
    }
  }

  // Wave fronts: pieces of a sphere that grow out of the sender. Blue comes to the card, orange leaves it.
  buildWaves() {
    this.waves = [];
    const cap = new THREE.SphereGeometry(1, 48, 14, 0, Math.PI * 2, 0, 0.30);
    const up = new THREE.Vector3(0, 1, 0);
    for (const [kind, from, to] of [['down', ANTENNA, CARD], ['up', CARD, ANTENNA]]) {
      const dir = to.clone().sub(from), len = dir.length(), q = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize());
      for (let i = 0; i < 6; i++) {
        const u = { uA: { value: 0 }, uC: { value: GLOW[kind] } };
        const m = new THREE.Mesh(cap, new THREE.ShaderMaterial({
          uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
          vertexShader: 'varying float vR; void main(){ vR = clamp(length(position.xz) / sin(.30), 0., 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          fragmentShader: 'uniform float uA; uniform vec3 uC; varying float vR; void main(){ float rim = exp(-pow((vR - .93) * 22., 2.)), in2 = exp(-pow((vR - .55) * 26., 2.)) * .35; gl_FragColor = vec4(uC * (rim + in2 + (1. - vR) * .05) * uA, 1.); }',
        }));
        m.position.copy(from);
        m.quaternion.copy(q);
        m.renderOrder = 8;
        this.group.add(m);
        this.waves.push({ m, u, kind, len, offset: i / 6 });
      }
    }
    this.phase = 0;
  }

  set(net) {
    const w = net.cards.find(c => c.kind === 'wifi' && c.on), c = net.cards.filter(x => x.kind === 'cable').sort((a, b) => b.on - a.on)[0];
    this.target.wifi = { on: w ? 1 : 0, down: w ? lg(w.down, 1500, 3.6) : 0, up: w ? lg(w.up, 1500, 3.6) : 0, signal: (w?.signal ?? 0) / 100 };
    this.target.cable = { on: c?.on ? 1 : 0, down: c?.on ? lg(c.down, 1500, 3.8) : 0, up: c?.on ? lg(c.up, 1500, 3.8) : 0, present: c ? 1 : 0 };
  }

  update(t, dt) {
    this.u.uTime.value = t;
    const k = Math.min(1, dt * 3);
    for (const n of ['wifi', 'cable']) for (const p in this[n]) this[n][p] += (this.target[n][p] - this[n][p]) * k;
    const w = this.wifi, c = this.cable;

    this.cu.uOn.value = c.on; this.cu.uDown.value = c.down; this.cu.uUp.value = c.up;
    this.path[0].lerpVectors(this.loose, this.plugged, THREE.MathUtils.smoothstep(c.on, 0, 1));
    this.plug.position.copy(this.path[0]);
    this.plug.rotation.y = THREE.MathUtils.lerp(-0.35, 0, c.on) + (this.left ? Math.PI : 0);
    if (this.adapter) { this.adapter.position.set(PORT.x, PORT.y - 0.1, this.plugged.z); this.adapter.visible = c.present > 0.5; }
    this.cableMesh.visible = this.plug.visible = c.present > 0.5;

    this.phase += dt * (0.22 + 0.2 * Math.max(w.down, w.up));
    for (const v of this.waves) {
      const f = (this.phase + v.offset) % 1, power = w[v.kind];
      const lit = f * 6 % 6; // quiet network: only the odd wave; busy network: all of them
      const share = THREE.MathUtils.clamp(power * 7 - v.offset * 6 + 0.55, 0, 1);
      v.m.visible = w.on > 0.02 && share > 0.02;
      v.m.scale.setScalar(0.25 + f * (v.len - 0.35));
      v.u.uA.value = w.on * share * Math.sin(Math.PI * Math.min(1, f * 1.02)) * (0.10 + power * 0.34) * (lit >= 0 ? 1 : 0); // quiet, so that the lines of the programs stay in front
    }
    const blink = (rate, s) => 0.35 + 0.65 * Math.max(0, Math.sin(t * (4 + rate * 26) + s)) * Math.min(1, 0.25 + rate);
    this.leds[0].setRGB(0.1, 0.9, 0.35);
    this.leds[1].copy(RGB.down).multiplyScalar(0.12 + blink(Math.max(w.down, c.down), 0) * 1.6);
    this.leds[2].copy(RGB.up).multiplyScalar(0.12 + blink(Math.max(w.up, c.up), 2) * 1.3);
    this.leds[3].copy(RGB.cpu).multiplyScalar(c.on * blink(Math.max(c.down, c.up), 1) + 0.04);
    for (const m of this.masts) m.material.color.copy(RGB.down).multiplyScalar(0.1 + w.on * (0.5 + 1.6 * Math.max(w.down, w.up) * (0.6 + 0.4 * Math.sin(t * 9))));
  }
}
export { ANTENNA, CARD };
