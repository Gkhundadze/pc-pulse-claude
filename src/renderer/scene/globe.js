import * as THREE from 'three';
import { toVec } from './lines.js'; // Earth-fixed frame: north is +y, the Greenwich meridian faces +z

export const GLOBE_R = 4.2;
export const GLOBE_POS = new THREE.Vector3(0, 3.1, -16.5);
const MAX = 12;


// Where the Sun is overhead right now, so day and night on this globe are the real ones.
function sunDirection(date) {
  const day = (Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - Date.UTC(date.getUTCFullYear(), 0, 1)) / 864e5;
  const hours = date.getUTCHours() + date.getUTCMinutes() / 60, g = 2 * Math.PI / 365 * (day + (hours - 12) / 24);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)); // minutes
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g);
  return toVec(dec * 180 / Math.PI, -15 * (hours - 12 + eq / 60), 1);
}

// The internet, drawn as the Earth. Beacons are the places this computer is talking to right now.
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
          vec3 N = normalize(E - (east * slope.x + north * slope.y) * 2.6);                // mountains catch the light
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
          c += ground * vec3(.30, .48, .80) * .115 * (1. - day);                            // moonlight keeps the night side readable
          float spec = pow(max(0., dot(normalize(vM * N), normalize(V + Sw))), 70.) * sea * (1. - cloud);
          c += vec3(1., .86, .62) * spec * .75 * day;                                      // the Sun on the ocean
          vec3 lamps = texture2D(uNight, vUv).rgb;
          float glow = dot(lamps, vec3(.5, .4, .1));
          c += glow * glow * mix(vec3(1., .46, .16), vec3(1., .78, .52), smoothstep(.15, .8, glow)) * 5. * (1. - smoothstep(-.12, .10, raw)) * (1. - cloud * .75);
          vec3 cl = mix(vec3(.030, .042, .066), vec3(.86, .90, .96) * (max(0., raw) * .92 + .05), day);
          cl += vec3(.95, .42, .16) * exp(-raw * raw * 90.) * .16;                          // sunset colours the clouds
          c = mix(c, cl, cloud * .88);
          vec3 air = mix(vec3(.05, .13, .30), vec3(.26, .56, 1.), day) + vec3(.9, .34, .10) * exp(-raw * raw * 60.) * .5;
          c = mix(c, air, fres * (.30 + .55 * day)) + air * .012;
          gl_FragColor = vec4(c * uReady + vec3(.004, .010, .018) * (1. - uReady), 1.);
        }`,
    }));
    this.spin.add(this.body);

    // the thin blue line of the atmosphere, brighter on the sunlit side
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
  }

  async load(files, anisotropy) {
    const one = async (bytes, color) => {
      const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/jpeg' }), { imageOrientation: 'flipY' });
      const t = new THREE.Texture(bmp);
      t.flipY = false; // already flipped while decoding
      t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.anisotropy = anisotropy;
      t.onUpdate = () => bmp.close(); // the copy on the graphics card is enough
      t.needsUpdate = true;
      return t;
    };
    [this.u.uDay.value, this.u.uNight.value, this.u.uBrc.value] = await Promise.all([one(files.day, true), one(files.night, true), one(files.bump_roughness_clouds, false)]);
    this.ready = true;
  }

  setPlaces(list, home) {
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
    // turn the busiest side of the world towards the front, but never lose the provider: everything passes there
    let west = 0, east = 0;
    for (const c of list.slice(0, 6)) { const d = ((c.at[1] - home[1] + 540) % 360) - 180; west = Math.min(west, d); east = Math.max(east, d); }
    this.targetLon = home[1] + Math.max(-60, Math.min(50, (west + east) / 2));
  }

  // world position of a beacon (or of the globe's front when there is none)
  anchor(id, out) {
    const b = this.beacons.find(x => x.id === id);
    if (!b) return out.set(0, GLOBE_R * 0.55, GLOBE_R * 0.83).add(GLOBE_POS);
    return out.copy(b.local).applyMatrix4(this.spin.matrixWorld);
  }

  update(t, dt, zoom = 1) {
    this.u.uTime.value = t;
    if (this.ready) this.u.uReady.value = Math.min(1, this.u.uReady.value + dt / 1.6);
    if (t - this.sunAt > 30) { this.sunAt = t; this.u.uSun.value.copy(sunDirection(new Date())); }
    const d = ((this.targetLon + Math.sin(t * 0.05) * 10 - this.lon + 540) % 360) - 180;
    if (!this.hold) this.lon += d * Math.min(1, dt * 0.35); // stands still while somebody looks at it from close by
    this.spin.rotation.set(0.50, 0, 0); // lean the northern half, where most servers are, towards the viewer
    this.spin.rotateY(-this.lon * Math.PI / 180);
    this.spin.updateMatrixWorld();
    for (const b of this.beacons) {
      if (!b.id) continue;
      b.pow += (b.target - b.pow) * Math.min(1, dt * 1.8);
      b.u.uPow.value = Math.max(0, b.pow);
      b.mesh.scale.setScalar(0.3 + 0.7 * zoom);
      if (b.pow < -0.3) { b.id = null; b.mesh.visible = false; }
    }
  }
}
