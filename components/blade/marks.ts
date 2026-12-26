/**
 * Marks of light (docs/specs/drive-blade.md). Asked 2026-12-25: "Hits leave mark of light on
 * opponent."
 *
 * Where a blade ran over somebody it leaves a line in the metal itself, along the way it was swung:
 * white at first, then the colour of the blade that made it. It never goes quite dark while they
 * stand, so you read on a rival how far the fight has come.
 */

import * as THREE from 'three';

/** How many a body carries: the oldest makes room. */
export const MOST = 6;
/** What a mark cools down to, and how fast (1/s). */
export const EMBER = 0.4;
const COOL = 0.85;

const VERT = `
varying vec3 vMark;
uniform mat4 uMarkFrame;`;

const FRAG = `
varying vec3 vMark;
uniform vec4 uMarkAt[${MOST}];
uniform vec4 uMarkUp[${MOST}];
uniform vec3 uMarkOut[${MOST}];
uniform vec3 uMarkC[${MOST}];`;

const DRAW = `
for (int i = 0; i < ${MOST}; i++) {
  float h = uMarkAt[i].w;
  if (h <= 0.0) continue;
  vec3 q = vMark - uMarkAt[i].xyz;
  float len = uMarkUp[i].w;
  float s = dot(q, cross(uMarkUp[i].xyz, uMarkOut[i])) / len;
  // Only on the side the blow came from, thinning to a point at both ends.
  float thin = max(0.0, 1.0 - s * s) * smoothstep(-0.12, 0.02, dot(q, uMarkOut[i]) / len);
  float d = abs(dot(q, uMarkUp[i].xyz)) / len;
  float line = smoothstep(0.06, 0.02, d / max(0.001, thin)) * step(0.001, thin);
  float halo = exp(-d * 11.0) * thin * thin;
  // As it cools it goes from white through its colour to an amber ember.
  vec3 cool = uMarkC[i] * mix(vec3(1.0, 0.5, 0.2), vec3(1.0), smoothstep(0.4, 0.8, h));
  vec3 warm = mix(cool, vec3(1.0, 0.93, 0.8), smoothstep(0.65, 1.0, h));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, warm * (0.35 + 1.5 * h), line);
  gl_FragColor.rgb += cool * halo * h * h * 0.8;
}`;

const inside = new THREE.Matrix4();

export class Marks {
  private at = Array.from({ length: MOST }, () => new THREE.Vector4(0, 0, 0, 0));
  private up = Array.from({ length: MOST }, () => new THREE.Vector4(0, 1, 0, 1));
  private out = Array.from({ length: MOST }, () => new THREE.Vector3(0, 0, 1));
  private colour = Array.from({ length: MOST }, () => new THREE.Color(0, 0, 0));
  private frame = { value: new THREE.Matrix4() };
  private next = 0;
  /** The metal that can be marked, by what it was copied from: nobody else wears these marks. */
  private metal = new Map<THREE.MeshStandardMaterial, THREE.MeshStandardMaterial>();

  /** Marks can be left on all metal under `parts`; they stay with `body`, whatever it does. */
  constructor(
    private body: THREE.Object3D,
    parts: THREE.Object3D[],
  ) {
    for (const part of parts)
      part.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshStandardMaterial))
          return;
        const src = o.material;
        if (src.transparent) return;
        let m = this.metal.get(src);
        if (!m) {
          m = this.marked(src);
          this.metal.set(src, m);
        }
        o.material = m;
      });
  }

  private marked(src: THREE.MeshStandardMaterial) {
    const m = src.clone();
    // Metal that already draws itself its own way keeps that, under the marks.
    const own = Object.hasOwn(src, 'onBeforeCompile') ? src.onBeforeCompile : null;
    m.onBeforeCompile = (s, renderer) => {
      own?.(s, renderer);
      s.uniforms.uMarkFrame = this.frame;
      s.uniforms.uMarkAt = { value: this.at };
      s.uniforms.uMarkUp = { value: this.up };
      s.uniforms.uMarkOut = { value: this.out };
      s.uniforms.uMarkC = { value: this.colour };
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>${VERT}`)
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvMark = (uMarkFrame * modelMatrix * vec4(transformed, 1.0)).xyz;',
        );
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>${FRAG}`)
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n${DRAW}`);
    };
    m.customProgramCacheKey = () => `blade-mark${own ? src.customProgramCacheKey() : ''}`;
    return m;
  }

  /**
   * A blow: its middle `at` (the body's own metres), `up` across the cut and `out` toward whoever
   * struck (directions in the world), `half` as long as this.
   */
  add(at: THREE.Vector3, up: THREE.Vector3, out: THREE.Vector3, half: number, colour: THREE.Color) {
    inside.copy(this.body.matrixWorld).invert();
    const n = up.clone().transformDirection(inside);
    const o = out.clone().transformDirection(inside);
    o.addScaledVector(n, -o.dot(n));
    if (o.lengthSq() < 1e-4) o.set(0, 0, 1);
    o.normalize();
    const i = this.next++ % MOST;
    this.at[i].set(at.x, at.y, at.z, 1);
    this.up[i].set(n.x, n.y, n.z, half);
    this.out[i].copy(o);
    this.colour[i].copy(colour);
  }

  /** Glows as the metal it was copied from does, when a hit makes that flash. */
  follow() {
    for (const [src, m] of this.metal) {
      m.emissive.copy(src.emissive);
      m.emissiveIntensity = src.emissiveIntensity;
    }
  }

  /** Cools them down to `rest` (0: they go out). */
  step(dt: number, rest = EMBER) {
    this.frame.value.copy(this.body.matrixWorld).invert();
    this.follow();
    const k = Math.exp(-COOL * dt);
    for (const m of this.at) {
      if (m.w <= 0) continue;
      m.w = rest + (m.w - rest) * k;
      if (m.w < 0.02) m.w = 0;
    }
  }

  /** How bright each is now, the newest last. */
  get heat(): number[] {
    return this.at.map((m) => m.w).filter((h) => h > 0);
  }

  clear() {
    for (const m of this.at) m.w = 0;
    this.next = 0;
  }

  dispose() {
    for (const m of this.metal.values()) m.dispose();
  }
}
