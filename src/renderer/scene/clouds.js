import * as THREE from 'three';

const CLOUD_FRAG = /* glsl */`
  uniform float uTime, uOpacity, uSeed;
  uniform vec3 uTint;
  varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x),
               mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
  }
  float fbm(vec2 p){
    float s = 0., a = .52;
    for (int i = 0; i < 5; i++){ s += a * noise(p); p = p * 2.04 + vec2(3.7, 1.9); a *= .5; }
    return s;
  }
  void main(){
    vec2 p = (vUv - .5) * 2.;
    float ell = length(p * vec2(.82, 1.35));
    float mask = smoothstep(1.0, .18, ell);
    vec2 q = p * 1.65 + vec2(uSeed * 7.3 + uTime * .035, uSeed * 3.1);
    float n = fbm(q + fbm(q * 1.4 - uTime * .02) * .55);
    float body = smoothstep(.32, .82, n * mask * 1.45);
    float hi = smoothstep(.48, .92, fbm(q * 1.8 + vec2(-.2, .35)) * mask * 1.35);
    vec3 base = mix(vec3(.07, .16, .27), uTint, .45 + .55 * hi);
    base += vec3(.38, .72, .92) * hi * .28;
    gl_FragColor = vec4(base, body * uOpacity);
  }
`;

// Sparse, tasteful atmospheric cloud wisps floating high around the horizon +
// a soft camera-passing cloud veil that parts around the lens during zoom transitions!
export class Clouds {
  constructor() {
    this.group = new THREE.Group();
    this.veilGroup = new THREE.Group();
    this.uTime = { value: 0 };
    this.tint = new THREE.Color('#4aa3cf');

    // 1. Just 6 sparse, gentle ambient clouds floating high in the upper sky perimeter (never cluttering the table!)
    const spots = [
      [-13.5, 6.8, -8.5, 11.0, 5.2, 0.14],
      [14.2, 7.4, -7.8, 11.5, 5.4, 0.13],
      [-16.0, 8.2, -18.5, 14.5, 6.4, 0.12],
      [15.8, 8.5, -19.2, 15.0, 6.6, 0.12],
      [-9.2, 9.2, 5.5, 9.5, 4.4, 0.09],
      [10.4, 8.9, 5.2, 9.8, 4.5, 0.09],
    ];
    const plane = new THREE.PlaneGeometry(1, 1);
    this.ambient = spots.map(([x, y, z, w, h, op], i) => {
      const u = {
        uTime: this.uTime,
        uOpacity: { value: op },
        uSeed: { value: i * 1.37 + 0.5 },
        uTint: { value: this.tint },
      };
      const m = new THREE.Mesh(plane, new THREE.ShaderMaterial({
        uniforms: u, transparent: true, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: CLOUD_FRAG,
      }));
      m.position.set(x, y, z);
      m.scale.set(w, h, 1);
      m.renderOrder = 1;
      this.group.add(m);
      return { mesh: m, u, baseX: x, baseY: y, baseZ: z, baseOp: op, seed: i };
    });

    // 2. Portal Zoom-Through Cloud Veil (5 soft layers passing past the camera ONLY during world enter/exit zoom!)
    this.veilPuffs = Array.from({ length: 5 }, (_, i) => {
      const u = {
        uTime: this.uTime,
        uOpacity: { value: 0 },
        uSeed: { value: 11.2 + i * 2.3 },
        uTint: { value: this.tint },
      };
      const m = new THREE.Mesh(plane, new THREE.ShaderMaterial({
        uniforms: u, transparent: true, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: CLOUD_FRAG,
      }));
      m.renderOrder = 12;
      m.visible = false;
      this.veilGroup.add(m);
      const ang = (i / 5) * Math.PI * 2 + 0.4;
      return { mesh: m, u, ox: Math.cos(ang) * 1.45, oy: Math.sin(ang) * 0.85, depth: 2.2 + i * 0.75 };
    });
  }

  setTint(hex) {
    if (hex) this.tint.set(hex).lerp(new THREE.Color('#5fb8dc'), 0.5);
  }

  // veil: 0 (inactive) -> 1 (mid-transition peak inside the clouds), flow: 0..1 progress across transition
  update(t, camera, veil = 0, flow = 0, reverse = false) {
    this.uTime.value = t;
    for (const c of this.ambient) {
      c.mesh.position.x = c.baseX + Math.sin(t * 0.08 + c.seed) * 1.1;
      c.mesh.position.y = c.baseY + Math.cos(t * 0.11 + c.seed * 1.7) * 0.32;
      c.mesh.quaternion.copy(camera.quaternion);
      c.u.uOpacity.value = c.baseOp * (1 + veil * 0.65);
    }

    const on = veil > 0.005;
    this.veilGroup.visible = on;
    if (!on) return;
    this.veilGroup.position.copy(camera.position);
    this.veilGroup.quaternion.copy(camera.quaternion);

    for (const [i, p] of this.veilPuffs.entries()) {
      p.mesh.visible = true;
      const localProgress = ((flow * 1.35 + i * 0.18) % 1);
      const zSlide = reverse
        ? THREE.MathUtils.lerp(-1.4, -6.8, localProgress)
        : THREE.MathUtils.lerp(-6.8, -1.3, localProgress);
      const spread = 1 + (1 - Math.abs(zSlide) / 7) * 0.55;
      p.mesh.position.set(p.ox * spread * (i === 0 ? 0.15 : 1), p.oy * spread * (i === 0 ? 0.15 : 1), zSlide);
      const s = i === 0 ? 7.8 : 5.6;
      p.mesh.scale.set(s, s * 0.64, 1);
      p.u.uOpacity.value = veil * (i === 0 ? 0.72 : 0.48) * Math.sin(Math.PI * Math.min(1, Math.max(0.05, localProgress)));
    }
  }
}
