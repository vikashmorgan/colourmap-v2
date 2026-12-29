/**
 * The sand you throw in a blade fight (docs/specs/drive-blade.md, "Sand"): it runs out all round you, or
 * goes out of the hand into their eyes and hangs about their heads. Asked 2026-12-29: "one controls the
 * sand … a pulse as we had … or one that gets them like confused because they have sand in their eyes".
 * One draw of soft grains; no light of its own.
 */

import * as THREE from 'three';

interface Grain {
  p: THREE.Vector3;
  v: THREE.Vector3;
  age: number;
  life: number;
  size: number;
  /** A puff hangs and spreads; a grain flies and falls. */
  puff: boolean;
  shade: number;
  /** Which puff it is, 0..1: no two are torn the same. */
  seed: number;
}

const VERT = `
attribute vec4 aLook; varying vec4 vLook; uniform float uH;
void main(){
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  vLook = aLook;
  gl_Position = projectionMatrix * p;
  gl_PointSize = min(aLook.x * uH * projectionMatrix[1][1] / max(0.4, -p.z), uH * (aLook.w < 0.5 ? 0.008 : 0.4));
}`;
/**
 * Lit from above: the top of each puff in the light, its foot in shade. A puff is torn and grainy, like
 * sand on the wind and not like smoke; above 1, the last number says which puff it is.
 */
const FRAG = `
uniform vec3 uC; varying vec4 vLook;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main(){
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r = dot(q, q);
  if (r > 1.0) discard;
  float a, k;
  if (vLook.w < 0.5) {
    a = 1.0 - smoothstep(0.5, 1.0, r);
    k = 1.25;
  } else {
    vec2 s = q * 2.3 + fract(vLook.w) * 91.0;
    float n = noise(s) * 0.6 + noise(s * 2.7) * 0.4;
    float grain = hash(floor(gl_FragCoord.xy * 0.5) + floor(fract(vLook.w) * 57.0));
    a = pow(1.0 - r, 1.2) * smoothstep(0.24, 0.72, n + 0.2 - r * 0.2);
    a *= 0.62 + 0.75 * step(0.62, grain);
    k = 0.72 - q.y * 0.36 + (n - 0.5) * 0.7;
  }
  gl_FragColor = vec4(uC * vLook.z * k, min(1.0, a * vLook.y));
  #include <colorspace_fragment>
}`;

export class Sand {
  readonly points: THREE.Points;
  private all: Grain[] = [];
  private pos: THREE.BufferAttribute;
  private look: THREE.BufferAttribute;
  private mat: THREE.ShaderMaterial;

  constructor(
    readonly most: number,
    /** How bright the place is: sand shows by the light that falls on it. */
    light = 1,
    private rand: () => number = Math.random,
  ) {
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(most * 3), 3);
    this.look = new THREE.BufferAttribute(new Float32Array(most * 4), 4);
    g.setAttribute('position', this.pos);
    g.setAttribute('aLook', this.look);
    g.setDrawRange(0, 0);
    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uC: { value: new THREE.Color('#dd8f3f').multiplyScalar(light) },
        uH: { value: 800 },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
  }

  /** The height of the picture (px): grains keep their size in metres. */
  fit(h: number) {
    this.mat.uniforms.uH.value = h;
  }

  private add(p: THREE.Vector3, v: THREE.Vector3, life: number, size: number, puff: boolean) {
    if (this.all.length >= this.most) this.all.shift();
    const shade = 0.72 + this.rand() * 0.5;
    this.all.push({
      p,
      v,
      age: 0,
      life: life * (0.7 + this.rand() * 0.6),
      size,
      puff,
      shade,
      seed: this.rand(),
    });
  }

  /** A wave of it, up out of the floor and away on every side: a crest that curls, and grains flying off it. */
  pulse(at: THREE.Vector3, n: number) {
    for (let i = 0; i < n; i++) {
      const a = ((i + this.rand()) / n) * Math.PI * 2;
      const way = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
      const puff = i % 4 === 0;
      const go = puff ? 14 + this.rand() * 3 : 8 + this.rand() * 14;
      const p = at.clone().addScaledVector(way, 0.5 + this.rand() * 0.7);
      p.y = 0.1 + this.rand() * 0.5;
      const v = way.multiplyScalar(go).setY(puff ? 1.5 + this.rand() * 5.5 : 2 + this.rand() * 7);
      const size = puff ? 0.4 + this.rand() * 0.55 : 0.03 + this.rand() * 0.035;
      this.add(p, v, puff ? 1 : 1.05, size, puff);
    }
  }

  /** A handful, out of the hand: a fan of it `way`, chest high. */
  handful(from: THREE.Vector3, way: THREE.Vector3, n: number) {
    const side = new THREE.Vector3(-way.z, 0, way.x);
    for (let i = 0; i < n; i++) {
      const puff = i % 5 === 0;
      const v = way
        .clone()
        .addScaledVector(side, (this.rand() - 0.5) * 0.9)
        .multiplyScalar(8 + this.rand() * 13)
        .setY((this.rand() - 0.25) * 3.4);
      const p = from.clone().addScaledVector(way, this.rand() * 0.5);
      this.add(
        p,
        v,
        puff ? 1 : 0.75,
        puff ? 0.26 + this.rand() * 0.4 : 0.03 + this.rand() * 0.03,
        puff,
      );
    }
  }

  /** What still hangs about a head that has it in the eyes. */
  hang(at: THREE.Vector3) {
    const a = this.rand() * Math.PI * 2;
    const p = at.clone().add(new THREE.Vector3(Math.sin(a) * 0.34, this.rand() * 0.4 - 0.12, 0));
    p.z += Math.cos(a) * 0.34;
    const v = new THREE.Vector3(Math.cos(a) * 1.3, 0.25, -Math.sin(a) * 1.3);
    this.add(p, v, 0.7, this.rand() < 0.5 ? 0.26 : 0.045, this.rand() < 0.5);
  }

  update(dt: number) {
    this.all = this.all.filter((g) => {
      g.age += dt;
      return g.age < g.life;
    });
    this.all.forEach((g, i) => {
      g.v.multiplyScalar(Math.exp(-(g.puff ? 4.2 : 1.5) * dt));
      g.v.y -= (g.puff ? 0.5 : 9.5) * dt;
      g.p.addScaledVector(g.v, dt);
      if (g.p.y < 0.03) {
        g.p.y = 0.03;
        g.v.set(g.v.x * 0.4, 0, g.v.z * 0.4);
      }
      const u = g.age / g.life;
      const size = g.puff ? g.size * (0.6 + 1.7 * Math.sqrt(u)) : g.size;
      const cover = g.puff ? 0.85 * Math.min(1, u * 9) * (1 - u) ** 1.4 : 1 - u ** 3;
      this.pos.setXYZ(i, g.p.x, g.p.y, g.p.z);
      this.look.setXYZW(i, size, cover, g.shade, g.puff ? 1 + g.seed : 0);
    });
    this.points.geometry.setDrawRange(0, this.all.length);
    this.pos.needsUpdate = true;
    this.look.needsUpdate = true;
  }

  get count() {
    return this.all.length;
  }
}
