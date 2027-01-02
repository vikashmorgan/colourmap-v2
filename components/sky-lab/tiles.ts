/**
 * Cards, boxes and windows that float (docs/specs/drive-sky-lab.md): one mesh of rounded tiles. Where
 * each is comes from lib/art/sky-lab-shapes.ts; here they fly there, each in its own time, and warm up
 * under your hand.
 */

import * as THREE from 'three';
import {
  MOST_INK,
  SIGNS,
  TILES,
  type Tile,
  type TileBench,
  tile,
  type V3,
} from '@/lib/art/sky-lab-shapes';
import { GRAIN, HEAT, type LabLight, themeColours } from './colour';
import type { Floating } from './floating';

/** A rounded slab whose corners stay round whatever size it is given: each point knows its corner. */
function slab(round = 6): THREE.BufferGeometry {
  const [pos, corner, nor]: [number[], number[], number[]] = [[], [], []];
  const index: number[] = [];
  const rim: [number, number, number, number][] = [];
  for (const [q, [sx, sy]] of [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ].entries())
    for (let i = 0; i <= round; i++) {
      const a = ((q + i / round) * Math.PI) / 2;
      rim.push([Math.cos(a), Math.sin(a), sx, sy]);
    }
  const n = rim.length;
  const put = (x: number, y: number, z: number, sx: number, sy: number, no: V3) => {
    pos.push(x, y, z);
    corner.push(sx, sy);
    nor.push(...no);
  };
  for (const z of [1, -1]) {
    const from = pos.length / 3;
    put(0, 0, z, 0, 0, [0, 0, z]);
    for (const [x, y, sx, sy] of rim) put(x, y, z, sx, sy, [0, 0, z]);
    for (let i = 0; i < n; i++) {
      const [a, b] = [from + 1 + i, from + 1 + ((i + 1) % n)];
      index.push(from, ...(z > 0 ? [a, b] : [b, a]));
    }
  }
  const side = pos.length / 3;
  for (const [x, y, sx, sy] of rim) for (const z of [1, -1]) put(x, y, z, sx, sy, [x, y, 0]);
  for (let i = 0; i < n; i++) {
    const [a, b] = [side + i * 2, side + ((i + 1) % n) * 2];
    index.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aCorner', new THREE.Float32BufferAttribute(corner, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(index);
  return g;
}

const signs = () =>
  SIGNS.flatMap((s) =>
    Array.from({ length: MOST_INK }, (_, i) => {
      const [x, y, r] = s[i] ?? [0, 0, 0];
      return new THREE.Vector3(x / 92, -y / 92, r / 92);
    }),
  );

const skin = (light: LabLight) =>
  new THREE.ShaderMaterial({
    uniforms: {
      uT: light.uT,
      uThemes: { value: themeColours() },
      uSigns: { value: signs() },
    },
    vertexShader: `attribute vec2 aCorner; attribute vec3 aSize; attribute vec3 aHow; varying vec2 vP; varying vec3 vSize; varying vec3 vHow; varying vec3 vN; varying vec3 vE; varying float vFace;
      void main(){ vSize = aSize; vHow = aHow; vFace = normal.z; float r = min(0.05, 0.24 * min(aSize.x, aSize.y));
      vec3 p = vec3(aCorner * (aSize.xy * 0.5 - r) + position.xy * r * abs(aCorner), position.z * aSize.z * 0.5); vP = p.xy;
      vec4 e = modelViewMatrix * instanceMatrix * vec4(p, 1.0); vE = -e.xyz; vN = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * e; }`,
    fragmentShader: `uniform vec3 uThemes[16]; uniform vec3 uSigns[${SIGNS.length * MOST_INK}]; uniform float uT; varying vec2 vP; varying vec3 vSize; varying vec3 vHow; varying vec3 vN; varying vec3 vE; varying float vFace;
      ${HEAT} ${GRAIN}
      vec3 themeAt(float h, float y){ float i = mod(floor(h), 8.0); float j = mod(i + 1.0, 8.0); float f = smoothstep(0.2, 0.8, fract(h));
        return mix(mix(uThemes[int(i) * 2], uThemes[int(i) * 2 + 1], y), mix(uThemes[int(j) * 2], uThemes[int(j) * 2 + 1], y), f); }
      void main(){ float lit = vHow.y; vec2 u = vP / vSize.xy + 0.5; vec3 pale = themeAt(vHow.x, 1.0 - u.y);
        // Richer than on paper: in the dark room a pastel would be white.
        vec3 c = pale * pale * 0.5 + pale * 0.42; vec3 dark = c * 0.09 + vec3(0.016, 0.009, 0.022);
        vec3 eye = normalize(vE); vec3 n = normalize(vN); float across = clamp(dot(n, eye), 0.0, 1.0); float rim = pow(1.0 - across, 3.0);
        vec2 off = vSize.xy * 0.5 - abs(vP); float edge = smoothstep(0.02, 0.0, min(off.x, off.y));
        vec3 look = mix(dark, c, lit);
        if (vHow.z > -0.5 && vFace > 0.5) {
          vec2 p = vec2(abs(vP.x), vP.y - 0.06 * vSize.y) / (vSize.x * 0.47); float f = 0.0; float w = 0.0; float l = 0.0; int from = int(vHow.z + 0.5) * ${MOST_INK};
          for (int i = 0; i < ${MOST_INK}; i++) { vec3 s = uSigns[from + i]; if (s.z < 0.01) continue; vec2 d = p - s.xy; float z = s.z * s.z / (dot(d, d) + 0.0002); z *= z; f += z;
            w += z * (0.5 + 0.42 * sin(s.x * 4.0 + s.y * 3.0 + vHow.z * 1.7 + uT * 0.35)); l += z * clamp(dot(d, vec2(0.4, 0.9)) / s.z, -1.2, 1.2); }
          float T = w / max(f, 0.0001); float e = 1.0 - 1.0 / max(f, 1.0);
          look *= mix(1.0, 0.62, 0.55 * smoothstep(0.1, 1.0, f));
          look = mix(look, heat(clamp(mix(0.27, T, smoothstep(0.0, 0.85, e)) + 0.1 * l / max(f, 0.0001), 0.0, 1.0)), smoothstep(0.92, 1.08, f));
        }
        look += grain(floor(u * 160.0) + vHow.x * 7.0) * 0.06 * (0.25 + look);
        look += pale * (edge * mix(0.16, 0.22, lit) + rim * 0.22);
        if (abs(vFace) < 0.5) look = mix(dark, c, 0.25 + 0.6 * lit) * 0.8;
        if (vFace < -0.5) look *= 0.45;
        gl_FragColor = vec4(look, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

export class Tiles implements Floating {
  readonly group = new THREE.Group();
  readonly mesh: THREE.InstancedMesh;
  way = 0;
  /** What has been pushed round, in steps. */
  turn = 0;
  private now: Tile[] = [];
  private warm = new Float32Array(TILES);
  private size: THREE.InstancedBufferAttribute;
  private how: THREE.InstancedBufferAttribute;

  constructor(
    private readonly bench: TileBench,
    light: LabLight,
  ) {
    const g = slab();
    this.size = new THREE.InstancedBufferAttribute(new Float32Array(TILES * 3), 3);
    this.how = new THREE.InstancedBufferAttribute(new Float32Array(TILES * 3), 3);
    for (const a of [this.size, this.how]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aSize', this.size);
    g.setAttribute('aHow', this.how);
    this.mesh = new THREE.InstancedMesh(g, skin(light), TILES);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.group.add(this.mesh);
  }

  update(t: number, dt: number, theme: number, hand: V3 | null) {
    const m = new THREE.Matrix4();
    const [q, e, one] = [
      new THREE.Quaternion(),
      new THREE.Euler(0, 0, 0, 'YXZ'),
      new THREE.Vector3(1, 1, 1),
    ];
    for (let i = 0; i < TILES; i++) {
      const to = tile(this.bench, this.way, i, theme, this.turn, t);
      const was = this.now[i];
      if (!was) this.now[i] = to;
      else {
        // The later in the row, the later it sets off.
        const k = 1 - Math.exp(-dt * (9 - (5 * i) / TILES));
        const go = (a: number, b: number) => a + (b - a) * k;
        const round = (a: number, b: number) =>
          a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
        // Whatever has nothing to do there goes out where it is.
        const gone = to.size[0] === 0;
        this.now[i] = {
          at: gone ? was.at : (was.at.map((v, j) => go(v, to.at[j])) as V3),
          turn: round(was.turn, to.turn),
          roll: round(was.roll, to.roll),
          size: was.size.map((v, j) => go(v, to.size[j])) as V3,
          hue: gone ? was.hue : was.hue + (to.hue - was.hue) * k,
          lit: go(was.lit, to.lit),
          ink: gone ? was.ink : to.ink,
        };
      }
      const n = this.now[i];
      const near =
        hand && n.at[2] > -0.3
          ? Math.exp(-14 * ((n.at[0] - hand[0]) ** 2 + (n.at[1] - hand[1]) ** 2))
          : 0;
      this.warm[i] = Math.max(near, this.warm[i] * Math.exp(-dt * 0.35));
      const w = this.warm[i];
      e.set(0, n.turn, n.roll);
      q.setFromEuler(e);
      m.compose(new THREE.Vector3(...n.at), q, one);
      // What you touched comes toward you.
      m.setPosition(n.at[0], n.at[1], n.at[2] + 0.16 * w);
      this.mesh.setMatrixAt(i, m);
      this.size.setXYZ(i, ...n.size);
      this.how.setXYZ(i, ((n.hue % 8) + 8) % 8, n.lit + (1.25 - n.lit) * w, n.ink);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.size.needsUpdate = true;
    this.how.needsUpdate = true;
  }

  /** How warm each is from your hand: what you have chosen, for now. */
  get chosen(): number {
    return this.warm.reduce((n, w) => n + (w > 0.5 ? 1 : 0), 0);
  }
}
