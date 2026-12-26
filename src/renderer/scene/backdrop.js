import * as THREE from 'three';

const NOISE = /* glsl */`
float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
`;

export class Backdrop {
  constructor() {
    this.group = new THREE.Group();
    this.u = { uTime: { value: 0 }, uBeat: { value: 0 }, uLoad: { value: 0 }, uWarm: { value: 0 }, uLook: { value: new THREE.Vector3(1, 0, 0) } };

    const sky = new THREE.Mesh(new THREE.SphereGeometry(80, 32, 20), new THREE.ShaderMaterial({
      uniforms: this.u, side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime, uWarm; uniform vec3 uLook; varying vec3 vP; ${NOISE}
        void main(){
          vec3 p = normalize(vP);
          float n = fbm(p * 2.6 + vec3(uTime * .008, 0., uTime * .005)), m = fbm(p * 5. - n * 1.6 + uTime * .006);
          vec3 c = mix(vec3(.0016, .0030, .0075), vec3(.0036, .0098, .022), smoothstep(-.6, .55, p.y));
          c += vec3(.006, .026, .042) * pow(max(0., n * m * 2.1), 2.2);
          c += mix(vec3(.018, .014, .050), vec3(.07, .022, .010), uWarm) * pow(m, 3.) * smoothstep(-.4, .6, p.y);
          c += (vec3(.10, .028, .11) * pow(m, 2.6) + vec3(.012, .05, .12) * pow(n, 3.)) * smoothstep(-.5, .5, p.y) * uLook.y;
          gl_FragColor = vec4(c, 1.);
        }`,
    }));
    sky.renderOrder = -10;

    // far dust
    const n = 2200, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(46 + Math.random() * 28);
      v.y = Math.abs(v.y) - 9;
      v.toArray(pos, i * 3); seed[i] = Math.random();
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    dg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const dust = new THREE.Points(dg, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float seed; uniform float uTime; varying float vA; void main(){ vA = (.25 + .75 * seed * seed) * (.6 + .4 * sin(uTime * (.3 + seed) + seed * 40.)); vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = 1. + 2.2 * seed * seed * seed; }',
      fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(vec3(1., .80, .62), vec3(.62, .78, 1.), fract(vA * 7.3)) * vA * smoothstep(.5, .1, d) * .55, 1.); }',
    }));

    // floor: fine rings, plus a wave on every heartbeat
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        uniform float uTime, uBeat, uLoad; uniform vec3 uLook; varying vec2 vP; ${NOISE}
        float line(float v, float w){ float f = abs(fract(v - .5) - .5) / fwidth(v); return 1. - smoothstep(w, w + 1., f); }
        void main(){
          vec2 q = vP / vec2(1.3, 1.);
          float r = length(q), a = atan(q.y, q.x);
          float fade = exp(-r * .17) * smoothstep(.5, 3.5, r);
          float rings = line(r * .5, .1) * .5 + line(r * 2.5, .1) * .08;
          float ticks = line(a / 6.28318 * 72., .3) * smoothstep(.13, .0, abs(fract(r * .5) - .06)) * .8;
          float front = uBeat * 13.;
          float wave = exp(-pow((r - front) * 1.3, 2.)) * exp(-front * .16) * (.10 + .9 * uLoad);
          float halo = exp(-r * r * .045) * .06;
          vec3 c = vec3(.10, .30, .42) * (rings + ticks) * fade * .5 * (uLook.x + uLook.y * .12);
          if (uLook.y > .001) {                                             // galaxy: three glowing arms, the star disc turns with them
            vec2 g = vP / vec2(4.85, 3.6); float gr = max(.05, length(g)), ga = atan(g.y, g.x) - uTime * .025;
            float arm = pow(.5 + .5 * cos(3. * (ga - 2.1 * log(gr))), 2.2), cloud = noise(vec3(g * 3.2, uTime * .02)) * .6 + noise(vec3(g * 8., 3.)) * .4;
            vec3 tint = mix(vec3(.62, .30, .16), vec3(.10, .20, .62), smoothstep(.7, 1.6, gr)); tint = mix(tint, vec3(.46, .10, .42), smoothstep(.55, .9, cloud) * .7);
            c += tint * (.12 + arm) * cloud * smoothstep(.55, .95, gr) * exp(-pow(max(0., gr - .9) * 1.15, 2.)) * .26 * uLook.y;
          }
          if (uLook.z > .001) {                                             // circuit: a grid with light running along it
            vec2 k = vP * 1.25; float gx = line(k.x, .06), gz = line(k.y, .06), dots = (1. - smoothstep(.05, .09, length(abs(fract(k - .5) - .5))));
            vec2 id = floor(k + .5);
            float rx = pow(fract(k.x * .07 - uTime * (.05 + .06 * hash(vec3(id.y, 1., 2.))) + hash(vec3(id.y, 5., 1.))), 26.), rz = pow(fract(k.y * .07 + uTime * (.05 + .06 * hash(vec3(id.x, 7., 2.))) + hash(vec3(id.x, 3., 9.))), 26.);
            float gf = exp(-r * .13) * smoothstep(2.2, 4., r);
            c += (vec3(.03, .12, .17) * (gx + gz) + vec3(.10, .34, .42) * dots * .5 + vec3(.15, .75, .85) * (gz * rx + gx * rz) * .55) * gf * uLook.z;
          }
          c += vec3(.20, .62, .80) * wave * (.10 + rings * .9);
          c += vec3(.05, .20, .30) * halo;
          gl_FragColor = vec4(c, 1.);
        }`,
    }));
    floor.position.y = -0.02;
    this.group.add(sky, dust, floor);
  }
}
