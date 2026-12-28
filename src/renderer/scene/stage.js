import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLOW, RGB } from '../palette.js';
import { Backdrop } from './backdrop.js';
import { Clouds } from './clouds.js';
import { Fireworks, FlowField, LANE, Pipes } from './flow.js';
import { Globe, GLOBE_POS, GLOBE_R } from './globe.js';
import { BEHIND, Disc, Mirror } from './ground.js';
import { BITS, Laptop, LINES, PARTS } from './laptop.js';
import { D, Pcb, SPOTS, W, Y } from './pcb.js';
import { Network } from './network.js';
import { bezier, loop, MODES, Routes } from './routes.js';
import { Stars } from './stars.js';
import { WorldManager } from './world.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const BASE_FOV = 34;
const RING_TINT = new THREE.Color(0.22, 0.52, 0.80);

// Quintic smootherstep (0 velocity AND 0 acceleration at both ends -> zero camera jerks!)
const smoother = t => t * t * t * (t * (t * 6 - 15) + 10);
const easeIn3 = t => t * t * t;
const easeOut4 = t => 1 - (1 - t) ** 4;

const STYLE = {
  road: { look: V(1, 0, 0), figs: 1, room: 54, shine: 0.58, dust: 0, tail: 1.45, speed: 5.2, ring: 0.24, arm: 0.085, gain: 0.09, grow: 0.96 },
  galaxy: { look: V(0, 1, 0), figs: 0.26, room: 95, shine: 0.62, dust: 44, tail: 2.5, speed: 3.5, ring: 0.42, arm: 0.13, gain: 0.18, grow: 0.86 },
  circuit: { look: V(0, 0, 1), figs: 1, room: 38, shine: 0.34, dust: 0, tail: 2.1, speed: 6.0, ring: 0.36, arm: 0.14, gain: 0.06, grow: 0.82 },
};
const SIZE = { down: 0.105, up: 0.11, read: 0.085, write: 0.09, cpu: 0.17, gpu: 0.105, ram: 0.095, input: 0.085, live: 0.10 };

function arcRoute(mode, a, b) {
  const d = a.distanceTo(b);
  if (mode === 'circuit') {
    const y = 0.07;
    const p1 = V(a.x, y, a.z), p2 = V(b.x, y, b.z);
    const dx = p2.x - p1.x, dz = p2.z - p1.z, m = Math.min(Math.abs(dx), Math.abs(dz)) * 0.5;
    const mid1 = V(p1.x + Math.sign(dx) * m, y, p1.z + Math.sign(dz) * m);
    const mid2 = V(p2.x - Math.sign(dx) * m, y, p2.z - Math.sign(dz) * m);
    return [a.clone(), p1, mid1, mid2, p2, b.clone()];
  }
  const mid = a.clone().lerp(b, 0.5);
  const side = b.clone().sub(a).setY(0).cross(UP);
  if (side.lengthSq() > 1e-4) side.normalize(); else side.set(1, 0, 0);
  const lift = Math.min(3.2, 0.55 + d * (mode === 'galaxy' ? 0.24 : 0.16));
  const bend = mode === 'galaxy' ? Math.min(2.2, d * 0.22) : Math.min(0.7, d * 0.07);
  const c1 = a.clone().lerp(mid, 0.65).addScaledVector(UP, lift).addScaledVector(side, bend);
  const c2 = b.clone().lerp(mid, 0.65).addScaledVector(UP, lift).addScaledVector(side, bend);
  return bezier(a, c1, c2, b, 36);
}

export class Stage {
  constructor(canvas, surface) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: false, stencil: false });
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.06;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, 16 / 9, 0.08, 260);
    this.camera.position.set(0, 12, 31);

    this.clock = 0;
    this.simClock = 0;
    this.pEpoch = 0;
    this.phase = 0;
    this.quality = 1;
    this.intro = 0;
    this.keys = new Set();
    this.inset = { l: 0, r: 0, b: 0, x: 0, y: 0 };
    this.portal = null; // Two-stage zoom-through-clouds transition state

    const c = this.controls = new OrbitControls(this.camera, surface);
    Object.assign(c, { enableDamping: true, dampingFactor: 0.07, rotateSpeed: 0.55, panSpeed: 0.8, zoomSpeed: 0.9, zoomToCursor: true, minDistance: 1.4, maxDistance: 72, maxPolarAngle: 1.64, autoRotateSpeed: 0.45 });
    c.addEventListener('start', () => { if (!this.portal) { this.flight = null; this.free = true; } });

    const pm = new THREE.PMREMGenerator(r);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.scene.add(new THREE.HemisphereLight(0x9fd8ff, 0x0a1220, 0.65));
    for (const [hex, i, p] of [[0xcdeaff, 1.6, [-6, 10, 8]], [0x4fb6e0, 1.5, [3, 6, -10]]]) {
      const l = new THREE.DirectionalLight(hex, i);
      l.position.set(...p);
      this.scene.add(l);
    }

    this.back = new Backdrop();
    this.clouds = new Clouds();
    this.laptop = new Laptop(env);
    this.globe = new Globe();
    this.net = new Network(env);
    this.stars = new Stars();
    this.routes = new Routes();
    this.flow = new FlowField(this.routes);
    this.pipes = new Pipes(this.routes);
    this.fires = new Fireworks();
    this.mirror = new Mirror();
    this.disc = new Disc();
    this.worldMgr = new WorldManager(this);

    this.scene.add(this.back.group, this.clouds.group, this.clouds.veilGroup, this.laptop.group, this.globe.group, this.net.group, this.stars.spinner, this.pipes.mesh, this.flow.group, this.fires.mesh, this.mirror.mesh, this.disc.points);
    for (const o of [this.back.group, this.clouds.group, this.stars.spinner, this.disc.points]) o.traverse(x => x.layers.set(BEHIND));
    this.camera.layers.enable(BEHIND);
    const reflect = this.mirror.mesh.onBeforeRender;
    this.mirror.mesh.onBeforeRender = (...a) => {
      this.mirror.mesh.getReflectionCamera(a[2]).layers.set(0);
      this.flow.u.uPx.value *= 0.5;
      reflect.apply(this.mirror.mesh, a);
      this.flow.u.uPx.value *= 2;
    };

    this.stars.sync(Array.from({ length: 180 }, (_, i) => [100 + i, i % 7 === 0 ? 'V8 Worker' : 'Browser Thread', i % 11 === 0 ? 9 : 0.8]));

    // Motherboard clickable hitboxes
    this.boardHits = [];
    const addHit = (geo, pick) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ visible: false }));
      m.userData.pick = pick;
      this.boardHits.push(m);
      this.laptop.group.add(m);
      return m;
    };
    for (const [id, w, d, h] of [['cpu', 1.8, 1.8, 0.9], ['ram', 2.1, 1.8, 0.45], ['gpu', 1.0, 1.6, 0.45], ['ssd', 2.4, 1.0, 0.45], ['bios', 1.9, 1.0, 0.7]]) {
      const pKey = id === 'ssd' ? 'disk' : id === 'bios' ? 'net' : id;
      addHit(new THREE.BoxGeometry(w, h, d), { type: 'board', id }).position.copy(PARTS[pKey]).setY(0.25 + h / 2);
    }
    for (const [id, [h, of]] of Object.entries(BITS)) {
      const [x, z, w, d] = SPOTS[id];
      const m = addHit(new THREE.BoxGeometry(w, h, d), { type: 'bit', id, of });
      m.position.set(x, Y + h / 2, z);
    }

    this.mode = 'road';
    this.look = V(1, 0, 0);
    this.morph = 1;
    this.chill = false;
    this.world = null;
    this.streamAcc = new Map();

    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.48, 0.62, 0.72));
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uIn: { value: 0 }, uZoomGlow: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse; uniform float uTime, uIn, uZoomGlow; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
        void main(){
          vec2 q = vUv - .5; float r = dot(q, q);
          // Subtle radial optical zoom soften at the edges during portal dive!
          vec2 dir = q * uZoomGlow * .045;
          vec3 c = (texture2D(tDiffuse, vUv).rgb * .55 + texture2D(tDiffuse, vUv - dir).rgb * .28 + texture2D(tDiffuse, vUv - dir * 1.9).rgb * .17);
          c += vec3(.06, .16, .25) * uZoomGlow * smoothstep(.05, .65, r) * .55;
          c *= 1. - smoothstep(.18, .75, r * 1.25) * .54;
          c += (h(gl_FragCoord.xy) - .5) * .013;
          gl_FragColor = vec4(c * uIn, 1.);
        }`,
    });
    this.composer.addPass(this.grade);

    this.ray = new THREE.Raycaster();
    this.tmp = V();
    this.side = V();
    this.tint = new THREE.Color();
  }

  loadEarth(earth) {
    return this.globe.load(earth, Math.min(8, this.renderer.capabilities.getMaxAnisotropy()));
  }

  clearRoutes() {
    for (const k of [...this.routes.rows.keys()]) this.routes.close(k, this.simClock + 100);
    this.routes.old.length = 0;
    this.routes.free = Array.from({ length: 512 }, (_, i) => 511 - i);
    this.routes.rows.clear();
    this.flow.rebase(1e5);
    this.streamAcc.clear();
  }

  syncControlsClean() {
    const c = this.controls;
    const was = c.enableDamping;
    c.enableDamping = false;
    c.update();
    c.enableDamping = was;
  }

  setFov(fov) {
    if (Math.abs(this.camera.fov - fov) < 0.01) return;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    if (this.w && this.h) {
      this.camera.setViewOffset(this.w, this.h, this.inset.x, this.inset.y, this.w, this.h);
      this.flow.u.uPx.value = this.disc.u.uPx.value = this.px * this.camera.projectionMatrix.elements[5] * 0.5;
    }
  }

  // Smooth two-phase zoom-through-clouds transition (eliminates 1-frame scene pop and OrbitControls camera jumps!)
  enterWorld(world, portalFrom = null, opts = {}) {
    const prev = this.world;
    const scale = Math.max(1, 1.66 / (this.camera.aspect || 1.77));
    const destPos = V(...world.camera.pos).multiplyScalar(scale);
    const destAt = V(...world.camera.at);
    this.clouds.setTint(world.nodes[0]?.color ?? '#42acd2');

    // First boot: load immediately and glide smoothly in
    if (!prev) {
      this.world = world;
      this.clearRoutes();
      this.worldMgr.load(world);
      this.camera.position.copy(destPos).multiplyScalar(1.22);
      this.controls.target.copy(destAt);
      this.syncControlsClean();
      this.fly(destPos, destAt, 1.6);
      this.free = false;
      this.sway = 0;
      return;
    }

    // Active dive or ascent transition through the atmospheric cloud veil!
    const isExit = !!opts.isExit;
    const diveTarget = portalFrom ? portalFrom.clone() : this.controls.target.clone();
    if (diveTarget.z < -8) diveTarget.lerp(V(0, 2.2, -5.5), 0.55); // keep Earth dives comfortable
    const dirToCam = this.camera.position.clone().sub(diveTarget);
    if (dirToCam.lengthSq() < 0.1) dirToCam.set(0, 2, 5);
    const diveCamEnd = isExit
      ? this.camera.position.clone().multiplyScalar(1.42).add(V(0, 4.2, 3.5))
      : diveTarget.clone().addScaledVector(dirToCam.normalize(), 2.25);

    this.flight = null;
    this.controls.enabled = false;
    document.body.classList.add('portal-diving');
    this.portal = {
      t: 0,
      dur: isExit ? 1.18 : 1.32,
      split: 0.42,
      swapped: false,
      isExit,
      nextWorld: world,
      p0: this.camera.position.clone(),
      a0: this.controls.target.clone(),
      fov0: this.camera.fov,
      divePos: diveCamEnd,
      diveAt: isExit ? this.controls.target.clone().add(V(0, 1.5, 0)) : diveTarget,
      destPos,
      destAt,
      onSwap: opts.onSwap ?? null,
    };
    this.free = false;
    this.sway = 0;
  }

  resize(w, h) {
    this.w = w; this.h = h;
    const pr = Math.min(window.devicePixelRatio, 1.5) * this.quality * (this.chill ? 0.75 : 1);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.flow.u.uAspect.value = w / h;
    this.px = h * pr;
    this.flow.u.uPx.value = this.disc.u.uPx.value = this.px * this.camera.projectionMatrix.elements[5] * 0.5;
    this.mirror.resize(w * pr, h * pr);
    this.reframe(true);
  }

  setInsets(l, r, b) { Object.assign(this.inset, { l, r, b }); }
  reframe(now) {
    const i = this.inset, x = (i.r - i.l) / 2, y = i.b / 2;
    if (!now && Math.abs(x - i.x) + Math.abs(y - i.y) < 0.3) return;
    const k = now ? 1 : 0.14;
    i.x += (x - i.x) * k; i.y += (y - i.y) * k;
    this.camera.setViewOffset(this.w, this.h, i.x, i.y, this.w, this.h);
  }

  setChill(on) {
    if (on === this.chill) return;
    this.chill = on;
    this.mirror.mesh.visible = !on;
    this.disc.points.geometry.setDrawRange(0, on ? this.disc.count * 0.4 : this.disc.count);
    if (this.w) this.resize(this.w, this.h);
  }

  setMode(mode) {
    if (!MODES.includes(mode) || mode === this.mode) return;
    this.mode = mode;
    for (const r of this.routes.rows.values()) this.routes.freeze(r);
    this.morph = 0;
  }

  // Smooth curved camera flight with quintic smootherstep (avoids straight-line center crashes!)
  fly(pos, at, dur = 1.15) {
    if (this.portal) return;
    const p0 = this.camera.position.clone(), a0 = this.controls.target.clone();
    const mid = p0.clone().lerp(pos, 0.5);
    // Lift the midpoint gently along an arc so long flights sweep gracefully rather than cutting flat
    const chord = p0.distanceTo(pos);
    if (chord > 3) mid.y += Math.min(3.5, chord * 0.12);
    this.flight = { t: 0, dur, p0, pm: mid, p1: pos.clone(), a0, a1: at.clone() };
  }

  home() {
    if (!this.world || this.portal) return;
    this.free = false;
    this.sway = 0;
    const scale = Math.max(1, 1.66 / (this.camera.aspect || 1.77));
    this.fly(V(...this.world.camera.pos).multiplyScalar(scale), V(...this.world.camera.at), 1.15);
  }

  focusNode(nodeId) {
    if (this.portal) return;
    const def = this.world?.nodes.find(n => n.id === nodeId);
    if (!def) return;
    const at = this.worldMgr.anchor(nodeId, V());
    let dir, dist;
    if (def.kind === 'globe') {
      at.copy(GLOBE_POS);
      dir = V(0.12, 0.34, 1);
      dist = GLOBE_R * 3.1;
    } else if (def.kind === 'laptop') {
      at.set(0, 0.8, 0);
      dir = V(0.12, 0.72, 1);
      dist = 9.5;
    } else if (def.onBoard) {
      dir = V(at.x * 0.14, 0.88, 1);
      dist = 5.2;
    } else {
      dir = V(Math.sign(at.x || 1) * 0.32, 0.36, 0.88);
      dist = 5.8 + (def.radius ?? 0.75) * 3.5;
    }
    this.free = true;
    this.fly(at.clone().addScaledVector(dir.normalize(), dist), at, 1.05);
  }

  steer(dt) {
    const c = this.controls, cam = this.camera;

    // 1. Two-Phase Zoom-Through-Clouds Portal Transition!
    if (this.portal) {
      const p = this.portal;
      p.t = Math.min(1, p.t + dt / p.dur);
      const veil = Math.pow(Math.sin(Math.PI * Math.min(1, p.t / (p.split * 2))), 1.35);
      const veilSym = p.t < p.split
        ? easeIn3(p.t / p.split)
        : 1 - easeOut4((p.t - p.split) / (1 - p.split));

      if (p.t < p.split) {
        const u = easeIn3(p.t / p.split);
        cam.position.lerpVectors(p.p0, p.divePos, u);
        c.target.lerpVectors(p.a0, p.diveAt, u);
        this.setFov(THREE.MathUtils.lerp(p.fov0, p.isExit ? 41 : 23.5, u));
        this.worldMgr.fade = 1 - u * 0.85;
      } else {
        if (!p.swapped) {
          p.swapped = true;
          this.world = p.nextWorld;
          this.clearRoutes();
          this.worldMgr.load(p.nextWorld);
          this.fires.burst(V(0, 1.4, 0), new THREE.Color(p.nextWorld.nodes[0]?.color ?? '#42acd2'), this.clock - this.pEpoch, true);
          if (p.onSwap) p.onSwap();
        }
        const rawU = (p.t - p.split) / (1 - p.split);
        const u = easeOut4(rawU);
        const emergeStart = p.isExit
          ? p.destPos.clone().lerp(p.destAt, 0.42).add(V(0, -1.2, 0))
          : p.destPos.clone().lerp(p.destAt, 0.46).add(V(0, 2.2, 0));
        cam.position.lerpVectors(emergeStart, p.destPos, u);
        c.target.lerpVectors(p.destAt.clone().add(V(0, 0.5 * (1 - u), 0)), p.destAt, u);
        this.setFov(THREE.MathUtils.lerp(p.isExit ? 26.5 : 40.5, BASE_FOV, u));
        this.worldMgr.fade = 0.2 + u * 0.8;
      }

      this.grade.uniforms.uZoomGlow.value = veilSym;
      this.clouds.update(this.clock, cam, Math.max(veil * 0.3, veilSym), p.t, p.isExit);
      cam.lookAt(c.target);

      if (p.t >= 1) {
        this.setFov(BASE_FOV);
        this.worldMgr.fade = 1;
        this.grade.uniforms.uZoomGlow.value = 0;
        this.portal = null;
        document.body.classList.remove('portal-diving');
        c.enabled = true;
        this.syncControlsClean();
      }
      cam.updateMatrixWorld();
      return;
    }

    this.grade.uniforms.uZoomGlow.value *= Math.max(0, 1 - dt * 8);
    this.clouds.update(this.clock, cam, 0, 0, false);

    // 2. Smooth Quadratic Bezier Flight (without OrbitControls damping fighting it!)
    if (this.flight) {
      const f = this.flight;
      f.t = Math.min(1, f.t + dt / f.dur);
      const e = smoother(f.t), inv = 1 - e;
      cam.position.set(
        inv * inv * f.p0.x + 2 * inv * e * f.pm.x + e * e * f.p1.x,
        inv * inv * f.p0.y + 2 * inv * e * f.pm.y + e * e * f.p1.y,
        inv * inv * f.p0.z + 2 * inv * e * f.pm.z + e * e * f.p1.z,
      );
      c.target.lerpVectors(f.a0, f.a1, e);
      cam.lookAt(c.target);
      if (f.t === 1) {
        this.flight = null;
        this.syncControlsClean();
      }
      cam.updateMatrixWorld();
      return;
    }

    // 3. Free Orbit / Idle Gentle Sway
    if (!this.free && !c.autoRotate) {
      const was = this.sway ?? 0, angle = t => 0.10 * Math.sin(t * 0.11);
      this.sway = was + dt;
      cam.position.sub(c.target).applyAxisAngle(UP, angle(this.sway) - angle(was)).add(c.target);
    }
    if (this.keys.size) {
      const k = n => (this.keys.has(n) ? 1 : 0), speed = dt * Math.max(2.5, cam.position.distanceTo(c.target) * 0.7);
      const f = this.side.copy(c.target).sub(cam.position).setY(0).normalize(), r = this.tmp.copy(f).cross(UP);
      const move = V().addScaledVector(f, k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown')).addScaledVector(r, k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft')).addScaledVector(UP, k('KeyE') - k('KeyQ'));
      if (move.lengthSq()) { move.multiplyScalar(speed); cam.position.add(move); c.target.add(move); this.flight = null; this.free = true; }
    }
    c.target.clampLength(0, 45);
    c.update(dt);
    if (cam.position.y < 0.25) cam.position.y = 0.25;
    cam.updateMatrixWorld();
  }

  road(key, stamp, make) {
    const r = this.routes.open(key, this.simClock);
    if (!r) return null;
    r.globe = false;
    if (r.stamp !== stamp) {
      const fresh = r.stamp === null;
      r.stamp = stamp;
      this.routes.shape(r, make());
      if (fresh) r.from = null;
      this.routes.write(r, this.bend);
    } else if (this.morph < 1) {
      this.routes.write(r, this.bend);
    }
    return r;
  }

  syncHardwareProps(sim, screenText) {
    if (!this.laptop.group.visible && !this.net.group.visible) return;
    const m = Object.fromEntries(sim.metrics.map(x => [x.id, x.value]));
    const cpu = m.cpu ?? m.main ?? (sim.errorNodes.size ? 92 : 28);
    const ramPct = (m.ram ?? 44) / 100;
    const gpuPct = m.gpu ?? (sim.errorNodes.size ? 72 : 34);
    const netBusy = sim.flows.some(f => f.kind === 'down' || f.kind === 'up' || f.kind === 'live');
    const offline = sim.whatIf.includes('offline');
    const weakNet = sim.whatIf.includes('weakWifi') || sim.whatIf.includes('slow3g');
    const overheat = sim.whatIf.includes('overheat');
    const downB = offline ? 0 : (netBusy ? (weakNet ? 8e4 : 6e6) : 2e4);
    const upB = offline ? 0 : (netBusy ? 2.5e6 : 1e4);
    const diskBusy = !!(sim.activeNodes.memory || sim.activeNodes['ssd-warehouse'] || sim.activeNodes.bios);
    const ramBusy = !!(sim.activeNodes.memory || sim.activeNodes['ram-desk'] || sim.activeNodes.cpu);
    const cores = Array.from({ length: 16 }, (_, i) => Math.max(4, Math.min(100, cpu * (0.65 + 0.55 * Math.sin(this.clock * 1.4 + i * 0.9)))));
    const cpuTemp = overheat ? 96 : Math.round(44 + cpu * 0.42);
    const gpuTemp = overheat ? 92 : Math.round(42 + gpuPct * 0.38);

    // Build context-rich desktop windows for the 3D monitor based on the active world & scenario!
    const screenApps = sim.world.nodes.slice(0, 4).map((n, idx) => ({
      id: n.id,
      title: n.title[document.documentElement.lang || 'ka'],
      sub: sim.step?.title?.[document.documentElement.lang || 'ka'] ?? n.role[document.documentElement.lang || 'ka'],
      color: n.color,
      cpu: Math.round((sim.activeNodes[n.id] ?? 0.2) * cpu),
      fg: sim.step?.focus ? sim.step.focus === n.id : idx === 0,
    }));

    this.laptop.set({
      host: { cpu: sim.world.id === 'hardware' ? 'CPU · 16 Threads' : 'PC Pulse 3D' },
      cpu: { total: cpu, cores, temp: cpuTemp },
      mem: { total: 16 * 2 ** 30, used: ramPct * 16 * 2 ** 30 },
      gpu: { name: 'GPU · 60fps', util: gpuPct, temp: gpuTemp, used: 2.2e9, total: 8e9 },
      temps: { cpu: cpuTemp, gpu: gpuTemp, disk: 39 },
      disk: { read: diskBusy ? 9e7 : 4e5, write: ramBusy ? 4e7 : 1e5, active: diskBusy ? 75 : 10, drives: [{ name: 'C:', total: 512e9, free: 240e9 }] },
      net: { name: 'Wi-Fi', kind: 'wifi', cards: [{ name: 'Wi-Fi', kind: 'wifi', on: !offline, down: downB, up: upB, signal: offline ? 0 : (weakNet ? 34 : 95) }, { name: 'Ethernet', kind: 'cable', on: !weakNet && !offline, down: downB * 0.4, up: upB * 0.4 }] },
      battery: { ac: !sim.whatIf.includes('powerLoss'), pct: sim.whatIf.includes('powerLoss') ? 18 : 92 },
      input: sim.flows.some(f => f.kind === 'input'),
      apps: [{ ramDelta: ramBusy ? 1.5e7 : 0 }],
      screenApps,
    });
    this.laptop.drawScreen(cpu, screenText);
    this.net.set({
      cards: [{ name: 'Wi-Fi', kind: 'wifi', on: !offline, down: downB, up: upB, signal: offline ? 0 : (weakNet ? 34 : 95) }, { name: 'Ethernet', kind: 'cable', on: !weakNet && !offline, down: downB, up: upB }],
    });
  }

  frame(dt, sim, selectedId, screenText) {
    this.clock += dt;
    const simDt = sim.simDt;
    this.simClock += simDt;

    const load = sim.errorNodes.size ? 0.92 : Math.min(1, (sim.metrics[0]?.value ?? 25) / 100);
    this.phase += dt * (0.58 + load * 1.1);
    if (this.simClock - this.pEpoch > 900) {
      this.flow.rebase(this.simClock - this.pEpoch);
      this.pEpoch = this.simClock;
      this.fires.life.array.fill(-1e6);
      this.fires.life.needsUpdate = true;
    }
    const pt = this.simClock - this.pEpoch;

    this.intro = Math.min(1, this.intro + dt / 1.8);
    this.grade.uniforms.uIn.value = Math.min(1, this.intro * 1.6);
    this.grade.uniforms.uTime.value = this.clock % 10;
    this.reframe(false);
    this.steer(dt);

    const b = this.back.u;
    b.uTime.value = this.clock;
    b.uBeat.value = this.phase % 1;
    b.uLoad.value = load;
    b.uWarm.value += ((sim.errorNodes.size ? 1 : 0) - b.uWarm.value) * Math.min(1, dt * 3);

    this.syncHardwareProps(sim, screenText);
    if (this.laptop.group.visible) this.laptop.update(this.clock, dt, this.phase);
    if (this.globe.group.visible) this.globe.update(this.clock, dt, 1, this.camera);
    if (this.net.group.visible) this.net.update(this.clock, dt);
    this.stars.update(this.clock, dt, this.px);
    this.worldMgr.update(this.clock, dt, this.camera, selectedId, sim);

    this.morph = Math.min(1, this.morph + dt / 1.35);
    this.bend = this.morph * this.morph * (3 - 2 * this.morph);
    this.look.lerp(STYLE[this.mode].look, Math.min(1, dt * 3.2));
    this.pipes.u.uLook.value.copy(this.look);
    b.uLook.value.copy(this.look);
    this.disc.u.uIn.value = this.look.y;
    this.disc.points.visible = this.look.y > 0.01;
    this.worldMgr.beam.value = this.look.z;
    this.flow.u.uWall.value = this.look.z;
    this.stars.spinner.visible = this.look.y < 0.9;

    this.drawFlows(dt, simDt, pt, sim, selectedId);

    this.pipes.u.uTime.value = this.simClock;
    this.disc.u.uTime.value = this.clock;
    this.flow.u.uTime.value = pt;
    this.fires.u.uTime.value = this.clock - this.pEpoch;
    this.flow.flush();
    this.composer.render(dt);
  }

  drawFlows(dt, simDt, pt, sim, selectedId) {
    const w = this.world;
    if (!w) return;
    const S = STYLE[this.mode], P = this.pipes, ease = Math.min(1, dt * 3.5), fade = this.worldMgr.fade;
    const activeFlows = new Map();
    for (const f of sim.flows) activeFlows.set(`${f.from}>${f.to}`, f);

    P.begin();

    if (w.id === 'macro' || w.id === 'hardware') {
      const ring = this.road('ring', this.mode, () => loop(this.mode));
      if (ring) P.add(ring.row, S.ring, 0.22 * this.intro * fade, S.speed, RING_TINT, RING_TINT, 0, 1);
    }

    const allEdges = new Map();
    for (const [from, to, kind] of w.links ?? []) allEdges.set(`${from}>${to}`, { from, to, kind, rate: 0, structural: true });
    for (const f of sim.flows) allEdges.set(`${f.from}>${f.to}`, { ...f, structural: false });

    const totalRate = Math.max(1, sim.flows.reduce((s, f) => s + (f.rate ?? 10), 0));
    const budget = Math.min(1, S.room / totalRate);

    for (const [key, e] of allEdges) {
      const a = this.worldMgr.anchor(e.from, V()), b = this.worldMgr.anchor(e.to, V());
      const r = this.road(`e:${w.id}:${key}`, `${this.mode}|${e.from}|${e.to}`, () => arcRoute(this.mode, a, b));
      if (!r) continue;
      const isHot = activeFlows.has(key);
      const isErr = sim.errorNodes.has(e.from) || sim.errorNodes.has(e.to);
      const mine = !selectedId || selectedId === e.from || selectedId === e.to;
      const targetDim = mine ? 1 : 0.20;
      if (Math.abs(r.dim - targetDim) > 0.004) { r.dim += (targetDim - r.dim) * Math.min(1, dt * 6); this.routes.meta(r); }

      const kind = e.kind ?? 'down';
      const baseCol = isErr ? new THREE.Color('#ff3b52') : (RGB[kind] ?? RGB.down);
      const glowCol = isErr ? new THREE.Color(2.2, 0.28, 0.42) : (GLOW[kind] ?? GLOW.down);
      const wantPow = isHot ? (isErr ? 1.0 : 0.82) : 0.14;
      r.power = (r.power ?? 0) + (wantPow - (r.power ?? 0)) * ease;
      const rad = S.arm + r.power * S.gain;
      P.add(r.row, rad, r.power * this.intro * fade, S.speed * (isHot ? 1.15 : 0.45), baseCol, glowCol, 0, 0);

      if (!isHot || simDt <= 0 || fade < 0.4) continue;
      const rate = (e.rate ?? 14) * budget * (this.chill ? 0.55 : 1) * (mine ? 1 : 0.35);
      const acc = (this.streamAcc.get(key) ?? Math.random()) + rate * simDt * S.figs;
      const count = Math.floor(acc);
      this.streamAcc.set(key, acc - count);
      const kLane = LANE[kind] ?? 0;
      const spd = S.speed * (isErr ? 1.25 : 0.95);
      for (let i = 0; i < count; i++) {
        const start = pt + Math.random() * simDt;
        const dur = Math.max(0.65, r.len / (spd * (0.92 + Math.random() * 0.16)));
        const seed = Math.random();
        const sz = (SIZE[kind] ?? 0.09) * (0.88 + Math.random() * 0.32) * S.grow;
        const x = this.mode === 'circuit' ? (kLane - 4) * 0.045 : 0;
        const y = this.mode === 'circuit' ? 0.065 : 0;
        const spread = this.mode === 'galaxy' ? 0.28 : 0.025;
        const emitter = this.flow.kinds[kind] ?? this.flow.kinds.down;
        emitter.spawn(r.row, glowCol, start, dur, sz, seed, x, y, spread, 0);
        this.flow.tails.spawn(r.row, this.tint.copy(glowCol).multiplyScalar(S.shine), start, dur, sz * 0.82, seed, x, y, spread, S.tail);
      }
      if (S.dust) {
        const gKey = `g:${key}`;
        const gAcc = (this.streamAcc.get(gKey) ?? 0) + rate * S.dust * simDt * (this.chill ? 0.45 : 1);
        const gCount = Math.floor(gAcc);
        this.streamAcc.set(gKey, gAcc - gCount);
        for (let i = 0; i < gCount; i++) {
          const ang = Math.random() * 6.2832, d = Math.sqrt(-2 * Math.log(1 - Math.random() * 0.98)) * 0.48;
          this.flow.dust.spawn(r.row, glowCol, pt + Math.random() * simDt, Math.max(0.8, r.len / (spd * 0.85)), 0.024 + 0.048 * Math.random() ** 5, Math.random(), Math.cos(ang) * d, Math.sin(ang) * d, 0.28, Math.random() * 6);
        }
      }
    }
    P.end();
  }

  pick(x, y) {
    this.ray.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.camera);
    const targets = [...this.worldMgr.pickableMeshes()];
    if (this.world?.id === 'hardware' || this.world?.id === 'macro') targets.push(...this.boardHits);
    const hit = this.ray.intersectObjects(targets, false)[0];
    const what = hit?.object.userData.pick;

    if (this.world?.id === 'hardware' || this.world?.id === 'macro') {
      const { origin: o, direction: d } = this.ray.ray, far = (Y - o.y) / d.y;
      if (far > 0 && far < (hit?.distance ?? Infinity)) {
        const bx = o.x + d.x * far, bz = o.z + d.z * far;
        const line = Math.abs(bx) < W / 2 && Math.abs(bz) < D / 2 && Pcb.near(bx, bz);
        if (line) return { type: 'bit', id: `line-${line}`, of: LINES[line] };
      }
    }
    if (!what) return null;
    if (what.type === 'board') {
      if (this.world?.id === 'macro') {
        return { type: 'node', id: (what.id === 'ram' || what.id === 'ssd') ? 'memory' : 'hardware', boardPart: what.id };
      }
      const hwMap = { cpu: 'cpu', gpu: 'gpu', bios: 'bios', ram: 'cpu', ssd: 'bios' };
      return { type: 'node', id: hwMap[what.id] ?? 'cpu', boardPart: what.id };
    }
    return what;
  }

  screen(p) {
    const v = (this.sv ??= V()).copy(p).project(this.camera);
    if (v.z > 1 || Math.abs(v.x) > 1.08 || Math.abs(v.y) > 1.08) return null;
    return [(v.x * 0.5 + 0.5) * this.w, (0.5 - v.y * 0.5) * this.h, this.camera.position.distanceTo(p)];
  }

  pixels(r, at) {
    return r * this.camera.projectionMatrix.elements[5] * this.h * 0.5 / Math.max(0.2, this.camera.position.distanceTo(at));
  }
}
