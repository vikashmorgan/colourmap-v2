/**
 * Three more bodies for the crew (docs/specs/drive-pirates.md): arms and a chest each, made for one
 * another. Asked 2026-12-26 with sixteen pictures: "Inspirations. Arms and breasts are cool. Don't
 * copy them exactly." So the ideas are kept (a heavy fist on a thin arm, hoses over a padded suit, bare
 * rods and an open waist) and every shape is our own.
 *
 * On the Rebels' bones: the waist is at y 0, the shoulders at 0.49, facing +z.
 */

import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type bones, gloves } from '@/components/mothership/cowboy';
import type { HungLimb } from '@/components/mothership/lantern-suit';
import { DARK, type Mats, STEEL } from '@/components/mothership/metals';
import {
  cord,
  ease,
  mix,
  noise,
  Piece,
  type Point,
  plate,
  put,
  type Stuff,
  sheet,
  sleeve,
  through,
  type Wear,
} from '@/components/mothership/tailor';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
export const SOOT = '#0f0b08';

/** Pieces of old metal: every colour is rubbed bright in some places and burnt in others. */
export class Scrap extends Piece {
  private n = 0;
  override add(
    stuff: Stuff,
    geo: THREE.BufferGeometry,
    colour?: THREE.ColorRepresentation,
    bright = 1,
  ) {
    const at = geo.attributes.position;
    // Which part a corner is of: coarse.ts keeps a plate apart from the hull under it.
    this.n++;
    geo.setAttribute('part', new THREE.BufferAttribute(new Float32Array(at.count).fill(this.n), 1));
    if (stuff !== 'metal' || colour === undefined) return super.add(stuff, geo, colour, bright);
    const [base, c] = [new THREE.Color(colour), new THREE.Color()];
    const [bare, burnt] = [new THREE.Color('#b59a7c'), new THREE.Color('#1a100a')];
    const all = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) {
      const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
      const a = noise(x * 13 + 3, y * 7, z * 13);
      const b = noise(x * 60, y * 34, z * 60 + 9);
      c.copy(base)
        .lerp(burnt, ease(a + 0.45 * b, 0.05, 0.9) * 0.6)
        .lerp(bare, ease(b - 0.5 * a, 0.3, 0.8) * 0.4);
      all.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(all, 3));
    return super.add(stuff, geo);
  }
}

export const RIGS = ['breaker', 'diver', 'rods'] as const;
export type RigKind = (typeof RIGS)[number];
export interface RigTone {
  plate: string;
  second: string;
  trim: string;
}
export const RIG_TONES: Record<RigKind, RigTone> = {
  breaker: { plate: '#57493d', second: '#8a4420', trim: '#9a8468' },
  diver: { plate: '#7a6a5a', second: '#3a2c24', trim: '#b0834a' },
  rods: { plate: '#4f6152', second: '#6d3622', trim: '#8d7f68' },
};

/** Turned on a lathe, with sharp corners kept: radius and height, from the top down. */
export const turned = (line: Point[], sides = 40) => {
  // Cut in short lengths, so the wear on it has somewhere to be.
  const all: Point[] = [];
  line.forEach(([r, y], i) => {
    if (i) {
      const [r0, y0] = line[i - 1];
      const n = Math.ceil(Math.hypot(r - r0, y - y0) / 0.013);
      for (let k = 1; k < n; k++) all.push([mix(r0, r, k / n), mix(y0, y, k / n)]);
    }
    all.push([r, y]);
  });
  return toCreasedNormals(
    new THREE.LatheGeometry(
      all.reverse().map(([r, y]) => new THREE.Vector2(r, y)),
      sides,
    ),
    0.5,
  );
};
/** A square sleeve of metal with round corners: half its width at each height, folded in at the ends. */
export const boxed = (line: Point[], deep: number, colour: string, turn = 0) => {
  const all: Point[] = [[line[0][0] - 0.012, line[0][1] - 0.004], ...line];
  const end = line[line.length - 1];
  all.push([end[0] - 0.012, end[1] + 0.004]);
  const n = 40;
  return toCreasedNormals(
    sheet(
      (u, v) => {
        const k = v * (all.length - 1);
        const i = Math.min(all.length - 2, Math.floor(k));
        const w = mix(all[i][0], all[i + 1][0], k - i);
        const a = u * TAU;
        const [s, c] = [Math.sin(a), Math.cos(a)];
        const r = w * (Math.abs(s) ** 5 + Math.abs(c) ** 5) ** (-1 / 5);
        return V(s * r, mix(all[i][1], all[i + 1][1], k - i), c * r * deep).applyAxisAngle(
          V(0, 1, 0),
          turn,
        );
      },
      [n, (all.length - 1) * 6],
      worn(colour),
      true,
    ),
    0.6,
  );
};
/** A hard cap over a shoulder, with a rolled edge; `size` across, up and along, `lean` outward. */
export function cap(
  p: Piece,
  at: THREE.Vector3,
  size: THREE.Vector3,
  lean: number,
  far: number,
  colour: string,
  edge: string,
) {
  const g = new THREE.SphereGeometry(1, 48, 20, 0, TAU, 0, far);
  p.add('metal', put(g, [at.x, at.y, at.z], [0, 0, lean], [size.x, size.y, size.z]), colour);
  const rim = Array.from({ length: 48 }, (_, k) => {
    const a = (k / 48) * TAU;
    return V(Math.cos(a) * Math.sin(far), Math.cos(far), Math.sin(a) * Math.sin(far))
      .multiply(size)
      .applyAxisAngle(V(0, 0, 1), lean)
      .add(at);
  });
  p.add('metal', cord(rim, 0.007, true, 8, 1), edge);
}
/** Turned about the way from `a` to `b`: heights are metres from `a`. */
export function along(line: Point[], a: THREE.Vector3, way: THREE.Vector3, sides = 28) {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.clone().normalize());
  return turned([...line].reverse(), sides).applyMatrix4(
    new THREE.Matrix4().compose(a, q, V(1, 1, 1)),
  );
}
export const X = (s: number) => V(s, 0, 0);

/** A ribbed hose through `pts`. */
export function hose(pts: THREE.Vector3[], r: number, ribs: number, colour: string) {
  const line = new THREE.CatmullRomCurve3(pts);
  const n = ribs * 5;
  const f = line.computeFrenetFrames(n);
  return sheet(
    (u, v) => {
      const k = Math.round(v * n);
      const w = r * (1 - 0.2 * Math.abs(Math.cos((k / 5) * Math.PI)) ** 5);
      return line
        .getPointAt(v)
        .addScaledVector(f.normals[k], -Math.cos(u * TAU) * w)
        .addScaledVector(f.binormals[k], Math.sin(u * TAU) * w);
    },
    [14, n],
    { base: colour, worn: '#6d5846', deep: SOOT },
    true,
  );
}
/** A rod in its sleeve. */
export function piston(p: Piece, a: THREE.Vector3, b: THREE.Vector3, r: number, colour: string) {
  const m = a.clone().lerp(b, 0.55);
  p.add('metal', cord([a, a.clone().lerp(m, 0.5), m], r * 1.65, false, 12, 1), colour);
  p.add('metal', cord([m, m.clone().lerp(b, 0.5), b], r, false, 10, 1), STEEL);
}
/** Bolts in a ring that faces along z. */
export function ring(
  p: Piece,
  at: (a: number) => THREE.Vector3,
  n: number,
  r: number,
  colour: string,
) {
  for (let i = 0; i < n; i++) {
    const c = at((i / n) * TAU);
    p.add('metal', put(new THREE.SphereGeometry(r, 10, 7), [c.x, c.y, c.z]), colour);
  }
}

export type Skin = (x: number, y: number, off: number) => THREE.Vector3;
/** A trunk by half its width at each height; `n` how square, `deep` how thick, `out` its belly. */
function trunk(line: Point[], n: number, deep: number, out = 0): { at: Skin; y: Point } {
  const curve = through(line);
  const wide = (y: number) => {
    let [lo, hi] = [0, 1];
    for (let i = 0; i < 14; i++) {
      const m = (lo + hi) / 2;
      if (curve(m).y < y) lo = m;
      else hi = m;
    }
    return curve(lo).x;
  };
  const y: Point = [line[0][1], line[line.length - 1][1]];
  return {
    y,
    at: (x, h, off) => {
      const a = x / 0.2;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      const w = Math.max(0.01, wide(h));
      const r = (Math.abs(s / w) ** n + Math.abs(c / (w * deep)) ** n) ** (-1 / n) + off;
      const front = c > 0 ? out * c * Math.sin(Math.PI * ((h - y[0]) / (y[1] - y[0]))) : 0;
      return V(s * r, h, c * r + front);
    },
  };
}
const whole = ({ at, y }: ReturnType<typeof trunk>, wear: Wear, detail: Point = [64, 32]) =>
  sheet((u, v) => at(u * TAU * 0.2, mix(y[0], y[1], v), 0), detail, wear, true);
const mirror = (o: Point[]) => o.map(([x, y]): Point => [-x, y]);
const disc = (x: number, y: number, r: number, n = 40): Point[] =>
  Array.from({ length: n }, (_, i): Point => {
    const a = (i / n) * TAU;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
export const worn = (base: string): Wear => ({ base, worn: '#c09468', deep: '#1a110b' });

/** The dark middle every one of them bends in: rings, and a rod on each side. */
function waist(p: Piece, wide: number, high: number, t: RigTone) {
  const n = Math.round(high / 0.027);
  for (let i = 0; i < n; i++) {
    const w = wide * (i % 2 ? 0.95 : 1);
    const at = Array.from({ length: 40 }, (_, k) => {
      const a = (k / 40) * TAU;
      return V(Math.sin(a) * w, 0.01 + i * 0.027, Math.cos(a) * w * 0.8);
    });
    p.add('metal', cord(at, 0.0125, true, 8, 1), i % 2 ? '#120d0a' : DARK);
  }
  for (const s of [1, -1])
    piston(p, V(s * wide, 0.0, 0.05), V(s * wide * 1.15, high + 0.03, 0.055), 0.0075, t.second);
}
/** A neck of rings in a rolled rim. */
function neck(p: Piece, y: number, r: number, t: RigTone) {
  const rim = Array.from({ length: 36 }, (_, k) => {
    const a = (k / 36) * TAU;
    return V(Math.sin(a) * r, y - 0.012 * Math.cos(a), Math.cos(a) * r * 0.9);
  });
  p.add('metal', cord(rim, 0.016, true, 10, 1), t.trim);
  for (let h = y - 0.01, i = 0; h < 0.7; h += 0.0175, i++)
    p.add(
      'metal',
      put(new THREE.TorusGeometry(0.055, 0.0108, 8, 28), [0, h, 0.004], [Math.PI / 2, 0, 0]),
      i % 2 ? '#120d0a' : DARK,
    );
}

const CHEST: Record<RigKind, (p: Piece, t: RigTone) => void> = {
  // A boiler of a chest, far too big for his waist, with a bolted hatch and a grate in it.
  breaker(p, t) {
    waist(p, 0.115, 0.2, t);
    const hull = trunk(
      [
        [0.105, 0.15],
        [0.165, 0.18],
        [0.215, 0.29],
        [0.265, 0.41],
        [0.282, 0.5],
        [0.245, 0.57],
        [0.15, 0.612],
        [0.09, 0.618],
      ],
      3.1,
      0.7,
      0.045,
    );
    p.add('metal', whole(hull, worn(t.plate)));
    const cut = { off: 0.0, thick: 0.012, bevel: 0.003, fine: 0.022, cuts: 9 };
    const [x, y] = [0, 0.345];
    p.add('metal', plate(disc(x, y, 0.108), hull.at, cut), t.second);
    p.add('metal', plate(disc(x, y, 0.078), hull.at, { ...cut, off: 0.012, thick: 0.002 }), SOOT);
    for (let i = -2; i <= 2; i++) {
      const h = Math.sqrt(0.078 ** 2 - (i * 0.027) ** 2);
      const bar = Array.from({ length: 9 }, (_, k) =>
        hull.at(x + mix(-h, h, k / 8), y + i * 0.027, 0.02),
      );
      p.add('metal', cord(bar, 0.0062, false, 10, 1), t.trim);
    }
    ring(
      p,
      (a) => hull.at(x + Math.cos(a) * 0.093, y + Math.sin(a) * 0.093, 0.014),
      12,
      0.0065,
      t.trim,
    );
    // A strake over each side of the hull, riveted.
    for (const s of [1, -1]) {
      const o: Point[] = [
        [0.15, 0.565],
        [0.205, 0.555],
        [0.222, 0.45],
        [0.19, 0.24],
        [0.145, 0.225],
        [0.168, 0.44],
      ];
      p.add('metal', plate(s > 0 ? o : mirror(o), hull.at, cut), t.second);
      for (let i = 0; i < 6; i++) {
        const h = 0.26 + i * 0.053;
        const c = hull.at(s * (0.17 + 0.09 * (h - 0.26)), h, 0.013);
        p.add('metal', put(new THREE.SphereGeometry(0.0055, 10, 7), [c.x, c.y, c.z]), t.trim);
      }
    }
    // On his back a plate with two flues that go up behind his shoulders.
    const back: Point[] = [
      [0.5, 0.55],
      [0.756, 0.55],
      [0.74, 0.3],
      [0.516, 0.3],
    ];
    p.add('metal', plate(back, hull.at, cut), t.second);
    for (const s of [1, -1]) {
      const flue: Point[] = [
        [0.02, 0],
        [0.036, 0.004],
        [0.036, 0.1],
        [0.03, 0.115],
        [0.03, 0.4],
        [0.039, 0.405],
        [0.039, 0.45],
        [0.03, 0.452],
        [0.028, 0.41],
      ];
      p.add('metal', along(flue, V(s * 0.085, 0.31, -0.225), V(s * 0.12, 1, -0.16)), t.trim);
      for (const y of [0.13, 0.25])
        p.add(
          'metal',
          along(
            [
              [0.03, 0],
              [0.041, 0.003],
              [0.041, 0.02],
              [0.03, 0.023],
            ],
            V(s * (0.085 + 0.12 * y), 0.31 + y, -0.225 - 0.16 * y),
            V(s * 0.12, 1, -0.16),
          ),
          t.second,
        );
    }
    // A high collar behind his head: he looks out from under it.
    for (const [y0, y1, r0, r1] of [
      [0.585, 0.71, 0.155, 0.15],
      [0.6, 0.665, 0.172, 0.17],
    ]) {
      const wall = (u: number, v: number) => {
        const a = Math.PI + (u - 0.5) * 4.1;
        const e = Math.sin(Math.min(u, 1 - u) * Math.PI) ** 0.6;
        const q = mix(r0, r1, v);
        return V(
          Math.sin(a) * q * 1.12,
          mix(y0, mix(y0 + 0.03, y1, e), v),
          Math.cos(a) * q * 0.95 + 0.02,
        );
      };
      p.add('metal', sheet(wall, [48, 8], worn(y0 < 0.59 ? t.plate : t.second)));
      p.add(
        'metal',
        cord(
          Array.from({ length: 30 }, (_, k) => wall(k / 29, 1)),
          0.007,
          false,
          8,
          1,
        ),
        t.trim,
      );
    }
    neck(p, 0.612, 0.09, t);
  },
  // A padded suit, and on it a block of valves with hoses that go over his shoulders to two tanks.
  diver(p, t) {
    const suit = trunk(
      [
        [0.142, -0.02],
        [0.146, 0.08],
        [0.172, 0.2],
        [0.208, 0.32],
        [0.22, 0.42],
        [0.2, 0.51],
        [0.12, 0.575],
        [0.075, 0.6],
      ],
      2.4,
      0.76,
    );
    const quilt: Skin = (x, y, off) =>
      suit.at(
        x,
        y,
        off +
          0.012 *
            Math.abs(Math.sin((y - 0.02) * 62 + 0.5 * Math.cos(x * 5))) ** 0.55 *
            (0.25 + 0.75 * ease(Math.abs(x), 0.004, 0.022)),
      );
    p.add('soft', whole({ at: quilt, y: suit.y }, worn('#5a2f22'), [120, 110]));
    const cut = { off: 0.008, thick: 0.03, bevel: 0.005, fine: 0.022, cuts: 9 };
    const block: Point[] = [
      [-0.07, 0.45],
      [0.07, 0.45],
      [0.088, 0.42],
      [0.088, 0.29],
      [0.06, 0.25],
      [-0.06, 0.25],
      [-0.088, 0.29],
      [-0.088, 0.42],
    ];
    p.add('metal', plate(block, suit.at, cut), t.plate);
    // Three valves: a wheel to turn, a round of black glass, a cap.
    const valve = (x: number, y: number, r: number, kind: number) => {
      const c = suit.at(x, y, 0.036);
      const z = V(0, 0, 1);
      p.add(
        'metal',
        along(
          [
            [0, 0.016],
            [r * 0.86, 0.016],
            [r, 0.01],
            [r, 0],
          ],
          c,
          z,
        ),
        kind ? t.trim : t.second,
      );
      if (kind === 1)
        p.add(
          'glass',
          put(
            new THREE.SphereGeometry(r * 0.78, 24, 12),
            [c.x, c.y, c.z + 0.012],
            [0, 0, 0],
            [1, 1, 0.35],
          ),
          '#0d0a09',
        );
      if (kind === 0) {
        p.add(
          'metal',
          put(new THREE.TorusGeometry(r * 0.9, 0.0052, 8, 28), [c.x, c.y, c.z + 0.026]),
          t.trim,
        );
        for (let i = 0; i < 3; i++)
          p.add(
            'metal',
            put(
              new THREE.CylinderGeometry(0.0038, 0.0038, r * 1.8, 8),
              [c.x, c.y, c.z + 0.026],
              [0, 0, (i * Math.PI) / 3],
            ),
            t.trim,
          );
      }
    };
    valve(-0.036, 0.395, 0.034, 1);
    valve(0.045, 0.4, 0.025, 2);
    valve(0.03, 0.315, 0.033, 0);
    for (const s of [1, -1]) {
      // From under the block, round over the shoulder, to the tank.
      const pts = [
        V(s * 0.08, 0.3, 0.19),
        V(s * 0.145, 0.27, 0.2),
        V(s * 0.178, 0.36, 0.2),
        V(s * 0.158, 0.49, 0.155),
        V(s * 0.142, 0.565, 0.04),
        V(s * 0.125, 0.53, -0.1),
        V(s * 0.095, 0.44, -0.2),
      ];
      p.add('soft', hose(pts, 0.0195, 26, '#2b211b'));
      const tank: Point[] = [
        [0, 0.36],
        [0.03, 0.352],
        [0.058, 0.325],
        [0.064, 0.29],
        [0.064, 0.06],
        [0.055, 0.03],
        [0.028, 0.008],
        [0, 0],
      ];
      const at = V(s * 0.072, 0.09, -0.235);
      p.add('metal', along([...tank].reverse(), at, V(0, 1, 0)), t.plate);
      for (const y of [0.09, 0.26])
        p.add(
          'metal',
          put(
            new THREE.TorusGeometry(0.066, 0.006, 8, 32),
            [at.x, at.y + y, at.z],
            [Math.PI / 2, 0, 0],
          ),
          t.second,
        );
    }
    neck(p, 0.59, 0.105, t);
  },
  // A small high hull, a grille on one side of it, and under it only his spine and two rods.
  rods(p, t) {
    for (let i = 0; i < 9; i++) {
      const y = 0.0 + i * 0.033;
      const z = -0.02 - 0.03 * Math.sin((i / 8) * Math.PI);
      p.add(
        'metal',
        put(new THREE.CylinderGeometry(0.036, 0.042, 0.02, 20), [0, y, z]),
        i % 2 ? t.second : DARK,
      );
      p.add(
        'metal',
        put(new THREE.CylinderGeometry(0.022, 0.022, 0.034, 14), [0, y + 0.015, z]),
        SOOT,
      );
      p.add(
        'metal',
        put(new THREE.ConeGeometry(0.012, 0.04, 10), [0, y, z - 0.05], [-1.9, 0, 0]),
        t.trim,
      );
    }
    for (const s of [1, -1]) {
      piston(p, V(s * 0.09, -0.01, 0.045), V(s * 0.075, 0.31, 0.06), 0.0085, t.second);
      const loop = [
        V(s * 0.05, 0.02, 0.03),
        V(s * 0.115, 0.08, 0.05),
        V(s * 0.12, 0.2, 0.02),
        V(s * 0.09, 0.32, 0.0),
      ];
      p.add('soft', cord(loop, 0.0065, false, 8, 8), '#1c1410');
    }
    const hull = trunk(
      [
        [0.05, 0.262],
        [0.092, 0.275],
        [0.14, 0.36],
        [0.188, 0.46],
        [0.208, 0.525],
        [0.18, 0.572],
        [0.09, 0.59],
      ],
      3.2,
      0.66,
      0.03,
    );
    p.add('metal', whole(hull, { base: t.plate, worn: '#a06a44', deep: '#1c201a' }));
    const cut = { off: 0, thick: 0.008, bevel: 0.0025, fine: 0.02, cuts: 9 };
    const [x, y, r] = [-0.068, 0.45, 0.054];
    p.add('metal', plate(disc(x, y, r * 1.18), hull.at, cut), t.second);
    p.add('metal', plate(disc(x, y, r), hull.at, { ...cut, off: 0.008, thick: 0.0015 }), SOOT);
    for (let i = -3; i <= 3; i++) {
      const h = Math.sqrt(r * r - (i * 0.0155) ** 2) * 0.97;
      const bar = Array.from({ length: 7 }, (_, k) =>
        hull.at(x + mix(-h, h, k / 6), y + i * 0.0155, 0.011),
      );
      p.add('metal', cord(bar, 0.0036, false, 8, 1), t.trim);
    }
    const flap: Point[] = [
      [0.02, 0.53],
      [0.145, 0.53],
      [0.15, 0.46],
      [0.1, 0.35],
      [0.02, 0.34],
    ];
    p.add('metal', plate(flap, hull.at, cut), t.plate);
    for (const [a, b] of [
      [0.034, 0.518],
      [0.131, 0.518],
      [0.034, 0.354],
      [0.094, 0.36],
    ]) {
      const c = hull.at(a, b, 0.01);
      p.add('metal', put(new THREE.SphereGeometry(0.0052, 10, 7), [c.x, c.y, c.z]), t.trim);
    }
    for (let i = 0; i < 3; i++) {
      const slot: Point[] = [
        [0.056, 0.455 - i * 0.026],
        [0.118, 0.455 - i * 0.026],
        [0.118, 0.445 - i * 0.026],
        [0.056, 0.445 - i * 0.026],
      ];
      p.add(
        'metal',
        plate(slot, hull.at, { ...cut, off: 0.0105, thick: 0.001, bevel: 0.0005 }),
        SOOT,
      );
    }
    // A lid on his back, and ribs to cool him.
    const lid: Point[] = [
      [0.53, 0.54],
      [0.726, 0.54],
      [0.69, 0.36],
      [0.566, 0.36],
    ];
    p.add('metal', plate(lid, hull.at, cut), t.second);
    for (let i = 0; i < 5; i++) {
      const w = 0.078 - i * 0.007;
      const rib = Array.from({ length: 9 }, (_, k) =>
        hull.at(0.628 + mix(-w, w, k / 8), 0.515 - i * 0.032, 0.012),
      );
      p.add('metal', cord(rib, 0.007, false, 8, 1), t.trim);
    }
    neck(p, 0.585, 0.085, t);
  },
};

/** The joint at an elbow: a drum across, dished at both ends. */
export function elbow(p: Piece, r: number, wide: number, colour: string) {
  p.add(
    'metal',
    put(new THREE.CylinderGeometry(r * 0.8, r * 0.8, wide, 24), [0, 0, 0], [0, 0, Math.PI / 2]),
    DARK,
  );
  for (const s of [1, -1])
    p.add(
      'metal',
      along(
        [
          [0, 0.004],
          [r * 0.35, 0.004],
          [r * 0.45, 0.012],
          [r * 0.9, 0.012],
          [r, 0.004],
          [r, -0.008],
        ],
        X((s * wide) / 2),
        X(s),
      ),
      colour,
    );
}

const ARMS: Record<
  RigKind,
  (arm: HungLimb, side: 1 | -1, mats: Mats, t: RigTone) => THREE.Object3D
> = {
  // A thin upper arm under a round cap; below the elbow a drum as thick as his thigh.
  breaker(arm, side, mats, t) {
    const up = new Scrap();
    up.add('metal', put(new THREE.SphereGeometry(0.07, 24, 16), [0, 0, 0]), DARK);
    cap(up, V(side * 0.004, -0.085, 0), V(0.094, 0.13, 0.112), -side * 0.1, 1.55, t.second, t.trim);
    cap(up, V(side * 0.008, -0.03, 0), V(0.118, 0.142, 0.138), -side * 0.16, 1.5, t.plate, t.trim);

    up.add(
      'metal',
      sleeve(
        [
          [0.034, -0.31],
          [0.04, -0.2],
          [0.044, -0.06],
          [0.04, 0],
        ],
        [18, 8],
        worn('#2b211b'),
      ),
    );
    for (const y of [-0.15, -0.2, -0.25])
      up.add(
        'metal',
        put(new THREE.TorusGeometry(0.041, 0.008, 8, 28), [0, y, 0], [Math.PI / 2, 0, 0]),
        t.second,
      );
    for (const z of [1, -1])
      piston(up, V(0, -0.06, z * 0.056), V(0, -0.31, z * 0.05), 0.0085, t.second);
    up.into(arm.group, mats, 'upper arm');

    const low = new Scrap();
    elbow(low, 0.056, 0.104, t.trim);
    const drum: Point[] = [
      [0.04, -0.012],
      [0.062, -0.03],
      [0.084, -0.075],
      [0.098, -0.14],
      [0.103, -0.205],
      [0.103, -0.222],
      [0.095, -0.226],
      [0.095, -0.24],
      [0.109, -0.244],
      [0.112, -0.258],
      [0.112, -0.3],
      [0.106, -0.309],
      [0.086, -0.309],
      [0.082, -0.27],
      [0.02, -0.26],
    ];
    low.add('metal', put(turned(drum, 48), [0, 0, 0], [0, 0, 0], [0.92, 1, 1.05]), t.plate);
    ring(low, (a) => V(Math.sin(a) * 0.104, -0.28, Math.cos(a) * 0.118), 10, 0.0065, t.trim);
    // A plate on the outside with slots in it, and a pipe behind.
    const skin: Skin = (x, y, off) => {
      const r = mix(0.08, 0.103, ease(y, -0.06, -0.19)) + off;
      const a = x / 0.095 + (side * Math.PI) / 2;
      return V(Math.sin(a) * r * 0.92, y, Math.cos(a) * r * 1.05);
    };
    const cut = { off: 0, thick: 0.009, bevel: 0.0025, fine: 0.02, cuts: 9 };
    low.add(
      'metal',
      plate(
        [
          [-0.05, -0.09],
          [0.05, -0.09],
          [0.068, -0.2],
          [-0.068, -0.2],
        ],
        skin,
        cut,
      ),
      t.second,
    );
    for (let i = 0; i < 4; i++) {
      const x = -0.036 + i * 0.024;
      const o: Point[] = [
        [x - 0.005, -0.108],
        [x + 0.005, -0.108],
        [x + 0.0055, -0.183],
        [x - 0.0055, -0.183],
      ];
      low.add('metal', plate(o, skin, { ...cut, off: 0.0105, thick: 0.001, bevel: 0.0005 }), SOOT);
    }
    low.add(
      'soft',
      hose(
        [V(0, 0.03, -0.066), V(0, -0.02, -0.105), V(0, -0.09, -0.115), V(0, -0.15, -0.1)],
        0.017,
        11,
        '#2b211b',
      ),
    );
    low.into(arm.low, mats, 'forearm');
    arm.tip.scale.setScalar(1.55);
    arm.tip.position.y = -0.3;
    return gloves(arm, side, mats, '#211813', t.trim);
  },
  // Quilted leather in thick rolls, a hard cap, a bracer with a dial, and a deep cuff.
  diver(arm, side, mats, t) {
    const roll = (n: number) => (_: number, y: number) =>
      0.0095 * Math.abs(Math.sin(y * n)) ** 0.55;
    const leather = worn('#5a2f22');
    const up = new Scrap();
    up.add(
      'soft',
      sleeve(
        [
          [0.054, -0.335],
          [0.06, -0.24],
          [0.07, -0.12],
          [0.078, -0.03],
          [0.06, 0.045],
          [0.012, 0.07],
        ],
        [32, 84],
        leather,
        roll(84),
      ),
    );
    const skin: Skin = (x, y, off) => {
      const a = (side * Math.PI) / 2 + x / 0.09;
      const r = 0.095 * Math.cos(Math.min(1.2, Math.max(0, y + 0.02) / 0.11)) + off;
      return V(Math.sin(a) * r, y, Math.cos(a) * r);
    };
    const cut = { off: 0.0, thick: 0.01, bevel: 0.003, fine: 0.018, cuts: 9 };
    up.add(
      'metal',
      plate(
        [
          [-0.06, 0.07],
          [0.06, 0.07],
          [0.105, 0],
          [0.085, -0.085],
          [0, -0.115],
          [-0.085, -0.085],
          [-0.105, 0],
        ],
        skin,
        cut,
      ),
      t.plate,
    );
    up.add(
      'metal',
      plate(
        [
          [-0.03, 0.0],
          [0.03, 0.0],
          [0.03, -0.06],
          [0, -0.075],
          [-0.03, -0.06],
        ],
        skin,
        { ...cut, off: 0.011, thick: 0.005 },
      ),
      t.second,
    );
    for (const y of [-0.165, -0.285])
      up.add(
        'soft',
        put(
          new THREE.TorusGeometry(y < -0.2 ? 0.064 : 0.073, 0.0085, 8, 36),
          [0, y, 0],
          [Math.PI / 2, 0, 0],
          [1, 1, 1.4],
        ),
        '#2f1c11',
      );
    up.into(arm.group, mats, 'upper arm');

    const low = new Scrap();
    low.add(
      'soft',
      sleeve(
        [
          [0.05, -0.2],
          [0.062, -0.1],
          [0.06, 0],
          [0.05, 0.03],
        ],
        [32, 48],
        leather,
        roll(84),
      ),
    );
    low.add(
      'metal',
      turned([
        [0.056, -0.118],
        [0.066, -0.12],
        [0.068, -0.13],
        [0.062, -0.215],
        [0.062, -0.225],
        [0.07, -0.232],
        [0.078, -0.285],
        [0.076, -0.292],
        [0.066, -0.29],
        [0.05, -0.24],
      ]),
      t.plate,
    );
    for (const y of [-0.128, -0.23])
      low.add(
        'metal',
        put(
          new THREE.TorusGeometry(y > -0.2 ? 0.067 : 0.068, 0.005, 8, 36),
          [0, y, 0],
          [Math.PI / 2, 0, 0],
        ),
        t.trim,
      );
    const dial = V(side * 0.03, -0.172, 0.056);
    const face = V(side * 0.45, 0, 1);
    low.add(
      'metal',
      along(
        [
          [0, 0.013],
          [0.021, 0.013],
          [0.026, 0.009],
          [0.026, -0.006],
        ],
        dial,
        face,
      ),
      t.trim,
    );
    low.add(
      'glass',
      along(
        [
          [0, 0.0155],
          [0.012, 0.015],
          [0.02, 0.0125],
        ],
        dial,
        face,
      ),
      '#0d0a09',
    );
    low.into(arm.low, mats, 'forearm');
    arm.tip.scale.setScalar(1.12);
    return gloves(arm, side, mats, '#2a1a12', t.trim);
  },
  // Only what an arm needs: a bone, two rods, a shell on each half, wires that hang loose.
  rods(arm, side, mats, t) {
    const up = new Scrap();
    up.add(
      'metal',
      put(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 28), [0, 0, 0], [0, 0, Math.PI / 2]),
      DARK,
    );
    up.add(
      'metal',
      along(
        [
          [0, 0.012],
          [0.02, 0.012],
          [0.026, 0.02],
          [0.05, 0.016],
          [0.06, 0.004],
          [0.06, -0.012],
        ],
        X(side * 0.036),
        X(side),
      ),
      t.trim,
    );
    up.add(
      'metal',
      cord([V(0, -0.02, 0), V(0, -0.17, 0), V(0, -0.32, 0)], 0.017, false, 14, 1),
      STEEL,
    );
    up.add(
      'metal',
      turned([
        [0.03, -0.075],
        [0.047, -0.08],
        [0.051, -0.09],
        [0.047, -0.205],
        [0.043, -0.212],
        [0.028, -0.212],
      ]),
      t.plate,
    );
    up.add(
      'metal',
      put(new THREE.TorusGeometry(0.0495, 0.0045, 8, 32), [0, -0.105, 0], [Math.PI / 2, 0, 0]),
      t.second,
    );
    for (const z of [1, -1])
      piston(up, V(0, -0.2, z * 0.034), V(0, -0.32, z * 0.034), 0.0058, t.second);
    up.add(
      'soft',
      cord(
        [
          V(-side * 0.02, 0.01, -0.05),
          V(side * 0.03, -0.12, -0.085),
          V(side * 0.02, -0.25, -0.075),
          V(0, -0.33, -0.03),
        ],
        0.0055,
        false,
        8,
        8,
      ),
      '#1c1410',
    );
    if (side === 1) {
      // One hard shoulder, on his left only: three caps, one under the other.
      cap(up, V(0.004, -0.105, 0), V(0.068, 0.1, 0.082), -0.1, 1.5, t.second, t.trim);
      cap(up, V(0.008, -0.068, 0), V(0.08, 0.108, 0.094), -0.14, 1.45, t.plate, t.trim);
      cap(up, V(0.012, -0.03, 0), V(0.092, 0.112, 0.106), -0.2, 1.4, t.second, t.trim);
    }
    up.into(arm.group, mats, 'upper arm');

    const low = new Scrap();
    elbow(low, 0.04, 0.062, t.trim);
    low.add(
      'metal',
      cord([V(0, 0, 0), V(0, -0.15, 0), V(0, -0.31, 0)], 0.015, false, 14, 1),
      STEEL,
    );
    // A long square shell that widens to the wrist, open behind, where the rods run.
    const box: Skin = (x, y, off) => {
      const w = mix(0.036, 0.057, ease(y, -0.06, -0.28)) + off;
      const a = x / 0.055 + side * 0.9;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      const r = (Math.abs(s) ** 5 + Math.abs(c) ** 5) ** (-1 / 5);
      return V(s * r * w, y, c * r * w * 1.1);
    };
    const cut = { off: 0, thick: 0.008, bevel: 0.0025, fine: 0.014, cuts: 9 };
    low.add(
      'metal',
      boxed(
        [
          [0.057, -0.288],
          [0.0565, -0.264],
          [0.0535, -0.258],
          [0.0535, -0.24],
          [0.0545, -0.234],
          [0.047, -0.14],
          [0.036, -0.05],
        ],
        1.1,
        t.plate,
      ),
    );
    const band = Array.from({ length: 40 }, (_, k) =>
      box(((k / 40) * TAU - side * 0.9) * 0.055, -0.249, 0.001),
    );
    low.add('metal', cord(band, 0.0058, true, 8, 1), t.second);
    for (let i = 0; i < 3; i++) {
      const y = -0.09 - i * 0.022;
      low.add(
        'metal',
        plate(
          [
            [-0.02, y],
            [0.02, y],
            [0.02, y - 0.009],
            [-0.02, y - 0.009],
          ],
          box,
          { ...cut, off: 0.0015, thick: 0.001, bevel: 0.0005 },
        ),
        SOOT,
      );
    }
    const back = V(-Math.sin(side * 0.9), 0, -Math.cos(side * 0.9));
    for (const s of [0.6, -0.6]) {
      const w = back
        .clone()
        .applyAxisAngle(V(0, 1, 0), s)
        .multiplyScalar(0.032);
      piston(low, w.clone().setY(-0.03), w.clone().setY(-0.31), 0.0062, t.second);
    }
    low.into(arm.low, mats, 'forearm');
    arm.tip.scale.setScalar(1.05);
    return gloves(arm, side, mats, '#2b211b', t.trim);
  },
};

/** A trunk and two arms of a kind, hung on bones; gives back his two fists, left then right. */
export function wearRig(kind: RigKind, b: ReturnType<typeof bones>, mats: Mats) {
  const t = RIG_TONES[kind];
  const p = new Scrap();
  CHEST[kind](p, t);
  const g = new THREE.Group();
  g.userData.rig = kind;
  p.into(g, mats, 'chest');
  b.chest.add(g);
  return ([1, -1] as const).map((s, i) => ARMS[kind](b.arms[i], s, mats, t));
}
