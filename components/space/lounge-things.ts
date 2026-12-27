/**
 * What the robot lounge is furnished with (docs/specs/drive-towns.md, "The lounge"): plaster arches,
 * low couches, cushions, poufs, brass trays with tea, a water pipe. A Pile takes any number of them
 * and gives back one mesh; each piece says how it shines and what is drawn on it.
 */

import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ARCH } from '@/lib/art/lounge';
import { NOISE } from './hull-skin';
import { inLounge } from './lounge-light';
import { inAir } from './mars-air';
import { HALF, TAU, V } from './town-kit';

/** What a surface is: hand-laid plaster, sand, wood, woven cloth in stripes or plain, brass. */
export const KIND = {
  plaster: 0,
  sand: 1,
  wood: 2,
  stripes: 3,
  wool: 4,
  brass: 5,
  glow: 6,
} as const;
export type Kind = keyof typeof KIND;

type At = readonly [number, number, number];

export class Pile {
  private parts: THREE.BufferGeometry[] = [];
  private here = new THREE.Matrix4();

  at(x: number, y: number, z: number, turn: number | THREE.Quaternion, build: () => void) {
    const back = this.here.clone();
    const q =
      typeof turn === 'number' ? new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), turn) : turn;
    this.here.multiply(new THREE.Matrix4().compose(V(x, y, z), q, V(1, 1, 1)));
    build();
    this.here = back;
  }

  add(geo: THREE.BufferGeometry, colour: string, kind: Kind, [x, y, z]: At = [0, 0, 0]) {
    const g = geo.index ? geo : mergeVertices(geo);
    g.translate(x, y, z);
    const n = g.attributes.position.count;
    const c = new THREE.Color(colour);
    const own = this.parts.length * 0.618;
    const col = new Float32Array(n * 3);
    const look = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      col.set([c.r, c.g, c.b], i * 3);
      look.set([KIND[kind], own % 1], i * 2);
    }
    for (const k of Object.keys(g.attributes))
      if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aLook', new THREE.BufferAttribute(look, 2));
    this.parts.push(g.applyMatrix4(this.here));
  }

  /** A shape turned on a lathe, from [radius, height] points. */
  turned(
    pts: readonly (readonly [number, number])[],
    colour: string,
    kind: Kind,
    at?: At,
    seg = 28,
  ) {
    this.add(
      new THREE.LatheGeometry(
        pts.map(([r, y]) => new THREE.Vector2(r, y)),
        seg,
      ),
      colour,
      kind,
      at,
    );
  }

  finish(): THREE.Mesh {
    const g = mergeGeometries(this.parts) as THREE.BufferGeometry;
    for (const p of this.parts) p.dispose();
    this.parts = [];
    return new THREE.Mesh(g, thingSkin());
  }
}

/** One skin for all of it; what is drawn on a piece is read off its kind. */
function thingSkin(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec2 aLook; varying vec2 vLook; varying vec3 vOwn; varying vec2 vCloth;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvLook = aLook; vOwn = position; vCloth = uv;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec2 vLook; varying vec3 vOwn; varying vec2 vCloth; float tRough; float tMetal; float tHigh; ${NOISE}`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = tMetal;')
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, tHigh);',
      );
  };
  mat.customProgramCacheKey = () => 'lounge-things';
  inAir(mat, {
    key: 'lounge-things',
    ownSand: true,
    flat: true,
    colour: `
    {
      int kind = int(vLook.x + 0.5); vec3 own = diffuseColor.rgb;
      float px = 1.0 - smoothstep(0.02, 0.12, length(fwidth(vOwn)));
      float wide = cFbm(vOwn * 0.45 + vLook.y * 9.0); float mid = cFbm(vOwn * 1.7 + 3.0); float fine = cFbm(vOwn * 8.0);
      tRough = 0.95; tMetal = 0.0; tHigh = 0.0;
      if (kind == 0) {
        // Plaster rubbed smooth by hand, darker where hands and backs have been, gone in places.
        own *= 0.74 + 0.5 * wide; own *= 0.9 + 0.2 * mid;
        float gone = smoothstep(0.60, 0.66, mid * 0.65 + wide * 0.35);
        own = mix(own, vec3(0.13, 0.062, 0.034) * (0.7 + 0.6 * fine), gone * 0.8);
        own *= mix(0.55, 1.0, smoothstep(0.0, 1.7 + mid, vOwn.y));
        tRough = 0.62 + 0.3 * mid; tHigh = (mid * 0.05 - gone * 0.03 + fine * 0.006 * px);
      } else if (kind == 1) {
        // Sand, trodden in the middle and rippled where nobody walks.
        float r = length(vOwn.xz);
        float rip = sin(vOwn.x * 5.0 + vOwn.z * 9.0 + 5.0 * wide) * smoothstep(6.0, 9.0, r);
        own *= 0.78 + 0.4 * mid + 0.10 * rip; own *= 0.92 + 0.16 * fine;
        tHigh = mid * 0.05 + rip * 0.018 + fine * 0.01 * px;
      } else if (kind == 2) {
        float grain = cNoise(vec3(vOwn.x * 3.0, vOwn.y * 26.0, vOwn.z * 3.0));
        own *= 0.65 + 0.5 * grain + 0.2 * mid; tRough = 0.6 + 0.25 * grain;
      } else if (kind == 3 || kind == 4) {
        // Hand-woven: bands across a cushion, the weave close by, and dust on what faces up.
        if (kind == 3) {
          float b = vCloth.y * (5.0 + floor(vLook.y * 4.0)); float w = fract(b);
          float dark = step(0.74, w) - step(0.86, w) + step(0.93, w);
          own = mix(own, mod(floor(b), 2.0) < 0.5 ? vec3(0.125, 0.050, 0.030) : vec3(0.42, 0.29, 0.165), clamp(dark, 0.0, 1.0) * 0.85);
          float d = abs(w - 0.36) * 3.4 + abs(fract(vCloth.x * 9.0) - 0.5) * 2.0;
          own = mix(own, vec3(0.42, 0.29, 0.165), step(d, 0.62) * step(0.34, d) * 0.7);
        }
        own *= 0.76 + 0.42 * mid;
        own *= 1.0 - 0.22 * px * (0.5 + 0.5 * sin(vCloth.x * 420.0)) * (0.5 + 0.5 * sin(vCloth.y * 420.0));
        vec3 up = normalize(cross(dFdx(vAirP), dFdy(vAirP)));
        own = mix(own, vec3(0.30, 0.17, 0.095), 0.35 * smoothstep(0.5, 1.0, abs(up.y)) * smoothstep(0.45, 0.7, wide));
        tHigh = mid * 0.02;
      } else if (kind == 5) {
        // Brass gone brown, bright where it is handled.
        float dull = smoothstep(0.42, 0.62, mid * 0.6 + fine * 0.4);
        own = mix(own, own * vec3(0.42, 0.33, 0.26), dull);
        tMetal = 0.95 - 0.35 * dull; tRough = 0.24 + 0.34 * dull; tHigh = fine * 0.004 * px;
      }
      diffuseColor.rgb = own;
    }`,
    emissive:
      'if (vLook.x > 5.5) totalEmissiveRadiance += diffuseColor.rgb * (0.35 + 1.5 * pow(abs(dot(normal, normalize(vViewPosition))), 3.0));',
  });
  return inLounge(mat);
}

/* ── Soft things ──────────────────────────────────────────── */

/** A cushion `w` by `d` and `h` thick, flat on y 0: full in the middle, thin at its seams, its corners
 * pulled out into points. `hard` is a mattress. */
export function cushion(w: number, h: number, d: number, hard = false): THREE.BufferGeometry {
  const n = hard ? 12 : 10;
  const [pos, uv, idx]: number[][] = [[], [], []];
  const puff = (t: number) => (1 - Math.abs(t) ** (hard ? 9 : 3)) ** (hard ? 0.35 : 0.6);
  for (const s of [1, -1])
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        // Closer together near the seams, where it turns.
        const [a, b] = [i, j].map((k) => Math.sin(((k / n) * 2 - 1) * HALF));
        const inn = hard ? 0.02 : 0.1;
        const x = a * (1 - inn * (1 - b * b)) * (w / 2);
        const z = b * (1 - inn * (1 - a * a)) * (d / 2);
        const dent = hard ? 0.05 * Math.sin(a * 4 + w) * Math.cos(b * 5) : 0;
        pos.push(x, h * (0.5 + s * 0.5 * puff(a) * puff(b) * (1 + dent)), z);
        uv.push(a * 0.5 + 0.5, b * 0.5 + 0.5);
        if (i < n && j < n) {
          const k = (s > 0 ? 0 : (n + 1) ** 2) + j * (n + 1) + i;
          const q = [k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2];
          idx.push(...(s > 0 ? q : q.reverse()));
        }
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A long round pillow lying along z, `r` thick, on y 0. */
export function bolster(p: Pile, r: number, long: number, colour: string, at: At) {
  const half = long / 2;
  const g = new THREE.LatheGeometry(
    [
      [0.02, -half],
      [r * 0.5, -half - 0.02],
      [r * 0.9, -half + 0.06],
      [r * 1.02, -half + 0.2],
      [r, 0],
      [r * 1.02, half - 0.2],
      [r * 0.9, half - 0.06],
      [r * 0.5, half + 0.02],
      [0.02, half],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    18,
  ).rotateX(HALF);
  // Its bands run round it.
  p.add(g, colour, 'stripes', [at[0], at[1] + r, at[2]]);
}

/** A leather pouf: eight fat segments, stitched together on top. */
export function pouf(p: Pile, r: number, h: number, colour: string, at: At) {
  const seg = 48;
  const line: [number, number][] = [
    [0.02, 0.02],
    [0.8, 0],
    [1, 0.22],
    [1.03, 0.5],
    [0.94, 0.8],
    [0.6, 0.98],
    [0.2, 1],
    [0.02, 0.95],
  ];
  const g = new THREE.LatheGeometry(
    new THREE.SplineCurve(line.map(([x, y]) => new THREE.Vector2(x * r, y * h))).getPoints(24),
    seg,
  );
  const q = g.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const k = 1 - 0.075 * (1 - Math.abs(Math.sin(Math.atan2(q.getZ(i), q.getX(i)) * 4)) ** 0.5);
    q.setXYZ(i, q.getX(i) * k, q.getY(i), q.getZ(i) * k);
  }
  g.computeVertexNormals();
  p.add(g, colour, 'wool', at);
  p.turned(
    [
      [0.01, h * 1.02],
      [r * 0.16, h * 1.01],
      [r * 0.17, h * 0.97],
    ],
    '#b0854a',
    'brass',
    at,
    16,
  );
}

/* ── Hard things ──────────────────────────────────────────── */

/** The outline of a horseshoe arch's hole, from one foot over the top to the other (z, y). */
export function horseshoe(round: number, mid: number, leg: number, n = 26): [number, number][] {
  const low = Math.asin(Math.min(1, leg / round));
  const from = -HALF + low;
  const out: [number, number][] = [[leg, 0]];
  for (let i = 0; i <= n; i++) {
    const a = from + ((Math.PI - 2 * from) * i) / n;
    out.push([Math.cos(a) * round, mid + Math.sin(a) * round]);
  }
  out.push([-leg, 0]);
  return out;
}

/** One arch of the ring, `w` wide, its middle at the origin, standing across z. */
export function arch(p: Pile, w: number, plaster: string, bands: readonly [string, string]) {
  const { top, thick, round, mid, leg } = ARCH;
  const hole = horseshoe(round, mid, leg);
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-leg, 0);
  for (const [z, y] of [...hole].reverse()) s.lineTo(z, y);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, top);
  s.lineTo(-w / 2, top);
  s.closePath();
  p.add(
    new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 1 })
      .translate(0, 0, -thick / 2)
      .rotateY(HALF),
    plaster,
    'plaster',
  );
  // Wedges of two colours round the hole, standing a little proud of the wall.
  const n = 17;
  const from = -HALF + Math.asin(leg / round);
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map((k) => from + ((Math.PI - 2 * from) * k) / n);
    const wedge = new THREE.Shape();
    const [r0, r1] = [round - 0.05, round + (i % 2 ? 0.34 : 0.4)];
    wedge.absarc(0, mid, r0, a + 0.008, b - 0.008, false);
    wedge.absarc(0, mid, r1, b - 0.008, a + 0.008, true);
    p.add(
      new THREE.ExtrudeGeometry(wedge, {
        depth: thick + 0.09,
        bevelEnabled: false,
        curveSegments: 3,
      })
        .translate(0, 0, -thick / 2 - 0.045)
        .rotateY(HALF),
      bands[i % 2],
      'plaster',
    );
  }
}

/** A column with a foot and a stepped head. */
export function column(p: Pile, r: number, h: number, plaster: string, trim: string, at: At) {
  p.turned(
    [
      [r * 1.5, 0],
      [r * 1.5, 0.26],
      [r * 1.2, 0.34],
      [r, 0.5],
      [r * 0.94, h * 0.5],
      [r * 0.96, h - 0.9],
    ],
    plaster,
    'plaster',
    at,
    20,
  );
  p.turned(
    [
      [r * 0.96, h - 0.92],
      [r * 1.12, h - 0.88],
      [r * 1.12, h - 0.78],
      [r, h - 0.74],
      [r * 1.15, h - 0.5],
      [r * 1.5, h - 0.2],
      [r * 1.55, h],
      [0.01, h],
    ],
    trim,
    'plaster',
    at,
    20,
  );
}

const BRASS = '#c08a42';

/** A round brass tray on crossed legs, with a pot of tea and glasses. Its top is at `h`. */
export function teaTable(p: Pile, r: number, h: number, at: At) {
  p.at(...at, 0.3, () => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      const [from, to] = [
        V(Math.cos(a) * r * 0.72, 0, Math.sin(a) * r * 0.72),
        V(Math.cos(a + 1.5) * r * 0.66, h - 0.05, Math.sin(a + 1.5) * r * 0.66),
      ];
      p.add(rod(from, to, 0.04), '#4a2a18', 'wood');
    }
    p.turned(
      [
        [0.01, h - 0.02],
        [r * 0.55, h - 0.03],
        [r * 0.94, h - 0.03],
        [r, h + 0.05],
        [r * 1.015, h + 0.05],
        [r * 0.96, h - 0.05],
        [0.01, h - 0.05],
      ],
      BRASS,
      'brass',
      [0, 0, 0],
      40,
    );
    teapot(p, 0.27, [r * 0.12, h - 0.02, -r * 0.14]);
    for (let i = 0; i < 6; i++) {
      const a = 0.9 + i * 0.62;
      const spot: At = [Math.cos(a) * r * 0.66, h - 0.02, Math.sin(a) * r * 0.66];
      p.turned(
        [
          [0.055, 0.01],
          [0.05, 0.08],
          [0.068, 0.2],
          [0.064, 0.2],
          [0.045, 0.08],
          [0.01, 0.03],
        ],
        i % 3 ? '#6a2c10' : '#8a5a1c',
        'brass',
        spot,
        12,
      );
    }
  });
}

/** The pot: a round belly, a tall pointed lid, a long bent spout. */
function teapot(p: Pile, s: number, at: At) {
  p.at(...at, 0.7, () => {
    p.turned(
      [
        [0.5, 0],
        [0.62, 0.05],
        [0.5, 0.14],
        [0.86, 0.5],
        [0.95, 0.85],
        [0.78, 1.2],
        [0.42, 1.45],
        [0.46, 1.52],
        [0.34, 1.68],
        [0.16, 1.95],
        [0.07, 2.12],
        [0.11, 2.2],
        [0.01, 2.36],
      ].map(([r, y]) => [r * s, y * s] as const),
      '#cda468',
      'brass',
      [0, 0, 0],
      26,
    );
    const curve = (pts: At[], r: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(pts.map((q) => V(...q).multiplyScalar(s))),
        14,
        r * s,
        7,
      );
    p.add(
      curve(
        [
          [0.7, 0.5, 0],
          [1.15, 0.75, 0],
          [1.3, 1.25, 0],
          [1.62, 1.55, 0],
        ],
        0.12,
      ),
      '#cda468',
      'brass',
    );
    p.add(
      curve(
        [
          [-0.55, 1.3, 0],
          [-1.15, 1.45, 0],
          [-1.25, 0.85, 0],
          [-0.85, 0.5, 0],
        ],
        0.08,
      ),
      '#cda468',
      'brass',
    );
  });
}

export function rod(
  a: THREE.Vector3,
  b: THREE.Vector3,
  r: number,
  sides = 7,
): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), sides);
  g.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()),
  );
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

/** Where a hose leaves the water pipe (m up its stem). */
export const PORT = 1.2;

/** The same outline without its corners. */
const smooth = (pts: readonly (readonly [number, number])[]) =>
  new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)))
    .getPoints(pts.length * 5)
    .map((v) => [v.x, v.y] as const);

/** A water pipe as tall as a chair back: amber water lit from inside, a brass stem, coals on top. */
export function waterPipe(p: Pile, at: At) {
  p.turned(
    [
      [0.01, 0.02],
      [0.5, 0.02],
      [0.56, 0.08],
      [0.53, 0.08],
      [0.46, 0.05],
    ],
    BRASS,
    'brass',
    at,
  );
  p.turned(
    [
      [0.3, 0.06],
      [0.42, 0.18],
      [0.44, 0.36],
      [0.34, 0.6],
    ],
    '#8a2c08',
    'glow',
    at,
  );
  p.turned(
    smooth([
      [0.34, 0.6],
      [0.2, 0.78],
      [0.13, 0.9],
      [0.15, 0.98],
      [0.19, 1.04],
      [0.1, 1.1],
      [0.07, PORT],
      [0.13, 1.3],
      [0.06, 1.42],
      [0.1, 1.55],
      [0.05, 1.68],
      [0.09, 1.8],
      [0.04, 1.9],
      [0.3, 1.96],
      [0.32, 2],
      [0.05, 1.98],
      [0.08, 2.05],
      [0.16, 2.16],
      [0.17, 2.24],
    ]),
    BRASS,
    'brass',
    at,
  );
  p.turned(
    [
      [0.16, 2.23],
      [0.1, 2.28],
      [0.01, 2.3],
    ],
    '#c23a0c',
    'glow',
    at,
    9,
  );
}
