/**
 * What is left in the sand (docs/specs/drive-lizard.md): paws and a tail's line, boots, and the
 * broad furrow of a snail. Each mark is a small patch laid on the very triangles the sand is drawn
 * with, shaded as a hollow in the low sun: dark on the side away from it, a lit rim on the other.
 * The oldest marks give their place to new ones.
 */

import * as THREE from 'three';
import { MARS_LIGHT } from '@/lib/art/mars-light';

/** What made a mark. A `paw` has the lizard's toes; `left` ones are mirrored. A `dot` is the point of
 * Dalí's sword, or the knuckles of his anteater. A `sole` is one print seen from close by, with its
 * heel, its tread and the sand it pushed up round it; `toes` is the same of a robot's two-toed foot. */
export type Mark = 'paw' | 'boot' | 'tail' | 'furrow' | 'dot' | 'sole' | 'toes';
const KIND: Record<Mark, number> = {
  paw: 0,
  boot: 1,
  tail: 2,
  furrow: 3,
  dot: 4,
  sole: 5,
  toes: 6,
};
/** Half its width and half its length (m). */
export const MARK_SIZE: Record<Mark, [number, number]> = {
  paw: [0.95, 0.95],
  boot: [0.2, 0.34],
  tail: [0.42, 1.0],
  furrow: [1.45, 1.5],
  dot: [0.13, 0.13],
  sole: [0.125, 0.235],
  toes: [0.125, 0.235],
};
/** Seconds until a mark is blown over, and how far off marks still show (m). */
export const MARK_LIFE = 90;
const SEEN = 150;
/** How far over the sand they lie, against flicker. */
const LIFT = 0.05;
/** One print lies closer, or it would cover the foot that stands in it. */
const LOW = 0.012;

const VERTEX = `
  attribute vec2 aAt; attribute vec2 aWay; attribute float aKind; attribute float aBorn;
  varying vec2 vAt; varying vec2 vSun; varying float vKind; varying float vOld; varying float vFar;
  uniform float uTime; uniform float uLife; uniform vec2 uSun;
  void main() {
    vAt = aAt; vKind = aKind; vOld = (uTime - aBorn) / uLife;
    // The sun in the mark's own frame: across it, and along it.
    vSun = vec2(uSun.x * aWay.y - uSun.y * aWay.x, dot(uSun, aWay));
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vFar = -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;

const FRAGMENT = `
  varying vec2 vAt; varying vec2 vSun; varying float vKind; varying float vOld; varying float vFar;
  float pad(vec2 p, vec2 c, vec2 r) { return 1.0 - smoothstep(0.55, 1.15, length((p - c) / r)); }
  float toe(vec2 p, float a, float l) {
    vec2 d = vec2(sin(a), cos(a));
    float k = clamp(dot(p, d), 0.0, l);
    return 1.0 - smoothstep(0.08, 0.21, length(p - d * k) + 0.04 * k);
  }
  // A clean edge, and a lip of sand pushed up outside it.
  float cut(float r) { return 1.0 - smoothstep(0.84, 1.02, r) - 0.5 * exp(-pow((r - 1.24) / 0.17, 2.0)); }
  // Two parts of one sole run into each other.
  float join(float a, float b) { float h = max(0.45 - abs(a - b), 0.0) / 0.45; return min(a, b) - h * h * 0.16; }
  // How deep the sand is pressed, 0 to 1. x to the right, y ahead.
  float deep(vec2 p) {
    if (vKind > 5.5) {
      float r = join(length((p - vec2(0.0, -0.5)) / vec2(0.36, 0.27)), length((p - vec2(0.0, 0.0)) / vec2(0.46, 0.4)));
      vec2 q = vec2(abs(p.x) - 0.24, p.y - 0.42);
      return cut(min(r, length(q / vec2(0.19, 0.26))));
    }
    if (vKind > 4.5) {
      float fore = length((p - vec2(-0.03, 0.24)) / vec2(0.5, 0.52));
      float heel = length((p - vec2(0.0, -0.52)) / vec2(0.4, 0.27));
      return cut(join(fore, heel)) * (0.86 + 0.14 * sin(p.y * 44.0));
    }
    if (vKind < 0.5) {
      vec2 q = p - vec2(0.0, -0.25);
      float d = pad(q, vec2(0.0), vec2(0.34, 0.36));
      d = max(d, toe(q, -0.9, 0.58)); d = max(d, toe(q, -0.44, 0.73));
      d = max(d, toe(q, 0.0, 0.82)); d = max(d, toe(q, 0.44, 0.84));
      return max(d, toe(q, 1.0, 0.6));
    }
    if (vKind < 1.5) {
      float d = max(pad(p, vec2(0.0, 0.3), vec2(0.66, 0.6)), pad(p, vec2(0.0, -0.6), vec2(0.54, 0.34)));
      return d * (0.8 + 0.2 * sin(p.y * 26.0));
    }
    if (vKind > 3.5) return pad(p, vec2(0.0), vec2(0.7));
    // Each fades out as the next, half its length on, fades in.
    float ends = 1.0 - abs(p.y);
    if (vKind < 2.5) return 0.95 * ends * (1.0 - smoothstep(0.1, 0.75, abs(p.x)));
    return 0.6 * ends * (1.0 - smoothstep(0.5, 0.92, abs(p.x)));
  }
  void main() {
    float d = deep(vAt);
    vec2 e = vec2(vKind > 4.5 ? 0.045 : 0.07, 0.0);
    vec2 fall = vec2(deep(vAt + e.xy) - deep(vAt - e.xy), deep(vAt + e.yx) - deep(vAt - e.yx));
    // Down away from the sun lies in the shade; the wall that faces it catches the light.
    float lit = clamp(dot(fall, vSun) * 1.3, -1.0, 1.0);
    float shade = 0.5 * max(0.0, d) + 0.4 * max(0.0, lit);
    float rim = 0.4 * max(0.0, -lit) * (1.0 - 0.6 * max(0.0, d));
    vec3 c = mix(vec3(0.13, 0.032, 0.006), vec3(1.0, 0.56, 0.2), rim / max(0.001, rim + shade));
    float a = max(shade, rim) * (1.0 - smoothstep(0.6, 1.0, vOld)) * (1.0 - smoothstep(${(SEEN * 0.5).toFixed(1)}, ${SEEN.toFixed(1)}, vFar));
    if (a < 0.01) discard;
    gl_FragColor = vec4(c, a);
    #include <colorspace_fragment>
  }`;

export class Tracks {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private next = 0;
  private t = 0;
  private at: THREE.BufferAttribute;
  private way: THREE.BufferAttribute;
  private kind: THREE.BufferAttribute;
  private born: THREE.BufferAttribute;
  private corner: THREE.BufferAttribute;

  /** `sand` gives the drawn sand's height at a place, or null where there is rock. */
  constructor(
    readonly size: number,
    private sand: (x: number, z: number) => number | null,
    /** Seconds a mark lasts. */
    life = MARK_LIFE,
  ) {
    const geo = new THREE.BufferGeometry();
    const make = (name: string, n: number) => {
      const a = new THREE.BufferAttribute(new Float32Array(size * 4 * n), n);
      a.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute(name, a);
      return a;
    };
    this.at = make('position', 3);
    this.corner = make('aAt', 2);
    this.way = make('aWay', 2);
    this.kind = make('aKind', 1);
    this.born = make('aBorn', 1);
    const index: number[] = [];
    for (let i = 0; i < size; i++) {
      const a = i * 4;
      index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
    geo.setIndex(index);
    const [x, , z] = MARS_LIGHT;
    const l = Math.hypot(x, z);
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uLife: { value: life },
        uSun: { value: new THREE.Vector2(x / l, z / l) },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.name = 'tracks';
    this.mesh.frustumCulled = false;
  }

  /** Marks left since the start. */
  get left(): number {
    return this.next;
  }

  /** Presses a mark into the sand; `mirror` for a left foot. Nothing is left on rock. */
  press(mark: Mark, x: number, z: number, yaw: number, mirror = false): boolean {
    const [wide, long] = MARK_SIZE[mark];
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const flat: [number, number, number][] = [];
    const lift = mark === 'sole' || mark === 'toes' ? LOW : LIFT;
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      // To its right is -cos, +sin for something that faces sin, cos.
      const px = x - c * u * wide + s * v * long;
      const pz = z + s * u * wide + c * v * long;
      const y = this.sand(px, pz);
      if (y === null) return false;
      flat.push([px, y + lift, pz]);
    }
    const i = (this.next % this.size) * 4;
    flat.forEach((p, k) => {
      this.at.setXYZ(i + k, ...p);
      this.corner.setXY(i + k, (k % 2 ? 1 : -1) * (mirror ? -1 : 1), k < 2 ? -1 : 1);
      // Mirrored, the sun falls on it from the other side.
      this.way.setXY(i + k, s, c);
      this.kind.setX(i + k, KIND[mark]);
      this.born.setX(i + k, this.t);
    });
    for (const a of [this.at, this.corner, this.way, this.kind, this.born]) {
      a.addUpdateRange(i * a.itemSize, 4 * a.itemSize);
      a.needsUpdate = true;
    }
    this.next++;
    return true;
  }

  update(dt: number) {
    this.t += dt;
    this.mesh.material.uniforms.uTime.value = this.t;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** Leaves a mark every `step` metres along a way, however fast it is gone. */
export class Trail {
  private last: [number, number] | null = null;
  private side = false;

  constructor(
    private tracks: Tracks,
    private mark: Mark,
    private step: number,
    /** Steps to the left and right of the way (m). */
    private wide = 0,
  ) {}

  /** `on` is whether it touches the sand; off it, the trail breaks. */
  go(x: number, z: number, on: boolean) {
    if (!on || !this.last || Math.hypot(x - this.last[0], z - this.last[1]) > 12) {
      this.last = on ? [x, z] : null;
      return;
    }
    let [a, b] = this.last;
    for (;;) {
      const d = Math.hypot(x - a, z - b);
      if (d < this.step) break;
      const [ux, uz] = [(x - a) / d, (z - b) / d];
      a += ux * this.step;
      b += uz * this.step;
      this.side = !this.side;
      const off = this.side ? this.wide : -this.wide;
      this.tracks.press(this.mark, a + uz * off, b - ux * off, Math.atan2(ux, uz), this.side);
    }
    this.last = [a, b];
  }
}
