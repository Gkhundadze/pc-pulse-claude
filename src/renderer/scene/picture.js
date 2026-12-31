import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const BLOOM = [0.5, 0.62, 0.72];
const VERTEX = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const GRADE = /* glsl */`
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
  vec3 grade(vec3 c){ vec2 q = vUv - .5; float r = dot(q, q);
    c *= 1. - smoothstep(.18, .75, r * 1.25) * .6;
    c += (h(gl_FragCoord.xy) - .5) * .014;                  // dither: no banding in dark gradients
    return c * uIn; }`;

// From the scene to the screen: glow, tones, darker corners.
export class Picture {
  constructor(renderer, scene, camera) {
    this.composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.composer.addPass(new RenderPass(scene, camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), ...BLOOM));
    this.composer.addPass(new OutputPass());
    const grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uIn: { value: 0 } }, vertexShader: VERTEX,
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uIn; varying vec2 vUv; ${GRADE} void main(){ gl_FragColor = vec4(grade(texture2D(tDiffuse, vUv).rgb), 1.); }`,
    });
    this.composer.addPass(grade);
    this.u = grade.uniforms;
  }
  resize(w, h, pr) { this.composer.setPixelRatio(pr); this.composer.setSize(w, h); }
  render(dt) { this.composer.render(dt); }
}

// The glow alone, without laying it over the scene.
class Glow extends UnrealBloomPass {
  constructor() {
    super(new THREE.Vector2(4, 4), ...BLOOM);
    const quad = this._fsQuad, draw = quad.render.bind(quad);
    quad.render = r => { if (quad.material !== this.blendMaterial) draw(r); };
  }
  get texture() { return this.renderTargetsHorizontal[0].texture; }
}

// The same picture for the chip of a Mac. It draws in tiles inside its own fast memory, and what costs most is carrying big
// buffers out and back. So the reflection is drawn before the scene and not in the middle of it, only the scene has smooth
// edges (the glow and the tones need none) in half the bytes, and the last three steps are one.
export class MacPicture {
  constructor(renderer, scene, camera, mirror) {
    Object.assign(this, { renderer, scene, camera, mirror });
    this.target = new THREE.WebGLRenderTarget(4, 4, { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type, internalFormat: 'R11F_G11F_B10F', samples: 4, resolveDepthBuffer: false });
    this.glow = new Glow();
    this.u = { tScene: { value: this.target.texture }, tGlow: { value: this.glow.texture }, toneMappingExposure: { value: 1 }, uTime: { value: 0 }, uIn: { value: 0 } };
    this.last = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: this.u, vertexShader: VERTEX, toneMapped: false, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tScene, tGlow; uniform float uTime, uIn; varying vec2 vUv;
        #include <tonemapping_pars_fragment>
        ${GRADE}
        void main(){ vec3 c = texture2D(tScene, vUv).rgb + texture2D(tGlow, vUv).rgb;
          gl_FragColor = vec4(grade(sRGBTransferOETF(vec4(NeutralToneMapping(c), 1.)).rgb), 1.); }`,
    }));
    this.draw = mirror.mesh.onBeforeRender;
    mirror.mesh.onBeforeRender = () => {};
  }
  resize(w, h, pr) {
    this.target.setSize(Math.floor(w * pr), Math.floor(h * pr));
    this.glow.setSize(this.target.width, this.target.height);
  }
  render() {
    const r = this.renderer, m = this.mirror.mesh;
    this.scene.updateMatrixWorld();
    if (m.visible) this.draw.call(m, r, this.scene, this.camera);
    r.setRenderTarget(this.target);
    r.render(this.scene, this.camera);
    this.glow.render(r, null, this.target);
    this.u.toneMappingExposure.value = r.toneMappingExposure;
    r.setRenderTarget(null);
    this.last.render(r);
  }
}
