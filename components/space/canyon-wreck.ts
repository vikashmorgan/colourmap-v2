/**
 * What lies broken in the canyon, and the gates of the old mine (docs/specs/drive-canyon-race.md).
 * Asked 2026-12-27: a graveyard of ships "with this shape" (great curved ribs you race through), "a
 * whole broken mothership", "broken in two", and before the cave "a set of round entrances … not
 * just one", with "circular sort of dome-like structures around, which are not the same domes as the
 * ones we have in the game so far". The mothership is a spaceship, a long drum of a hull; it is not
 * the crashed ship of the Rebel town.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import {
  besideCanyon,
  canyonAt,
  canyonEdge,
  canyonHalf,
  canyonProfile,
  drift,
  GRAVES,
  RIBS,
  ROUND,
  ROUNDS,
  type Side,
  WRECK,
} from '@/lib/art/space-canyon-land';
import { beside, RUST, settle, V } from './canyon-mine';
import { Forge, halos, type Tone } from './copper';
import { AIR } from './mars-air';
import { chance } from './mars-land';
import { later } from './slices';

const HALF = Math.PI / 2;
const TAU = Math.PI * 2;
/** Lays a turned shape (which stands on y) along +z. */
const ALONG = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);

/** The mine's gates: pale metal, worn to bone. */
export const BONE: Record<Tone, string> = {
  sand: '#d8c6a6',
  copper: '#b39c7a',
  burnt: '#7d6547',
  iron: '#3a2c20',
};

/* ── The mothership, broken in two ─────────────────────────── */

const HULL = {
  /** Sea-worn green over red lead, both gone dull in the sun (linear). */
  green: new THREE.Color(0.4, 0.44, 0.33),
  red: new THREE.Color(0.5, 0.17, 0.09),
  bare: new THREE.Color(0.52, 0.34, 0.22),
  dark: new THREE.Color(0.035, 0.022, 0.017),
};

/** How far its plates are torn back at an angle round the hull (m). */
const torn = (a: number, seed: number) => {
  const [x, z] = [Math.cos(a) * 3.2 + seed, Math.sin(a) * 3.2];
  return 30 * drift(x, z) ** 1.6 + 15 * drift(x * 3.1, z * 3.1) + 7 * drift(x * 9, z * 9);
};

/** One half of the hull along +z, its torn end at 0. The bow draws in to a blunt nose; the stern
 * keeps its width to the engines. */
function hull(f: Forge, long: number, seed: number, bow: boolean) {
  const [N, M] = [54, 26];
  const wide = (v: number) => {
    const end = bow
      ? Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.42) / 0.58) ** 2.2))
      : 1 - 0.14 * v * v;
    return WRECK.radius * (0.12 + 0.88 * end);
  };
  const point = (i: number, j: number, inn: number) => {
    const a = (i / N) * TAU;
    const z = torn(a, seed) + inn * 0.6 + (long - torn(a, seed)) * (j / M);
    const r = wide(z / long) - inn;
    // A drum with a flat keel, and a shoulder all along each side.
    const flat = 1 - 0.2 * Math.max(0, -Math.sin(a)) ** 6;
    const step = 1 + 0.05 * Math.sign(Math.sin(a * 2)) * (Math.abs(Math.cos(a)) > 0.86 ? 1 : 0);
    return V(Math.cos(a) * r * 1.16 * step, Math.sin(a) * r * 0.92 * flat, z);
  };
  const skin = (inn: number) => {
    const pos: number[] = [];
    const uv: number[] = [];
    const col: number[] = [];
    const c = new THREE.Color();
    for (let i = 0; i < N; i++)
      for (let j = 0; j < M; j++) {
        // Plates are missing near the break, and here and there along it.
        const lost = drift(i * 0.55 + seed, j * 0.8 + seed);
        if (lost > (j < 5 ? 0.66 : 0.86)) continue;
        const q = [
          point(i, j, inn),
          point(i + 1, j, inn),
          point(i, j + 1, inn),
          point(i + 1, j + 1, inn),
        ];
        const order = inn ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2];
        const a = ((i + 0.5) / N) * TAU;
        const up = Math.sin(a);
        const patch = drift(i * 0.31 + seed * 2, j * 0.5);
        if (inn) c.copy(HULL.dark);
        else {
          c.copy(up > -0.22 ? HULL.green : HULL.red);
          c.lerp(HULL.red, up > -0.22 ? 0.75 * THREE.MathUtils.smoothstep(patch, 0.48, 0.72) : 0);
          c.lerp(
            HULL.bare,
            0.8 * THREE.MathUtils.smoothstep(drift(i * 0.7, j * 1.3 + seed), 0.55, 0.8),
          );
          c.multiplyScalar(0.7 + 0.55 * drift(i * 1.7, j * 1.9));
        }
        for (const k of order) {
          const p = q[k];
          pos.push(p.x, p.y, p.z);
          uv.push((i + (k % 2)) * 0.62, (j + (k > 1 ? 1 : 0)) * 1.25);
          col.push(c.r, c.g, c.b);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i));
    g.computeVertexNormals();
    f.add(g, 'burnt', new Float32Array(col));
  };
  skin(0);
  skin(1.8);
  // The frames inside, standing out of the break like ribs.
  for (let k = 0; k < 9; k++) {
    const z = 5 + k * 9;
    const r = wide(z / long) - 1.6;
    const [a0, a1] = k < 3 ? [2.6 + k * 0.5, 7.2 + 0.4 * k] : [0, TAU];
    const n = Math.round((a1 - a0) * 5);
    f.pipe(
      Array.from({ length: n + 1 }, (_, i): [number, number, number] => {
        const a = a0 + ((a1 - a0) * i) / n;
        return [Math.cos(a) * r * 1.14, Math.sin(a) * r * 0.9, z];
      }),
      0.9,
      k % 2 ? 'iron' : 'burnt',
      5,
    );
  }
  const r = chance(31 + seed);
  // Its decks, each broken off at its own place, with walls and beams between.
  for (const [y, from] of [
    [-15, 12],
    [-4, 3],
    [7, 9],
    [17, 20],
  ] as const) {
    const w = 2 * 1.1 * Math.sqrt(Math.max(1, (WRECK.radius - 3) ** 2 - (y / 0.92) ** 2));
    const n = 9;
    for (let i = 0; i < n; i++) {
      const start = from + 20 * r() ** 2;
      f.box(
        [w / n - 0.2, 1.1, 74 - start],
        [(-0.5 + (i + 0.5) / n) * w, y, (74 + start) / 2],
        i % 3 ? 'burnt' : 'iron',
        { plate: 5 },
      );
      if (r() < 0.5)
        f.bar(
          V((-0.5 + (i + 0.5) / n) * w, y + 0.4, start + 6),
          V((-0.5 + (i + 0.8) / n) * w, y - 4 * r(), start - 9 * r()),
          0.5,
          'copper',
        );
    }
    for (let i = 0; i < 4; i++)
      f.box([0.9, 10, 40], [(-0.36 + 0.24 * i) * w, y + 1, 48], 'iron', { plate: 5 });
  }
  // A closed wall deep inside, so the break is dark and not a hole to the sky.
  f.at(0, 0, 74, ALONG, () =>
    f.shaft([WRECK.radius * 0.9, WRECK.radius * 0.9, 1], [0, 0, 0], 'iron', { seg: 30 }),
  );
  // Cables still hanging out of it.
  for (let i = 0; i < 9; i++) {
    const [x, y] = [(r() - 0.5) * 44, -14 + 34 * r()];
    const l = 8 + 20 * r();
    f.pipe(
      [
        [x, y, 12],
        [x + 1, y - 0.5, 2],
        [x + 2 * r(), y - l * 0.5, -3 - 2 * r()],
        [x + 3 * r(), y - l, -2],
      ],
      0.28,
      'iron',
      4,
    );
  }
  // Along its back: a keel of plates, hatches, vents and a railing.
  for (let i = 0; i < 9; i++) {
    const z = 44 + (i * (long * (bow ? 0.5 : 0.86) - 44)) / 9;
    const y = wide(z / long) * 0.92;
    f.box(
      [9 + 4 * r(), 2.6 + 2 * r(), 12],
      [(r() - 0.5) * 8, y - 1, z],
      (['burnt', 'copper', 'iron'] as const)[i % 3],
      { plate: 4 },
    );
  }
  if (!bow) {
    // The tower it was steered from, its mast and a crane that will never lift again.
    const y = WRECK.radius * 0.88;
    f.box([26, 11, 30], [0, y, 78], 'burnt', { taper: 0.92, plate: 5 });
    f.box([20, 8, 21], [0, y + 11, 80], 'copper', { taper: 0.94, plate: 4 });
    f.box([21, 2.2, 0.5], [0, y + 14, 69.2], 'deep');
    f.turned(
      [
        [8, 0],
        [8, 6],
        [8, 6],
        [9.4, 7],
        [9.4, 9],
        [9.4, 9],
        [6, 12],
        [0.01, 13],
      ],
      [0, y + 19, 82],
      'burnt',
      { seg: 24, plate: 3 },
    );
    f.truss(V(0, y + 30, 84), V(4, y + 62, 88), 3, 0.5, 'iron');
    f.truss(V(-6, y + 12, 62), V(-22, y + 34, 6), 4, 0.6, 'burnt');
    f.cable([-22, y + 34, 6], [4, y + 62, 88], 4, 0.25);
    f.cable([-22, y + 34, 6], [-22, y - 4, 4], 0, 0.22);
    f.shaft([5, 5, 22], [15, y, 104], 'burnt', { seg: 20, plate: 4 });
    for (const [x, q, e] of [
      [-14, 7, 13],
      [14, 7, 13],
      [0, -11, 15],
    ])
      f.at(x, q, long - 4, ALONG, () => {
        f.turned(
          [
            [e * 0.7, 0],
            [e * 0.8, 8],
            [e * 0.8, 8],
            [e, 10],
            [e * 1.15, 28],
            [e * 1.15, 28],
            [e, 28],
            [e * 0.5, 9],
          ],
          [0, 0, 0],
          'burnt',
          { seg: 30, plate: 4 },
        );
      });
  } else {
    const y = WRECK.radius * 0.88;
    f.truss(V(3, y - 2, 58), V(14, y + 40, 20), 4, 0.6, 'burnt');
    f.truss(V(3, y - 2, 58), V(-2, y + 30, 70), 3.4, 0.5, 'iron');
    f.cable([14, y + 40, 20], [-2, y + 30, 70], 7, 0.24);
    f.cable([14, y + 40, 20], [15, y + 4, 16], 0, 0.22);
    f.turned(Forge.curve(13, 0.55, 0, HALF, 8), [0, y - 3, 92], 'copper', { seg: 26, plate: 4 });
    // A great dish, tipped over.
    f.at(
      -9,
      y + 6,
      74,
      new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0.6).normalize(), 0.9),
      () =>
        f.turned(
          [
            [0.01, 0],
            [6, 1],
            [11, 4],
            [11.4, 4.2],
            [11, 4.6],
            [5.6, 1.7],
            [0.01, 0.8],
          ],
          [0, 0, 0],
          'burnt',
          { seg: 26, plate: 3 },
        ),
    );
  }
}

function mothership(f: Forge, i: number) {
  const h = WRECK.halves[i];
  const s = WRECK.s;
  const yaw = canyonAt(s).yaw;
  const [x, z] = besideCanyon(s, h.side * WRECK.gap);
  const [fx, fz] = besideCanyon(s, h.side * (WRECK.gap + h.long));
  // Out over the wall, swung along the canyon and climbing toward its far end.
  const go = V(
    fx - x + Math.sin(yaw) * h.skew,
    h.climb,
    fz - z + Math.cos(yaw) * h.skew,
  ).normalize();
  const flat = Math.atan2(go.x, go.z);
  const turn = new THREE.Quaternion()
    .setFromAxisAngle(V(0, 1, 0), flat)
    .multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.asin(go.y)))
    .multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), h.side * 0.2));
  f.at(x, canyonProfile(s, 0) + WRECK.high, z, turn, () => hull(f, h.long, 3 + i * 5, h.side < 0));
}

/* ── The graveyard ─────────────────────────────────────────── */

/** The ribs of a ship whose skin is gone: box beams bowed over the way, some snapped. */
function ribs(f: Forge) {
  const at = (k: number, a: number, inn: number, dz: number): THREE.Vector3 => {
    const q = RIBS[k];
    const [x, z] = besideCanyon(q.s + dz, -Math.cos(a) * (q.half - inn));
    return V(x, canyonProfile(q.s, 0) - 4 + Math.sin(a) ** 0.86 * (q.rise + 4 - inn), z);
  };
  RIBS.forEach((q, k) => {
    const n = 26;
    const [i0, i1] = [Math.round(q.from * n), Math.round(q.to * n)];
    for (const [inn, dz, t] of [
      [0, -2.2, 1.5],
      [0, 2.2, 1.5],
      [4.6, 0, 1.2],
    ] as const) {
      const pts = Array.from({ length: i1 - i0 + 1 }, (_, i): [number, number, number] => {
        const p = at(
          k,
          Math.max(0.001, Math.min(Math.PI - 0.001, ((i0 + i) / n) * Math.PI)),
          inn,
          dz,
        );
        return [p.x, p.y, p.z];
      });
      f.pipe(pts, t, inn ? 'iron' : 'burnt', 5);
    }
    for (let i = i0; i <= i1; i++) {
      const a = Math.max(0.001, Math.min(Math.PI - 0.001, (i / n) * Math.PI));
      f.bar(at(k, a, 0, -2.4), at(k, a, 0, 2.4), 1, i % 3 ? 'burnt' : 'copper');
      f.bar(at(k, a, 0, i % 2 ? -2.2 : 2.2), at(k, a, 4.6, 0), 0.7, 'iron');
    }
    // Plates still riveted to it, and what is left where it snapped.
    const r = chance(90 + k);
    for (let i = i0 + 1; i < i1; i++) {
      if (r() < 0.62) continue;
      const a = (i / n) * Math.PI;
      const [p, u, w] = [
        at(k, a, -1, -2),
        at(k, a + Math.PI / n, -1, -2),
        at(k, a, -1, 7 + 11 * r()),
      ];
      const g = new THREE.BufferGeometry();
      const e = u
        .clone()
        .add(w)
        .sub(p)
        .add(V(0, -2 * r(), 0));
      const face = [p, u, w, u, e, w, p, w, u, u, w, e];
      g.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          face.flatMap((v) => [v.x, v.y, v.z]),
          3,
        ),
      );
      g.setAttribute(
        'uv',
        new THREE.Float32BufferAttribute(
          face.flatMap((_, j) => [(j % 3) * 0.8, (j % 2) * 1.6]),
          2,
        ),
      );
      g.setIndex(face.map((_, j) => j));
      g.computeVertexNormals();
      f.add(g, r() < 0.5 ? 'copper' : 'burnt');
    }
    for (const [i, on] of [
      [i0, q.from > 0],
      [i1, q.to < 1],
    ] as const)
      if (on)
        for (let j = 0; j < 5; j++) {
          const p = at(k, (i / n) * Math.PI, 2 * r(), (r() - 0.5) * 4);
          f.bar(p, p.clone().add(V((r() - 0.5) * 7, -2 - 7 * r(), (r() - 0.5) * 7)), 0.4, 'iron');
          f.cable([p.x, p.y, p.z], [p.x + 5 * (r() - 0.5), p.y - 16 * r() - 5, p.z + 3], 0, 0.16);
        }
  });
  // The long beams from rib to rib that still hold.
  for (const [from, to, a] of [
    [2, 4, 0.5],
    [3, 6, 1.35],
    [6, 8, 2.6],
    [0, 1, 0.9],
    [5, 6, 2.2],
  ] as const)
    for (let k = from; k < to; k++) f.bar(at(k, a, 1.5, 0), at(k + 1, a, 1.5, 0), 1.1, 'burnt');
}

/** An engine block stood on its end where it fell: one great nozzle, three small, looking at you. */
function engine(f: Forge) {
  const s = GRAVES.from + 210;
  beside(f, s, -(canyonEdge(s) + 17), 4, HALF - 0.65, () => {
    const lean = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.12);
    f.at(0, 0, 0, lean, () => {
      f.box([25, 48, 17], [0, -12, -6], 'burnt', { taper: 0.82, plate: 5 });
      f.box([29, 4, 20], [0, 12, -6], 'iron');
      f.box([12, 26, 9], [0, 35, -9], 'copper', { taper: 0.55, plate: 4 });
      const nozzle = (x: number, y: number, r: number) =>
        f.at(x, y, 1, ALONG, () => {
          f.turned(
            [
              [r * 0.9, -2],
              [r, 3],
              [r * 1.12, 8],
              [r * 1.12, 8],
              [r * 0.96, 8],
              [r * 0.62, -1],
              [0.01, -1.5],
            ],
            [0, 0, 0],
            'copper',
            { seg: 28, plate: 3 },
          );
          f.hoop(r * 1.1, 0.5, 6, 'iron', 0, TAU, 28);
        });
      nozzle(0, 24, 9);
      for (const x of [-7, 0.5, 8]) nozzle(x, 6 + Math.abs(x) * 0.2, 3.6);
      for (const x of [-11, 11])
        f.pipe(
          [
            [x, -4, 4],
            [x * 1.1, 14, 6],
            [x * 0.9, 30, 2],
            [x * 0.3, 40, -5],
          ],
          1,
          'burnt',
          8,
        );
      f.truss(V(9, 34, -8), V(15, 70, -10), 3, 0.5, 'iron');
    });
  });
}

/** Everything smaller: hoops of hull half under the sand, tanks, beams, cogs, plates. */
function scrap(f: Forge) {
  const r = chance(1213);
  const n = 74;
  for (let i = 0; i < n; i++) {
    const s = GRAVES.from - 130 + (i / n) * (GRAVES.to - GRAVES.from + 130);
    const side: Side = r() < 0.5 ? -1 : 1;
    const off = side * (canyonEdge(s) + 3 + 11 * r() ** 1.3);
    const kind = Math.floor(r() * 6);
    const size = 0.7 + 1.1 * r() ** 2;
    beside(f, s, off, 0, r() * TAU, () => {
      const tip = new THREE.Quaternion().setFromEuler(
        new THREE.Euler((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9),
      );
      f.at(0, 0, 0, tip, () => {
        if (kind === 0)
          f.at(0, 0, 0, ALONG, () => {
            const [a, l] = [2.2 + 2 * r(), 8 + 12 * r()];
            f.turned(
              [
                [9 * size, 0],
                [9 * size, l],
                [9 * size, l],
                [8.4 * size, l],
                [8.4 * size, 0],
              ],
              [0, 0, 0],
              'burnt',
              { seg: 18, plate: 4, from: 2 + r(), arc: a },
            );
            for (const y of [0.4, l * 0.5, l - 0.4])
              f.hoop(8.8 * size, 0.45, y, 'iron', 2.2, a, 18);
          });
        else if (kind === 1) {
          f.shaft([4 * size, 4 * size, 9 * size], [0, -3, 0], i % 2 ? 'copper' : 'burnt', {
            seg: 18,
            plate: 3,
          });
          f.turned(Forge.curve(4 * size, 0.5, 0, HALF, 5), [0, 9 * size - 3, 0], 'burnt', {
            seg: 18,
          });
          f.hoop(4.1 * size, 0.3, 2, 'iron', 0, TAU, 18);
        } else if (kind === 2)
          for (let k = 0; k < 4; k++)
            f.truss(
              V(-9 + 18 * r(), -2, -6 + 12 * r()),
              V(-12 + 24 * r(), 7 * r(), -9 + 18 * r()),
              1.8,
              0.35,
              'iron',
            );
        else if (kind === 3) {
          // A cog as tall as a house, half sunk.
          const g = 6 * size;
          f.at(0, g * 0.35, 0, ALONG, () => {
            f.turned(
              [
                [g * 0.55, -1],
                [g, -1],
                [g, -1],
                [g, 1],
                [g, 1],
                [g * 0.55, 1],
                [g * 0.55, 1],
                [g * 0.55, -1],
              ],
              [0, 0, 0],
              'burnt',
              { seg: 26, plate: 3 },
            );
            f.round(14, () => f.box([1.7, 1.9, 1.5], [g + 0.5, -0.95, 0], 'iron'));
            f.round(4, () => f.bar(V(0, 0, 0), V(g * 0.6, 0, 0), 0.9, 'iron'));
          });
        } else if (kind === 4)
          for (let k = 0; k < 5; k++)
            f.box(
              [5 + 8 * r(), 0.4, 4 + 5 * r()],
              [(r() - 0.5) * 8, k * 0.7 - 0.6, (r() - 0.5) * 8],
              (['copper', 'burnt', 'iron'] as const)[k % 3],
              { plate: 3 },
            );
        else {
          // A fin or a mast, stuck in the ground like a gravestone.
          f.box([1.4, 17 * size, 6 * size], [0, -3, 0], 'burnt', { taper: 0.45, plate: 3 });
          f.bar(V(0, 4, -3 * size), V(0, 12 * size, 2 * size), 0.5, 'iron');
        }
      });
    });
  }
}

/* ── The round gates, and the round town about them ────────── */

/** One great ring, sunk a little in the sand: thick stepped plates, teeth of machinery inside. */
export function ring(f: Forge, r: number, thick: number, deep: number, seed: number) {
  f.at(0, 0, 0, ALONG, () => {
    const d = deep / 2;
    const o = r + thick;
    f.turned(
      [
        [r, -d * 0.7],
        [r, d * 0.7],
        [r, d * 0.7],
        [r + thick * 0.2, d],
        [r + thick * 0.55, d],
        [r + thick * 0.55, d],
        [r + thick * 0.6, d * 0.72],
        [o * 0.985, d * 0.66],
        [o * 0.985, d * 0.66],
        [o, d * 0.4],
        [o, -d * 0.4],
        [o, -d * 0.4],
        [o * 0.985, -d * 0.66],
        [r + thick * 0.6, -d * 0.72],
        [r + thick * 0.6, -d * 0.72],
        [r + thick * 0.55, -d],
        [r + thick * 0.2, -d],
        [r + thick * 0.2, -d],
        [r, -d * 0.7],
      ],
      [0, 0, 0],
      'copper',
      { seg: 64, plate: 4.6 },
    );
    for (const k of [-1, 1]) {
      f.hoop(r + thick * 0.36, 0.45, k * d * 1.02, 'sand', 0, TAU, 64);
      f.hoop(r + thick * 0.8, 0.35, k * d * 0.72, 'burnt', 0, TAU, 64);
      f.hoop(r - 0.15, 0.3, k * d * 0.5, 'burnt', 0, TAU, 64);
    }
    const c = chance(seed);
    // Blocks, clamps and vents all round it; a few have fallen out.
    f.round(
      28,
      (i) => {
        if (c() < 0.16) return;
        const w = thick * (0.3 + 0.25 * c());
        f.box(
          [w, deep * (0.78 + 0.3 * c()), 3 + 2.6 * c()],
          [r + thick * 0.72, -deep * 0.45, 0],
          i % 4 ? 'sand' : 'burnt',
          { plate: 2.6 },
        );
        if (i % 3 === 0) f.box([1.1, deep * 0.6, 2.2], [r - 0.3, -deep * 0.3, 0], 'iron');
        if (i % 7 === 2) {
          f.box([0.5, 1.2, 3], [r - 1, -0.6, 0], 'window');
          f.lamp(r - 4, 0, 0, 24, 1.1, 8);
        }
      },
      seed,
    );
    f.round(
      9,
      () =>
        f.pipe(
          [
            [o + 0.4, -d * 0.6, -5],
            [o + 1.4, 0, -2],
            [o + 1.4, d * 0.4, 3],
            [o + 0.4, d * 0.6, 6],
          ],
          0.6,
          'burnt',
          6,
        ),
      seed * 2,
    );
  });
}

/** A house of stacked discs: wide eaves, a dark band of windows under each, deck and mast on top. */
export function discs(f: Forge, r: number, floors: number, seed: number) {
  const c = chance(seed);
  let y = -6;
  let w = r;
  f.turned(
    [
      [w * 0.82, y],
      [w * 0.78, y + 7],
      [w * 0.78, y + 7],
      [w * 0.92, y + 9],
    ],
    [0, 0, 0],
    'burnt',
    { seg: 40, plate: 4 },
  );
  y += 9;
  for (let i = 0; i < floors; i++) {
    const h = 4.2 + 2.4 * c();
    // The eave, thick and rounded, like a stone worn by a river.
    f.turned(
      [
        [w * 0.9, y],
        [w * 1.02, y + 0.7],
        [w * 1.05, y + 1.7],
        [w * 1.02, y + 2.6],
        [w * 0.88, y + 3.1],
      ],
      [0, 0, 0],
      i % 2 ? 'sand' : 'copper',
      { seg: 44, plate: 4 },
    );
    f.turned(
      [
        [w * 0.84, y + 3],
        [w * 0.82, y + 3 + h],
      ],
      [0, 0, 0],
      'copper',
      { seg: 40, plate: 3.4 },
    );
    f.turned(
      [
        [w * 0.845, y + 4],
        [w * 0.84, y + 5.6],
      ],
      [0, 0, 0],
      'iron',
      { seg: 40 },
    );
    f.round(
      Math.round(w * 1.1),
      (k) => {
        if (c() < 0.42) f.box([0.5, 1.3, 1.6], [w * 0.843, y + 4.15, 0], 'window');
        else if (k % 3 === 0)
          f.box([1.4, h * 0.9, 1.1], [w * 0.84, y + 3, 0], 'burnt', { plate: 2 });
      },
      c() * 6,
    );
    const a = c() * 6;
    f.lamp(Math.cos(a) * w * 1.15, y + 5, Math.sin(a) * w * 1.15, 20, 1, 7);
    y += 3 + h;
    w *= 0.72 + 0.16 * c();
  }
  f.turned(
    [
      [w * 1.16, y],
      [w * 1.2, y + 0.9],
      [w * 1.1, y + 1.5],
      [0.01, y + 1.7],
    ],
    [0, 0, 0],
    'sand',
    { seg: 40, plate: 4 },
  );
  f.hoop(w * 1.08, 0.14, y + 3.4, 'burnt', 0, TAU, 40);
  f.round(14, () => f.bar(V(w * 1.08, y + 1.4, 0), V(w * 1.08, y + 3.4, 0), 0.13, 'burnt'));
  f.box([w * 0.7, 4.4, w * 0.5], [w * 0.2, y + 1.6, 0], 'copper', { taper: 0.9, plate: 3 });
  f.bar(V(-w * 0.3, y + 1, 0), V(-w * 0.3, y + 17, 0), 0.4, 'iron');
  for (const k of [9, 12.5])
    f.bar(V(-w * 0.3 - 2.6, y + k, 0), V(-w * 0.3 + 2.6, y + k, 0), 0.22, 'iron');
  f.shaft([1.3, 1, 8], [w * 0.45, y + 5, w * 0.1], 'burnt', { seg: 12 });
  f.lamp(-w * 0.3, y + 17.4, 0, 10, 0.8, 6, 2.2);
}

/** Where the round houses stand: metres before the cave, side, how wide, how many floors. */
export const TOWN = [
  { back: 205, side: 1 as Side, r: 19, floors: 4 },
  { back: 176, side: -1 as Side, r: 15, floors: 3 },
  { back: 118, side: 1 as Side, r: 17, floors: 5 },
  { back: 112, side: -1 as Side, r: 20, floors: 4 },
  { back: 40, side: 1 as Side, r: 15, floors: 4 },
  { back: 36, side: -1 as Side, r: 14, floors: 3 },
];

function rounds(f: Forge) {
  ROUNDS.forEach((s, i) => {
    // None stands quite straight; the last sits in the rock.
    const lean = [0.05, -0.035, 0][i];
    beside(f, s, 0, ROUND.lift, [0.06, -0.05, 0][i], () =>
      f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), lean), () =>
        ring(f, ROUND.radius, ROUND.thick + (i === 2 ? 5 : i), 17 + i * 3, 3 + i),
      ),
    );
  });
  const end = ROUNDS[2];
  for (const t of TOWN) {
    const s = end - t.back;
    const off = t.side * (canyonEdge(s) + 3 + t.r);
    beside(f, s, off, 0, t.back, () => discs(f, t.r, t.floors, t.back));
  }
  // Smaller rings that never became gates, on edge among the houses, and pipes from house to house.
  for (const [back, side, r, turn] of [
    [148, 1, 16, 0.5],
    [72, -1, 18, -0.4],
    [80, 1, 13, 1.1],
  ] as const) {
    const s = end - back;
    beside(f, s, side * (canyonEdge(s) + r * 0.7 + 12), r * 0.75, turn, () =>
      ring(f, r, 5, 9, back),
    );
  }
  TOWN.slice(2).forEach((t, i) => {
    const q = TOWN[i];
    const spot = (o: (typeof TOWN)[number]) => {
      const s = end - o.back;
      const [x, z] = besideCanyon(s, o.side * (canyonEdge(s) + 3 + o.r));
      return [x, canyonProfile(s, o.side * (canyonHalf(s) + 13)) + 15, z] as [
        number,
        number,
        number,
      ];
    };
    f.cable(spot(q), spot(t), 7, 0.24);
  });
}

/* ── All of it ─────────────────────────────────────────────── */

export function wreckView(): THREE.Group {
  const group = new THREE.Group();
  const spills: Forge['spills'] = [];
  const lot = (name: string, tones: Record<Tone, string>, build: (f: Forge) => void) =>
    later(() => {
      const f = new Forge(false, tones);
      build(f);
      spills.push(...settle(group, f, name));
    });
  for (const i of [0, 1]) lot('mothership', RUST, (f) => mothership(f, i));
  lot('ribs', RUST, ribs);
  lot('engine', RUST, engine);
  lot('scrap', RUST, scrap);
  lot('rounds', BONE, rounds);
  later(() => group.add(halos(spills, AIR.uAirT)));
  group.position.y = MARS_GROUND;
  return group;
}
