import * as THREE from 'three';

// Real-time offscreen WebGL2 fragment shader stress workload:
// Evaluates heavy raymarched trig/FBM iterations across a 1024x1024 render target multiple times per frame
// to genuinely load the GPU shader cores while keeping the 3D UI responsive.
export class GpuStress {
  constructor() {
    this.active = false;
    this.intensity = 10; // passes per frame, adaptive so UI stays >= 24fps
    this.opsPerSec = 0;
    this.frames = 0;
    this.startedAt = 0;
    this.rt = null;
    this.scene = null;
    this.cam = null;
    this.mat = null;
  }

  ensure() {
    if (this.rt) return;
    this.rt = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, stencilBuffer: false });
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scene = new THREE.Scene();
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uSeed: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: /* glsl */`
        uniform float uSeed; varying vec2 vUv;
        void main(){
          vec3 p = vec3(vUv * 2. - 1., sin(uSeed * .17));
          vec3 acc = vec3(0.);
          for (int i = 0; i < 96; i++) {
            float fi = float(i) * .13 + uSeed;
            p = vec3(
              sin(p.x * 3.1 + cos(p.y * 2.7 + fi)),
              cos(p.y * 3.3 - sin(p.z * 2.9 - fi)),
              sin(p.z * 2.5 + cos(p.x * 3.7 + fi * .5))
            );
            acc += p * p / (1. + dot(p, p));
          }
          gl_FragColor = vec4(fract(acc), 1.);
        }`,
    });
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat));
  }

  start() {
    this.ensure();
    this.active = true;
    this.intensity = 10;
    this.frames = 0;
    this.startedAt = performance.now();
  }

  stop() {
    this.active = false;
    this.opsPerSec = 0;
  }

  run(renderer, dt) {
    if (!this.active) return;
    this.ensure();
    // Adapt pass count dynamically to keep 3D viewport smooth (target ~26-45 fps under heavy GPU shader stress)
    if (dt < 0.020 && this.intensity < 26) this.intensity++;
    else if (dt > 0.045 && this.intensity > 3) this.intensity -= 2;

    const prevTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(this.rt);
    for (let i = 0; i < this.intensity; i++) {
      this.mat.uniforms.uSeed.value = (performance.now() * 0.001) + i * 1.37;
      renderer.render(this.scene, this.cam);
    }
    renderer.setRenderTarget(prevTarget);
    this.frames++;
    // 1024*1024 pixels * 96 loop steps * ~14 trig/fma ops ≈ 1.4 Gshader-ops per pass
    const gops = (this.intensity * 1.048576 * 96 * 14) / 1000 / Math.max(0.008, dt);
    this.opsPerSec = this.opsPerSec ? this.opsPerSec * 0.85 + gops * 0.15 : gops;
  }
}
