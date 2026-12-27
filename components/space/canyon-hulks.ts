/**
 * The big things that give the canyon its size (docs/specs/drive-canyon-race.md, "Closer to his
 * pictures"). Asked 2026-12-27 with five pictures, "Use this as refs and develop": in the graveyard a
 * torn hull lying on its side, a field of half-buried wrecks, one stood on end and a ring of a ship
 * sunk in the sand; by the start a ribbed dome and a huge rusty machine on the slope; and dark
 * factory towers in the haze behind the walls. The dome and the towers are the Mars Rally's
 * (rally-mines.ts), so both races share them.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import {
  canyonEdge,
  canyonHalf,
  drift,
  GRAVES,
  SHACK,
  type Side,
} from '@/lib/art/space-canyon-land';
import { beside, RUST, settle, V } from './canyon-mine';
import { Forge, halos, type Tone, UMBER } from './copper';
import { AIR } from './mars-air';
import { chance } from './mars-land';
import { hulkTower, mineDome } from './rally-mines';
import { later } from './slices';

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;
const ALONG = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);
const turned = (x: number, y: number, z: number) =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));

/** Old orange paint, most of it gone to rust. */
export const ORANGE: Record<Tone, string> = {
  sand: '#a8683c',
  copper: '#8c4f2c',
  burnt: '#583322',
  iron: '#2e211b',
};

/* ── A hull ────────────────────────────────────────────────── */

export interface Hull {
  long: number;
  r: number;
  seed: number;
  /** A tail with its fin at the far end; without it that end is torn too. */
  tail?: boolean;
  /** How far a wing's stump reaches out, if there is one. */
  wing?: number;
}

/** A ship's hull along +z, its torn mouth at 0: plates off, frames showing, dark inside. */
export function tornHull(f: Forge, { long, r, seed, tail = false, wing = 0 }: Hull) {
  const [N, M] = [r > 8 ? 34 : 20, Math.max(8, Math.round(long / (r > 8 ? 3.4 : 4)))];
  const wide = (v: number) => r * (tail ? 1 - 0.72 * Math.max(0, (v - 0.35) / 0.65) ** 1.6 : 1);
  const jag = (a: number, k: number) =>
    r * 1.5 * drift(Math.cos(a) * 2.6 + seed + k, Math.sin(a) * 2.6) ** 1.4 +
    r * 0.35 * drift(a * 5 + seed, k);
  const at = (i: number, j: number, inn: number) => {
    const a = (i / N) * TAU;
    const from = jag(a, 0);
    const to = tail ? long : long - jag(a, 9);
    const z = from + (to - from) * (j / M);
    const w = wide(z / long) - inn;
    return V(Math.cos(a) * w, Math.sin(a) * w * 0.94, z);
  };
  const tone = new THREE.Color();
  for (const inn of [0, r * 0.07]) {
    const [pos, uv, col]: number[][] = [[], [], []];
    for (let i = 0; i < N; i++)
      for (let j = 0; j < M; j++) {
        const gone = drift(i * 0.6 + seed, j * 0.75 + seed * 2);
        if (gone > (j < 3 || (!tail && j > M - 4) ? 0.7 : 0.84)) continue;
        const q = [at(i, j, inn), at(i + 1, j, inn), at(i, j + 1, inn), at(i + 1, j + 1, inn)];
        // Bone paint over brown rust, a band of dark at its belly.
        const worn = drift(i * 0.5 + seed * 3, j * 0.45);
        if (inn) tone.setRGB(0.05, 0.03, 0.02);
        else
          tone
            .setRGB(0.5, 0.39, 0.28)
            .lerp(new THREE.Color(0.24, 0.115, 0.06), THREE.MathUtils.smoothstep(worn, 0.34, 0.66))
            .multiplyScalar(0.62 + 0.6 * drift(i * 1.9, j * 1.7 + seed));
        for (const k of inn ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2]) {
          pos.push(q[k].x, q[k].y, q[k].z);
          uv.push((i + (k % 2)) * 0.6, (j + (k > 1 ? 1 : 0)) * 1.1);
          col.push(tone.r, tone.g, tone.b);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i));
    g.computeVertexNormals();
    f.add(g, 'sand', new Float32Array(col));
  }
  // Frames and long beams, seen through every hole and standing out of the mouth.
  const every = r * 0.62;
  for (let k = 0; k * every < long * 0.96; k++) {
    const z = 0.4 + k * every;
    f.at(0, 0, z, ALONG, () =>
      f.hoop(
        wide(z / long) - r * 0.11,
        r * 0.035,
        0,
        'burnt',
        k < 2 ? 2.4 : 0,
        k < 2 ? 3.6 : TAU,
        20,
      ),
    );
  }
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * TAU + seed;
    const [z0, z1] = [r * 0.3 * drift(k, seed) - r * 0.2, long * 0.93];
    const p = (z: number) =>
      V(Math.cos(a) * (wide(z / long) - r * 0.12), Math.sin(a) * (wide(z / long) - r * 0.12), z);
    f.bar(p(z0), p(long * 0.4), r * 0.045, 'iron');
    f.bar(p(long * 0.4), p(z1), r * 0.045, 'iron');
  }
  f.box([r * 1.75, r * 0.07, long * 0.8], [0, -r * 0.36, long * 0.12 + long * 0.4], 'burnt', {
    plate: 3,
  });
  const c = chance(seed * 7 + 3);
  for (let k = 0; k < (r > 8 ? 8 : 3); k++) {
    const [x, y, l] = [(c() - 0.5) * r * 1.5, r * (0.8 - 1.1 * c()), r * (0.5 + c())];
    f.pipe(
      [
        [x, y, r * 0.8],
        [x, y - l * 0.2, -r * 0.05],
        [x + c(), y - l, -r * 0.2 * c()],
      ],
      r * 0.02,
      'iron',
      4,
    );
  }
  if (tail) {
    // The fin, swept back, and two small ones flat.
    const fin = (a: number, h: number) =>
      f.at(0, 0, long * 0.86, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a), () => {
        f.box([r * 0.13, h, long * 0.15], [0, r * 0.2, 0], 'sand', { taper: 0.62, plate: 3 });
        f.bar(V(0, r * 0.2, long * 0.08), V(0, h + r * 0.2, long * 0.1), r * 0.05, 'burnt');
        f.box([r * 0.15, h * 0.16, long * 0.11], [0, h * 0.7, 0], 'copper');
      });
    fin(0, r * 2.1);
    fin(HALF + 0.12, r * 1.25);
    fin(-HALF - 0.12, r * 0.8);
  }
  if (wing)
    f.at(r * 0.85, -r * 0.25, long * 0.42, turned(0, -0.35, 0.06), () => {
      f.box([wing, r * 0.16, long * 0.2], [wing / 2, 0, 0], 'sand', { plate: 4 });
      f.box([wing * 0.8, r * 0.1, long * 0.06], [wing * 0.45, r * 0.02, -long * 0.12], 'burnt');
      for (let k = 0; k < 4; k++)
        f.bar(
          V(wing * 0.98, r * 0.06, long * (k * 0.05 - 0.08)),
          V(wing * (1.06 + 0.14 * drift(k, seed)), 0, long * (k * 0.05 - 0.07)),
          r * 0.04,
          'iron',
        );
      f.at(wing * 0.5, -r * 0.2, -long * 0.06, ALONG, () =>
        f.shaft([r * 0.3, r * 0.24, long * 0.2], [0, 0, 0], 'burnt', { seg: 14, plate: 2 }),
      );
    });
}

/* ── The graveyard's great ones ────────────────────────────── */

export interface Hulk extends Hull {
  s: number;
  side: Side;
  /** How far out from the foot of the wall, and up from the sand there. */
  out: number;
  up: number;
  /** Nose down, turned, rolled. */
  tilt: [number, number, number];
}

const G = GRAVES.from;
/** What lies there by name: the torn one on its side, and the one stood on end. */
export const GREAT: Record<'torn' | 'stood', Hulk> = {
  torn: {
    s: G + 100,
    side: -1,
    out: 17,
    up: 8,
    tilt: [0.06, -0.42, 1.1],
    long: 92,
    r: 17,
    seed: 4,
    tail: true,
    wing: 34,
  },
  stood: {
    s: G + 330,
    side: -1,
    out: 18,
    up: 40,
    tilt: [1.2, 0.7, 0.5],
    long: 104,
    r: 15,
    seed: 9,
    tail: true,
    wing: 24,
  },
};

/** The round ship, sunk in the sand on the other side. */
const RING_AT = { s: G + 215, side: 1 as Side, out: 17, r: 34 };

/** The field: small ships lying where they came down, most of each under the sand. */
export const FIELD: Hulk[] = (() => {
  const r = chance(808);
  return Array.from({ length: 15 }, (_, i) => {
    const long = 20 + 18 * r();
    return {
      s: G + 14 + i * 29 + 10 * r(),
      side: (i % 2 ? 1 : -1) as Side,
      out: 4 + 13 * r(),
      up: -0.5 + 2.5 * r(),
      tilt: [(r() - 0.35) * 0.5, r() * TAU, (r() - 0.5) * 2] as [number, number, number],
      long,
      r: 3.4 + 2.2 * r(),
      seed: 20 + i,
      tail: r() < 0.7,
      wing: r() < 0.7 ? 8 + 8 * r() : 0,
    };
  }).filter((h) =>
    [...Object.values(GREAT), { ...RING_AT, long: 70 }].every(
      (g) => g.side !== h.side || Math.abs(g.s - h.s) > 40,
    ),
  );
})();

function hulk(f: Forge, h: Hulk) {
  beside(f, h.s, h.side * (canyonEdge(h.s) + h.out), h.up, 0, () =>
    f.at(0, 0, 0, turned(...h.tilt), () => {
      // Turned about its middle.
      f.at(0, 0, -h.long / 2, 0, () => tornHull(f, h));
    }),
  );
}

/** The round one: a ship like a wheel, a hole through its middle, half under the sand. */
function wheel(f: Forge) {
  const { s, side, out, r } = RING_AT;
  beside(f, s, side * (canyonEdge(s) + out), r * 0.36, 0, () =>
    f.at(0, 0, 0, turned(-1.02, side * 0.9, side * 0.2), () => {
      const hole = r * 0.42;
      f.turned(
        [
          [hole, -1.5],
          [hole, 3.4],
          [hole, 3.4],
          [hole * 1.12, 5.2],
          [hole * 1.45, 5.4],
          [hole * 1.45, 5.4],
          [hole * 1.55, 4],
          [r * 0.9, 1.9],
          [r * 0.9, 1.9],
          [r * 0.94, 2.6],
          [r, 1.4],
          [r, -0.8],
          [r * 0.94, -2],
          [r * 0.9, -1.6],
          [hole * 1.3, -4.4],
          [hole, -1.5],
        ],
        [0, 0, 0],
        'sand',
        { seg: 72, plate: 5 },
      );
      for (const k of [0.72, 0.82]) f.hoop(r * k, 0.4, 5.2 - (k - 0.6) * 11, 'burnt', 0, TAU, 60);
      f.hoop(hole * 0.98, 0.7, 0.8, 'iron', 0, TAU, 44);
      const c = chance(55);
      f.round(26, (i) => {
        // Panels, vents and dark windows round it; some have fallen out.
        if (c() < 0.2) return;
        f.box([r * 0.2, 0.7, 2.4 + 2 * c()], [r * 0.68, 2.9, 0], i % 3 ? 'copper' : 'burnt', {
          plate: 2,
        });
        if (i % 2) f.box([1.2, 1.5, 3.2], [hole * 1.38, 4.6, 0], 'iron');
        if (i % 5 === 0) f.bar(V(hole * 1.5, 5, 0), V(r * 0.95, 2.8, 0), 0.7, 'iron');
      });
      // What is left of its spokes.
      for (const a of [0.4, 2.5, 4.4])
        f.at(0, 0, 0, a, () => f.truss(V(hole, 1, 0), V(hole * 0.25, -1, 1), 2, 0.4, 'iron'));
      f.truss(V(r * 0.5, 4, 4), V(r * 0.62, 19, 6), 2.2, 0.4, 'iron');
    }),
  );
}

/* ── By the start ──────────────────────────────────────────── */

/** Where the machine stands, on the slope across from the shack. */
export const CRAWLER = { s: SHACK.s + 128, side: -SHACK.side as Side, out: 13 };

/** The machine: a rusty orange house on tracks, climbing the slope, decks and pipes all round it. */
export function crawler(f: Forge) {
  // Its front is +x. Tracks first, each as long as the shack.
  for (const z of [-13, 13]) {
    f.box([46, 7, 8], [0, 0, z], 'iron', { plate: 3 });
    for (const x of [-23, 23])
      f.at(x, 3.5, z - 4, ALONG, () => f.shaft([3.6, 3.6, 8], [0, 0, 0], 'iron', { seg: 16 }));
    for (let k = 0; k < 15; k++) {
      f.box([1.5, 1.1, 9], [-22 + k * 3.15, 6.7, z], 'burnt');
      f.box([1.5, 1.1, 9], [-22 + k * 3.15, -0.7, z], 'burnt');
    }
    for (let k = 0; k < 5; k++)
      f.at(-17 + k * 8.5, 3.4, z + (z < 0 ? -4.6 : 3.6), ALONG, () =>
        f.shaft([2.4, 2.4, 1], [0, 0, 0], 'burnt', { seg: 14 }),
      );
  }
  f.box([48, 4, 38], [0, 8, 0], 'burnt', { plate: 5 });
  // The house: great blocks of old orange plate, one on another.
  f.box([40, 17, 28], [-3, 12, 0], 'copper', { taper: 0.95, plate: 4 });
  f.box([30, 13, 25], [-7, 29, 0], 'sand', { taper: 0.92, plate: 4 });
  f.box([15, 10, 18], [-11, 42, 0], 'copper', { taper: 0.9, plate: 3.4 });
  f.box([12, 11, 20], [20, 12, 0], 'sand', { taper: 0.8, plate: 3 });
  f.box([0.6, 3, 15], [24.8, 18, 0], 'window');
  for (const z of [-5, 0, 5]) f.box([0.9, 3.2, 0.5], [25, 17.9, z], 'iron');
  // Ribs, hatches and vents hung on its sides.
  const c = chance(414);
  for (const z of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      f.box([1.3, 15, 1.4], [-20 + k * 5.6, 12.6, z * 14.1], 'burnt', { taper: 0.9 });
      if (c() < 0.7)
        f.box([3.6, 3 + 4 * c(), 1.6], [-17 + k * 5.6, 15 + 5 * c(), z * 14.2], 'iron', {
          plate: 1.4,
        });
      if (c() < 0.6) f.box([1.8, 1.5, 0.6], [-17 + k * 5.6, 24.6, z * 14.1], 'window');
    }
    // Decks with railings, one over the other, and a stair between them.
    for (const [y, w, d] of [
      [27, 42, 15.2],
      [41.5, 31, 13.6],
    ]) {
      f.box([w, 0.6, 4], [-5, y, z * d], 'iron', { plate: 3 });
      for (let k = 0; k <= 8; k++)
        f.bar(
          V(-5 - w / 2 + (k * w) / 8, y, z * (d + 1.9)),
          V(-5 - w / 2 + (k * w) / 8, y + 2.6, z * (d + 1.9)),
          0.18,
          'copper',
        );
      for (const h of [1.4, 2.6])
        f.bar(
          V(-5 - w / 2, y + h, z * (d + 1.9)),
          V(-5 + w / 2, y + h, z * (d + 1.9)),
          0.16,
          'copper',
        );
    }
    f.bar(V(14, 12, z * 17), V(-2, 27, z * 17), 0.9, 'iron');
    f.pipe(
      [
        [-24, 13, z * 11],
        [-26, 24, z * 11],
        [-24, 34, z * 9],
        [-16, 41, z * 8],
      ],
      1.5,
      'burnt',
      10,
    );
    f.lamp(20, 26, z * 13, 26, 1.1, 8);
  }
  // Chimneys, a mast, and the arm with its cutting drum down at the rock.
  for (const [x, z, h] of [
    [-14, -5, 16],
    [-14, 0, 20],
    [-14, 5, 14],
  ]) {
    f.shaft([1.8, 1.4, h], [x, 50, z], 'burnt', { seg: 14 });
    f.hoop(1.7, 0.3, 50 + h * 0.8, 'copper');
  }
  f.truss(V(-6, 51, 7), V(-6, 84, 7), 2.6, 0.45, 'iron');
  f.lamp(-6, 85, 7, 14, 0.8, 6, 2.4);
  f.cable([-6, 82, 7], [50, 30, 0], 6, 0.24);
  for (const z of [-6, 6]) f.truss(V(18, 24, z), V(50, 26, z), 4, 0.7, 'copper');
  f.at(50, 25, -9, ALONG, () => {
    f.shaft([8, 8, 18], [0, 0, 0], 'burnt', { seg: 24, plate: 3 });
    for (const y of [2, 7, 12, 16])
      f.round(12, () => f.box([2.4, 1.2, 1.6], [8.6, y, 0], 'iron'), y);
  });
}

function start(f: Forge) {
  const near = (s: number, out: number, build: () => void) =>
    beside(f, s, SHACK.side * (canyonHalf(s) + out), 4, 0, build, true);
  // The great ribbed dome behind the shack, and two low ones like pods.
  near(SHACK.s + 82, 40, () => mineDome(f, 30, 61, 0.85));
  near(SHACK.s + 44, 50, () => mineDome(f, 17, 62, 1));
  near(SHACK.s - 56, 36, () => mineDome(f, 13, 63, 0.75));
}

/* ── In the haze ───────────────────────────────────────────── */

/** The dark works behind the graveyard's low walls: along it, out from the way, how wide, how high. */
export const TOWERS: [number, number, number, number][] = [
  [-20, 150, 26, 150],
  [30, 190, 34, 205],
  [88, 165, 22, 128],
  [210, 178, 30, 176],
  [262, 205, 24, 226],
  [330, 168, 28, 140],
  [60, -196, 30, 168],
  [150, -178, 22, 132],
  [240, -205, 34, 214],
  [400, -190, 26, 160],
];

function haze(f: Forge) {
  TOWERS.forEach(([along, off, w, h], i) => {
    // Turned to face the way.
    beside(f, G + along, off, -20, off > 0 ? Math.PI : 0, () => hulkTower(f, 0, 0, w, h, 300 + i));
  });
}

/* ── All of it ─────────────────────────────────────────────── */

export function hulksView(): THREE.Group {
  const group = new THREE.Group();
  const spills: Forge['spills'] = [];
  const lot = (name: string, tones: Record<Tone, string>, build: (f: Forge) => void) =>
    later(() => {
      const f = new Forge(false, tones);
      build(f);
      spills.push(...settle(group, f, name));
    });
  for (const h of Object.values(GREAT)) lot('great', RUST, (f) => hulk(f, h));
  lot('field', RUST, (f) => {
    for (const h of FIELD) hulk(f, h);
  });
  lot('wheel', RUST, wheel);
  lot('domes', UMBER, start);
  lot('crawler', ORANGE, (f) => {
    const { s, side, out } = CRAWLER;
    // Nose down along the way, its drum short of where they race.
    beside(f, s, side * (canyonEdge(s) + out), -2, 1.36, () =>
      f.at(0, 0, 0, turned(0, 0, -0.42), () => crawler(f)),
    );
  });
  lot('haze', UMBER, haze);
  later(() => group.add(halos(spills, AIR.uAirT)));
  group.position.y = MARS_GROUND;
  return group;
}
