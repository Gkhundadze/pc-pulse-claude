import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

export const BEHIND = 1; // layer for things that the floor must not reflect

// Black glass under everything: a soft mirror image that fades with distance.
export class Mirror {
  constructor() {
    this.mesh = new Reflector(new THREE.CircleGeometry(17, 64), {
      textureWidth: 512, textureHeight: 288, clipBias: 0.002, multisample: 0,
      shader: {
        name: 'BlackGlass',
        uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uPower: { value: 0.4 } },
        vertexShader: 'uniform mat4 textureMatrix; varying vec4 vS; varying vec3 vW; void main(){ vS = textureMatrix * vec4(position, 1.); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: /* glsl */`
          uniform sampler2D tDiffuse; uniform float uPower; varying vec4 vS; varying vec3 vW;
          void main(){
            vec2 uv = vS.xy / vS.w; float r = length(vW.xz * vec2(.77, 1.)), blur = .0022 + r * .00012;
            uv += vec2(sin(vW.z * 9. + vW.x * 4.), cos(vW.x * 7.)) * .0006;                    // not perfectly flat
            vec3 c = texture2D(tDiffuse, uv).rgb * .22;
            for (int i = 0; i < 8; i++) { float a = float(i) * 2.399, k = sqrt(float(i) + .6) * .42; c += min(texture2D(tDiffuse, uv + vec2(cos(a), sin(a) * 1.7) * blur * k).rgb, vec3(3.)) * .0975; }
            float slope = 1. - abs(normalize(cameraPosition - vW).y);
            gl_FragColor = vec4(c * uPower * (.30 + .9 * slope * slope) * exp(-r * r * .013), 1.);
          }`,
      },
    });
    const m = this.mesh.material;
    m.transparent = true; m.blending = THREE.AdditiveBlending; m.depthWrite = false;
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.y = -0.03;
    this.mesh.renderOrder = -5;
  }
  resize(w, h) { this.mesh.getRenderTarget().setSize(Math.max(2, Math.round(w / 2)), Math.max(2, Math.round(h / 2))); }
}

// The Galaxy animation: a slowly turning disc of stars around the laptop.
export class Disc {
  constructor(count = 26000) {
    const d = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const r = 0.86 + Math.pow(Math.random(), 1.7) * 2.3, arm = Math.floor(Math.random() * 3) / 3 * Math.PI * 2;
      const loose = (Math.random() + Math.random() + Math.random() - 1.5) * (0.55 + r * 0.25);
      d.set([arm + Math.log(r) * 2.1 + loose, r, (Math.random() + Math.random() - 1) * 0.28 * (0.6 + r * 0.5), Math.random()], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('aStar', new THREE.BufferAttribute(d, 4));
    g.setDrawRange(0, count);
    this.count = count;
    this.u = { uTime: { value: 0 }, uPx: { value: 1000 }, uIn: { value: 0 } };
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`
        attribute vec4 aStar; uniform float uTime, uPx, uIn; varying vec3 vC;
        void main(){ float r = aStar.y * mix(1.7, 1., uIn), s = aStar.w, a = aStar.x + uTime * .025;
          vec4 q = viewMatrix * vec4(cos(a) * r * 4.85, .30 + aStar.z + sin(uTime * .3 + s * 40.) * .03, sin(a) * r * 3.6, 1.);
          gl_Position = projectionMatrix * q;
          float big = .018 + .055 * pow(s, 18.), size = big * uPx / max(.4, -q.z); gl_PointSize = clamp(size, 1.1, 10.);
          vec3 c = mix(vec3(1., .74, .48), vec3(.42, .60, 1.), smoothstep(.95, 1.7, aStar.y)); c = mix(c, vec3(1., .42, .72), step(.93, fract(s * 13.7)) * .8);
          vC = c * uIn * min(1., size / 1.1) * (.35 + .65 * fract(s * 7.7)) * (.7 + .3 * sin(uTime * (1. + s * 3.) + s * 90.)) * smoothstep(3.3, 1.6, aStar.y) * .5; }`,
      fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * exp(-d * d * 4.) * smoothstep(1., .7, d), 1.); }',
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 1;
  }
}
