import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toVec } from './lines.js'; // Earth-fixed frame: north is +y, the Greenwich meridian faces +z

export const GLOBE_R = 4.2;
export const GLOBE_POS = new THREE.Vector3(0, 3.1, -16.5);
const MAX = 12;
const SAT_RE = /starlink|spacex|viasat|hughes|oneweb|iridium|inmarsat|kuiper|intelsat|eutelsat|ses\b/i;

// Where the Sun is overhead right now, so day and night on this globe are the real ones.
function sunDirection(date) {
  const day = (Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - Date.UTC(date.getUTCFullYear(), 0, 1)) / 864e5;
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60, g = 2 * Math.PI / 365 * (day + (hours - 12) / 24);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)); // minutes
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g);
  return toVec(dec * 180 / Math.PI, -15 * (hours - 12 + eq / 60), 1);
}

// Real synodic lunar phase (0 = new moon, 0.5 = full moon) from J2000 new-moon epoch.
function moonPhase(date) {
  const synodic = 29.530588853 * 864e5;
  const ref = Date.UTC(2000, 0, 6, 18, 14, 0);
  return (((date.getTime() - ref) % synodic) + synodic) / synodic;
}

const stripUv = g => { const f = g.index ? g.toNonIndexed() : g; f.deleteAttribute('uv'); f.computeVertexNormals(); return f; };

// Build a miniature 3D spacecraft: gold MLI foil bus + twin cobalt solar wings + white comms dish + beacon.
function buildSatelliteMesh(pickId) {
  const group = new THREE.Group();
  const bus = new THREE.Mesh(
    mergeGeometries([
      stripUv(new THREE.BoxGeometry(0.18, 0.16, 0.22)),
      stripUv(new THREE.CylinderGeometry(0.035, 0.06, 0.08, 12).rotateX(Math.PI / 2).translate(0, 0, 0.14)),
    ]),
    new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.92, roughness: 0.28 }),
  );
  const wings = new THREE.Mesh(
    mergeGeometries([
      stripUv(new THREE.BoxGeometry(0.68, 0.016, 0.17).translate(-0.46, 0, 0)),
      stripUv(new THREE.BoxGeometry(0.68, 0.016, 0.17).translate(0.46, 0, 0)),
      stripUv(new THREE.BoxGeometry(0.22, 0.022, 0.022)),
    ]),
    new THREE.MeshStandardMaterial({ color: 0x1e56b8, emissive: 0x071a3e, metalness: 0.65, roughness: 0.22 }),
  );
  const dish = new THREE.Mesh(
    stripUv(new THREE.CylinderGeometry(0.095, 0.02, 0.055, 16).rotateX(-Math.PI / 2).translate(0, -0.09, 0.04)),
    new THREE.MeshStandardMaterial({ color: 0xdbe7f2, metalness: 0.4, roughness: 0.35 }),
  );
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0x62f2ff }),
  );
  led.position.set(0, 0.11, 0);

  // Invisible generous hit sphere so clicking an orbiting satellite in 3D is effortless
  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hit.userData.pick = { type: 'space', id: pickId };

  // Subtle nadir scan cone toward Earth
  const coneU = { uPow: { value: 0.16 }, uC: { value: new THREE.Color(0x4fd4ff) } };
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.85, 20, 1, true).translate(0, -0.425, 0),
    new THREE.ShaderMaterial({
      uniforms: coneU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying float vY; void main(){ vY = clamp(-position.y / .85, 0., 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform float uPow; uniform vec3 uC; varying float vY; void main(){ gl_FragColor = vec4(uC * (1. - vY) * (1. - vY) * uPow, 1.); }',
    }),
  );
  cone.rotation.x = Math.PI / 2;

  group.add(bus, wings, dish, led, cone, hit);
  return { group, led, coneU, hit };
}

export function isSatelliteOrg(org) {
  return typeof org === 'string' && SAT_RE.test(org);
}

// The internet, drawn as the Earth — accompanied by its real Sun lighting, lunar phase Moon, and orbital satellites.
export class Globe {
  constructor() {
    this.group = new THREE.Group();
    this.group.position.copy(GLOBE_POS);
    this.spin = new THREE.Group();
    this.group.add(this.spin);
    const black = new THREE.DataTexture(new Uint8Array([4, 8, 14, 255]), 1, 1);
    black.needsUpdate = true;
    this.u = { uTime: { value: 0 }, uSun: { value: sunDirection(new Date()) }, uDay: { value: black }, uNight: { value: black }, uBrc: { value: black }, uReady: { value: 0 } };
    this.ready = false;
    this.sunAt = 0;
    this.lon = 20;
    this.targetLon = 20;
    this.satLinkActive = false;
    this.satLinkSmooth = 0;
    this.homeLatLon = [41.7, 44.8];
    this.pickables = [];

    const geo = new THREE.SphereGeometry(GLOBE_R, 128, 80).rotateY(-Math.PI / 2);
    this.body = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: /* glsl */`
        varying vec2 vUv; varying vec3 vE, vW; varying mat3 vM;
        void main(){ vUv = uv; vE = normalize(position); vM = mat3(modelMatrix); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uDay, uNight, uBrc; uniform vec3 uSun; uniform float uTime, uReady;
        varying vec2 vUv; varying vec3 vE, vW; varying mat3 vM;
        void main(){
          vec3 E = normalize(vE), east = normalize(cross(vec3(0., 1., 0.), E) + vec3(1e-5)), north = cross(E, east);
          vec3 brc = texture2D(uBrc, vUv).rgb;
          vec2 px = vec2(1. / 2048., 1. / 1024.);
          vec2 slope = vec2(texture2D(uBrc, vUv + vec2(px.x, 0.)).r - brc.r, texture2D(uBrc, vUv + vec2(0., px.y)).r - brc.r);
          vec3 N = normalize(E - (east * slope.x + north * slope.y) * 2.6);
          vec2 drift = vec2(uTime * .00022, 0.);
          float cloud = smoothstep(.18, .95, texture2D(uBrc, vUv + drift).b);
          vec2 toSun = vec2(dot(uSun, east), dot(uSun, north));
          float shade = smoothstep(.2, 1., texture2D(uBrc, vUv + drift + toSun * .0035).b) * .55;
          float raw = dot(E, uSun), day = smoothstep(-.10, .22, raw), light = max(0., dot(N, uSun));
          vec3 V = normalize(cameraPosition - vW), Nw = normalize(vM * E), Sw = normalize(vM * uSun);
          float fres = pow(clamp(1. - max(0., dot(Nw, V)), 0., 1.), 3.);

          vec3 ground = texture2D(uDay, vUv).rgb;
          float sea = 1. - smoothstep(.10, .55, brc.g);
          vec3 c = ground * (light * 1.25 + .05) * day * (1. - shade);
          c += ground * vec3(.30, .48, .80) * .115 * (1. - day);
          float spec = pow(max(0., dot(normalize(vM * N), normalize(V + Sw))), 70.) * sea * (1. - cloud);
          c += vec3(1., .86, .62) * spec * .75 * day;
          vec3 lamps = texture2D(uNight, vUv).rgb;
          float glow = dot(lamps, vec3(.5, .4, .1));
          c += glow * glow * mix(vec3(1., .46, .16), vec3(1., .78, .52), smoothstep(.15, .8, glow)) * 5. * (1. - smoothstep(-.12, .10, raw)) * (1. - cloud * .75);
          vec3 cl = mix(vec3(.030, .042, .066), vec3(.86, .90, .96) * (max(0., raw) * .92 + .05), day);
          cl += vec3(.95, .42, .16) * exp(-raw * raw * 90.) * .16;
          c = mix(c, cl, cloud * .88);
          vec3 air = mix(vec3(.05, .13, .30), vec3(.26, .56, 1.), day) + vec3(.9, .34, .10) * exp(-raw * raw * 60.) * .5;
          c = mix(c, air, fres * (.30 + .55 * day)) + air * .012;
          gl_FragColor = vec4(c * uReady + vec3(.004, .010, .018) * (1. - uReady), 1.);
        }`,
    }));
    this.spin.add(this.body);

    const air = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_R * 1.13, 96, 64), new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec3 vN, vW, vE; void main(){ vE = normalize(position); vN = normalize(mat3(modelMatrix) * position); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */`
        varying vec3 vN, vW, vE; uniform vec3 uSun; uniform float uReady;
        void main(){ float f = clamp(-dot(normalize(vN), normalize(cameraPosition - vW)), 0., 1.);
          float raw = dot(normalize(vE), uSun), day = smoothstep(-.35, .45, raw);
          vec3 c = mix(vec3(.030, .085, .21), vec3(.20, .50, 1.05), day) + vec3(.75, .28, .08) * exp(-pow(raw + .08, 2.) * 40.) * .35;
          gl_FragColor = vec4(c * pow(clamp(f * 2.15, 0., 1.), 3.6) * 1.15 * uReady, 1.); }`,
    }));
    this.spin.add(air);

    this.beacons = Array.from({ length: MAX }, () => {
      const u = { uTime: this.u.uTime, uPow: { value: 0 }, uSeed: { value: Math.random() } };
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.ShaderMaterial({
        uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: /* glsl */`
          uniform float uTime, uPow, uSeed; varying vec2 vUv;
          void main(){ float r = length(vUv), t = fract(uTime * .45 + uSeed);
            float ring = exp(-pow((r - t * .9) * 16., 2.)) * (1. - t) * uPow;
            float core = exp(-r * r * 260.) * 2.2 + exp(-r * r * 30.) * .16, halo = exp(-pow((r - .17) * 46., 2.)) * .8;
            gl_FragColor = vec4(vec3(.35, 1.05, 1.25) * ((core + halo) * (.5 + uPow) + ring * .9), 1.); }`,
      }));
      m.visible = false;
      this.spin.add(m);
      return { mesh: m, u, id: null, key: null, pow: 0, target: 0, local: new THREE.Vector3() };
    });

    this.buildCelestial();
  }

  buildCelestial() {
    this.celestial = new THREE.Group();
    this.group.add(this.celestial);

    // 1. Distant Sun + volumetric golden corona billboard aligned with the real astronomical Sun vector
    this.sunU = { uTime: this.u.uTime };
    this.sunSprite = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShaderMaterial({
      uniforms: this.sunU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime; varying vec2 vUv;
        void main(){
          float r = length(vUv), a = atan(vUv.y, vUv.x);
          float rays = .86 + .14 * sin(a * 8. + uTime * .35) * sin(a * 5. - uTime * .22);
          float core = exp(-r * r * 95.) * 1.45;
          float corona = exp(-r * 4.2 * rays) * .52 + exp(-r * 1.9) * .11;
          vec3 col = mix(vec3(1.0, .62, .22), vec3(1.0, .96, .86), smoothstep(.35, .0, r));
          gl_FragColor = vec4(col * (core + corona) * smoothstep(1., .68, r), 1.);
        }`,
    }));
    this.sunSprite.renderOrder = -4;
    const sunHit = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 10), new THREE.MeshBasicMaterial({ visible: false }));
    sunHit.userData.pick = { type: 'space', id: 'sun' };
    this.sunGroup = new THREE.Group();
    this.sunGroup.add(this.sunSprite, sunHit);
    this.celestial.add(this.sunGroup);
    this.pickables.push(sunHit);

    // 2. Procedural 3D Moon with maria, craters, and real-time Sun-lit lunar phase + Earthshine
    this.moonU = { uSunWorld: { value: new THREE.Vector3(1, 0.3, 0.5).normalize() }, uTime: this.u.uTime };
    this.moon = new THREE.Mesh(new THREE.SphereGeometry(0.68, 48, 36), new THREE.ShaderMaterial({
      uniforms: this.moonU,
      vertexShader: /* glsl */`
        varying vec3 vP, vNw, vW;
        void main(){ vP = normalize(position); vNw = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`
        uniform vec3 uSunWorld; varying vec3 vP, vNw, vW;
        float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
          return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
                     mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }
        float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++){ s += a * noise(p); p *= 2.12; a *= .5; } return s; }
        void main(){
          float maria = smoothstep(.38, .66, fbm(vP * 2.7 + 1.4));
          float craters = fbm(vP * 14.0);
          vec3 bumpN = normalize(vNw + (craters - .5) * .28);
          vec3 albedo = mix(vec3(.36, .38, .42), vec3(.68, .70, .73), maria) * (.86 + .28 * craters);
          float lit = max(0., dot(bumpN, normalize(uSunWorld)));
          float earthshine = .045 + .035 * max(0., dot(vNw, normalize(vec3(0., -.2, 1.))));
          vec3 V = normalize(cameraPosition - vW);
          float rim = pow(clamp(1. - max(0., dot(vNw, V)), 0., 1.), 2.6) * lit * .22;
          gl_FragColor = vec4(albedo * (lit * 1.18 + earthshine) + vec3(.75, .84, .95) * rim, 1.);
        }`,
    }));
    this.moon.userData.pick = { type: 'space', id: 'moon' };
    this.celestial.add(this.moon);
    this.pickables.push(this.moon);

    // 3. Orbiting Satellites (3 LEO Starlink-class + 1 MEO GPS/Galileo navigation satellite)
    const specs = [
      { id: 'sat-leo', r: GLOBE_R * 1.20, inc: 0.92, asc: 0.35, speed: 0.19, phase: 0.2 },
      { id: 'sat-leo', r: GLOBE_R * 1.23, inc: -0.84, asc: 2.25, speed: 0.17, phase: 2.3 },
      { id: 'sat-leo', r: GLOBE_R * 1.26, inc: 1.28, asc: 4.10, speed: 0.16, phase: 4.4 },
      { id: 'sat-gps', r: GLOBE_R * 1.50, inc: 0.96, asc: 1.20, speed: 0.085, phase: 1.1 },
    ];
    this.satellites = specs.map((sp, idx) => {
      const plane = new THREE.Group();
      plane.rotation.y = sp.asc;
      plane.rotation.x = sp.inc;
      // Subtle translucent orbital ring
      const ringPts = Array.from({ length: 97 }, (_, i) => {
        const a = (i / 96) * Math.PI * 2;
        return new THREE.Vector3(Math.cos(a) * sp.r, 0, Math.sin(a) * sp.r);
      });
      const track = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(ringPts),
        new THREE.LineBasicMaterial({ color: idx === 3 ? 0x9b8cff : 0x3ea8cf, transparent: true, opacity: idx === 3 ? 0.14 : 0.18, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      const sat = buildSatelliteMesh(sp.id);
      plane.add(track, sat.group);
      this.celestial.add(plane);
      this.pickables.push(sat.hit);
      return { ...sp, plane, ...sat, worldPos: new THREE.Vector3() };
    });

    // 4. Dynamic Ground ↔ LEO Satellite Uplink Beam (lights up when real Starlink/Satellite ASN or Sat demo is active!)
    const segs = 32;
    const beamPos = new Float32Array(segs * 3);
    const beamGeo = new THREE.BufferGeometry();
    beamGeo.setAttribute('position', new THREE.BufferAttribute(beamPos, 3));
    const beamT = new Float32Array(segs);
    for (let i = 0; i < segs; i++) beamT[i] = i / (segs - 1);
    beamGeo.setAttribute('aT', new THREE.BufferAttribute(beamT, 1));
    this.uplinkU = { uTime: this.u.uTime, uOn: { value: 0 } };
    this.uplink = new THREE.Line(beamGeo, new THREE.ShaderMaterial({
      uniforms: this.uplinkU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float aT; varying float vT; void main(){ vT = aT; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime, uOn; varying float vT;
        void main(){
          float upPkt = pow(.5 + .5 * sin(vT * 26. - uTime * 9.), 8.);
          float dnPkt = pow(.5 + .5 * sin(vT * 22. + uTime * 8.), 8.);
          vec3 col = vec3(.25, .95, 1.15) * (.28 + dnPkt * 1.3) + vec3(1.0, .76, .25) * (upPkt * 1.1);
          gl_FragColor = vec4(col * uOn, 1.);
        }`,
    }));
    this.uplink.visible = false;
    this.uplink.frustumCulled = false;
    this.group.add(this.uplink);
  }

  setSatelliteTraffic(active) {
    this.satLinkActive = !!active;
  }

  async load(files, anisotropy) {
    const one = async (bytes, color) => {
      const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/jpeg' }), { imageOrientation: 'flipY' });
      const t = new THREE.Texture(bmp);
      t.flipY = false;
      t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.anisotropy = anisotropy;
      t.onUpdate = () => bmp.close();
      t.needsUpdate = true;
      return t;
    };
    [this.u.uDay.value, this.u.uNight.value, this.u.uBrc.value] = await Promise.all([one(files.day, true), one(files.night, true), one(files.bump_roughness_clouds, false)]);
    this.ready = true;
  }

  setPlaces(list, home) {
    if (home) this.homeLatLon = home;
    const want = new Map(list.map(c => [c.id, c]));
    for (const b of this.beacons) if (b.id && !want.has(b.id)) b.target = -0.5;
    for (const c of list) {
      const b = this.beacons.find(x => x.id === c.id) ?? this.beacons.find(x => !x.id);
      if (!b) continue;
      const key = c.at.join();
      if (b.id !== c.id || b.key !== key) {
        b.id = c.id; b.key = key; b.pow = 0;
        b.local = toVec(c.at[0], c.at[1], GLOBE_R * 1.012);
        b.mesh.position.copy(b.local);
        b.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.local.clone().normalize());
        b.mesh.visible = true;
      }
      b.target = Math.min(1, 0.18 + Math.log10(1 + c.rate / 3000) * 0.32);
    }
    let west = 0, east = 0;
    for (const c of list.slice(0, 6)) { const d = ((c.at[1] - home[1] + 540) % 360) - 180; west = Math.min(west, d); east = Math.max(east, d); }
    this.targetLon = home[1] + Math.max(-60, Math.min(50, (west + east) / 2));
  }

  anchor(id, out) {
    const b = this.beacons.find(x => x.id === id);
    if (!b) return out.set(0, GLOBE_R * 0.55, GLOBE_R * 0.83).add(GLOBE_POS);
    return out.copy(b.local).applyMatrix4(this.spin.matrixWorld);
  }

  update(t, dt, zoom = 1, camera = null) {
    this.u.uTime.value = t;
    if (this.ready) this.u.uReady.value = Math.min(1, this.u.uReady.value + dt / 1.6);
    const now = new Date();
    if (t - this.sunAt > 30) { this.sunAt = t; this.u.uSun.value.copy(sunDirection(now)); }
    const d = ((this.targetLon + Math.sin(t * 0.05) * 10 - this.lon + 540) % 360) - 180;
    if (!this.hold) this.lon += d * Math.min(1, dt * 0.35);
    this.spin.rotation.set(0.50, 0, 0);
    this.spin.rotateY(-this.lon * Math.PI / 180);
    this.spin.updateMatrixWorld();

    // Update real-world Sun corona & Moon lunar phase in space around the Earth
    const sw = (this._sw ??= new THREE.Vector3()).copy(this.u.uSun.value).applyMatrix3(new THREE.Matrix3().setFromMatrix4(this.spin.matrixWorld)).normalize();
    this.moonU.uSunWorld.value.copy(sw);
    // Keep the Sun visible in the upper background sky along its real azimuth
    const sunSky = (this._ss ??= new THREE.Vector3(sw.x, Math.max(0.24, sw.y * 0.5 + 0.32), Math.min(-0.35, sw.z))).set(
      THREE.MathUtils.clamp(sw.x * 18, -18, 18),
      Math.max(4.8, sw.y * 9 + 6.5),
      -13 - Math.abs(sw.z) * 7,
    );
    this.sunGroup.position.copy(sunSky);
    if (camera) this.sunSprite.quaternion.copy(camera.quaternion);

    // Position the Moon according to its real synodic lunar phase + gentle orbital drift
    const phase = moonPhase(now) * Math.PI * 2 + t * 0.004;
    const moonAngle = Math.atan2(sw.z, sw.x) + phase;
    this.moon.position.set(
      Math.cos(moonAngle) * 8.6,
      2.4 + Math.sin(phase * 0.7) * 1.9,
      Math.sin(moonAngle) * 5.4 - 2.2,
    );
    this.moon.rotation.y = -moonAngle + Math.PI * 0.5;

    // Advance orbiting satellites & aim their dishes and nadir scan cones at Earth's center
    for (const [i, s] of this.satellites.entries()) {
      const a = t * s.speed + s.phase;
      s.group.position.set(Math.cos(a) * s.r, 0, Math.sin(a) * s.r);
      s.group.lookAt(GLOBE_POS);
      const blink = 0.35 + 0.65 * Math.max(0, Math.sin(t * 4.5 + i * 1.9));
      s.led.material.color.setRGB(0.3 * blink, 0.9 * blink, 1.0 * blink);
      s.coneU.uPow.value = this.satLinkActive && i === 0 ? 0.42 : 0.13;
    }

    // Smoothly animate live Ground <-> nearest LEO Satellite uplink beam when active
    this.satLinkSmooth += ((this.satLinkActive ? 1 : 0) - this.satLinkSmooth) * Math.min(1, dt * 4);
    this.uplink.visible = this.satLinkSmooth > 0.01;
    if (this.uplink.visible) {
      this.uplinkU.uOn.value = this.satLinkSmooth;
      const homeLocal = toVec(this.homeLatLon[0], this.homeLatLon[1], GLOBE_R * 1.015);
      const homeGroup = homeLocal.applyMatrix4(this.spin.matrixWorld).sub(GLOBE_POS);
      let bestSat = this.satellites[0], bestD = Infinity;
      for (const s of this.satellites.slice(0, 3)) {
        s.group.getWorldPosition(s.worldPos).sub(GLOBE_POS);
        const dist = s.worldPos.distanceToSquared(homeGroup);
        if (dist < bestD) { bestD = dist; bestSat = s; }
      }
      const arr = this.uplink.geometry.attributes.position.array;
      const n = arr.length / 3;
      const mid = homeGroup.clone().lerp(bestSat.worldPos, 0.5).normalize().multiplyScalar(homeGroup.length() * 0.55 + bestSat.worldPos.length() * 0.52);
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), inv = 1 - u;
        arr[i * 3] = inv * inv * homeGroup.x + 2 * inv * u * mid.x + u * u * bestSat.worldPos.x;
        arr[i * 3 + 1] = inv * inv * homeGroup.y + 2 * inv * u * mid.y + u * u * bestSat.worldPos.y;
        arr[i * 3 + 2] = inv * inv * homeGroup.z + 2 * inv * u * mid.z + u * u * bestSat.worldPos.z;
      }
      this.uplink.geometry.attributes.position.needsUpdate = true;
    }

    for (const b of this.beacons) {
      if (!b.id) continue;
      b.pow += (b.target - b.pow) * Math.min(1, dt * 1.8);
      b.u.uPow.value = Math.max(0, b.pow);
      b.mesh.scale.setScalar(0.3 + 0.7 * zoom);
      if (b.pow < -0.3) { b.id = null; b.mesh.visible = false; }
    }
  }
}
