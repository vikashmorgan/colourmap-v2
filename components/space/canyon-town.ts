/**
 * The town in the canyon (docs/specs/drive-canyon-race.md, "Where people live"): dark stacks of
 * terraces under great flat domes with a market of sails and sheds below, blocks of old machinery people moved into, half domes out of the cliff with
 * walks between them, and thin towers. Asked 2026-12-28: "dark metal domes with terraces in some part
 * of the canyon, like a zone of inhabitation, and buildings inspired by the images I gave you". Where
 * they stand is lib/art/space-canyon-town.ts; the dome is the Mars Rally's (rally-mines.ts).
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { besideCanyon, canyonAt, canyonProfile, faceAt } from '@/lib/art/space-canyon-land';
import { HOMES, type Home, homeOff, ledgesOf, PITCHES } from '@/lib/art/space-canyon-town';
import { CampForge, GOODS, settleCamp, shed, tent } from './canyon-camp';
import { beside, rail, V } from './canyon-mine';
import { Forge, halos, type Tone } from './copper';
import { AIR } from './mars-air';
import { chance } from './mars-land';
import { later } from './slices';
import { stall } from './town-kit';

/** Dark metal, brown where the dust lies on it. */
export const DARK: Record<Tone, string> = {
  sand: '#5f4e3c',
  copper: '#3d2f26',
  burnt: '#2a201b',
  iron: '#1a1512',
};
/** The machine blocks: the same metal under old orange paint. */
const PAINTED: Record<Tone, string> = {
  sand: '#6a4329',
  copper: '#50301f',
  burnt: '#33241c',
  iron: '#1d1714',
};

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
/** Which way a home looks: its -x to the way. */
const turnOf = (h: Home) => (h.side > 0 ? 0 : Math.PI);

/** A railing round a deck, open where the stairs come up. */
function ring(f: Forge, r: number, y: number, open = 0.16) {
  const [from, arc] = [Math.PI + open, TAU - open * 2];
  for (const h of [1.1, 2.2]) f.hoop(r, 0.13, y + h, 'sand', from, arc, 40);
  const n = Math.round(r * 1.5);
  for (let i = 0; i <= n; i++) {
    const a = from + (arc * i) / n;
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    f.bar(V(x, y, z), V(x, y + 2.2, z), 0.14, 'iron');
  }
}

/** Gold windows in the side of a drum that looks to the way, dark ones among them. */
function panes(f: Forge, r: number, y: number, h: number, seed: number) {
  const n = Math.max(6, Math.round(r * 0.85));
  const c = chance(seed);
  for (let i = 0; i < n; i++) {
    const a = Math.PI + ((i - (n - 1) / 2) / n) * 3.9;
    const lit = c() < 0.72;
    const wide = Math.min(2.6, (r * 3.9) / n - 0.7);
    f.at(Math.cos(a) * r, y, Math.sin(a) * r, -a, () => {
      f.box([0.35, h, wide], [0.05, 0, 0], lit ? 'window' : 'iron');
      f.box([0.6, 0.25, wide + 0.5], [0.1, h, 0], 'sand');
    });
  }
}

/** Small lights scattered over a face that looks to the way: most warm, a few pale. */
function specks(
  f: CampForge,
  x: number,
  [z0, z1]: number[],
  [y0, y1]: number[],
  n: number,
  c: () => number,
) {
  for (let i = 0; i < n; i++) {
    const at: [number, number, number] = [x, y0 + (y1 - y0) * c(), z0 + (z1 - z0) * c()];
    const row = c() < 0.3;
    const put = () => f.box([0.3, 0.34, row ? 3 + 4 * c() : 0.5 + 0.5 * c()], at, 'neon');
    if (c() < 0.25) f.glowing('#ffe9c8', put);
    else put();
  }
}

/** A great flattened dome like a saucer: its belly, a thick rim with a line of light, plates over
 * it and what grows on its top. Its middle is the rim's height. */
export function saucer(f: CampForge, r: number, seed: number) {
  const c = chance(seed);
  const seg = 48;
  f.turned(
    [
      [r * 0.3, -r * 0.42],
      [r * 0.62, -r * 0.31],
      [r * 0.86, -r * 0.17],
      [r * 0.97, -r * 0.06],
      [r * 0.97, -r * 0.06],
      [r, -r * 0.04],
      [r, r * 0.02],
      [r, r * 0.02],
      [r * 0.965, r * 0.035],
    ],
    [0, 0, 0],
    'burnt',
    { seg, plate: 3.4 },
  );
  f.turned(Forge.curve(r * 0.965, 0.36, 0.09, HALF, 12), [0, 0, 0], 'copper', { seg, plate: 3.8 });
  f.hoop(r * 0.975, 0.16, r * 0.045, 'neon', 0, TAU, seg);
  f.hoop(r * 0.9, 0.3, r * 0.15, 'iron', 0, TAU, seg);
  f.hoop(r * 0.64, 0.3, r * 0.262, 'iron', 0, TAU, seg);
  // Broken lines of lit rooms round the belly and the shoulder.
  for (const [k, y, n] of [
    [0.985, -0.075, 30],
    [0.8, -0.215, 22],
    [0.79, 0.225, 18],
  ])
    f.round(
      n,
      () => {
        if (c() < 0.45) return;
        f.box([0.4, 0.4, 1 + 1.6 * c()], [r * k, r * y, 0], 'neon');
      },
      seed + n,
    );
  // Boxes, hatches and vents over its top.
  f.round(
    13,
    () => {
      const u = 0.25 + 0.5 * c();
      const y = r * 0.965 * 0.36 * Math.sqrt(1 - u * u);
      f.box(
        [1.4 + 2 * c(), 0.9 + c(), 1.4 + 2.4 * c()],
        [r * 0.965 * u, y - 0.5, 0],
        c() < 0.5 ? 'burnt' : 'iron',
        { plate: 2 },
      );
    },
    seed * 1.7,
  );
  const top = r * 0.345;
  f.shaft([r * 0.2, r * 0.16, r * 0.07], [0, top - 0.4, 0], 'iron', { seg: 22 });
  for (const [x, z, h] of [
    [0, 0, 0.42],
    [r * 0.1, r * 0.07, 0.24],
    [-r * 0.06, -r * 0.11, 0.3],
  ])
    f.bar(V(x, top, z), V(x, top + r * h, z), 0.2, 'iron');
  f.lamp(0, top + r * 0.43, 0, 12, 0.8, 5, 2.4);
}

/** A stack of dark ledges built one over the other against the rock, a market in the shade under the
 * lowest, pale sails before it, and a great flat dome on top that leans out over everything. Asked
 * 2026-12-28: "Show me those darkest flatter domes w terraces  to shacks n tents below". */
export function terraces(f: CampForge, r: number, seed: number) {
  const c = chance(seed);
  const ledges = ledgesOf(r);
  // The foot stands far back, so there is room under the first ledge.
  f.box([r * 1.2, ledges[0].y + 11, r * 2.1], [r * 0.3, -11, 0], 'iron', { plate: 5 });
  specks(f, -r * 0.31, [-r, r], [2.5, ledges[0].y - 2.5], 16, c);
  ledges.forEach((l, i) => {
    const next = ledges[i + 1]?.y ?? l.y + r * 0.24;
    const high = next - l.y;
    // The ledge itself: a thick lip with a dark line of light under it.
    f.box(
      [l.out + r * 0.8, 1.3, l.half * 2],
      [(r * 0.8 - l.out) / 2, l.y - 1.3, 0],
      i % 2 ? 'copper' : 'burnt',
      { plate: 4 },
    );
    f.box([0.7, 2.2, l.half * 2 + 0.8], [-l.out - 0.1, l.y - 1.9, 0], 'iron', { plate: 6 });
    rail(f, -l.out + 0.4, l.y, -l.half * 0.97, l.half * 0.97);
    // The rooms behind it, in blocks that stand out and back, some hanging over the edge.
    let z = -l.half * 0.96;
    while (z < l.half * 0.9) {
      const w = Math.min(l.half * 0.96 - z, r * (0.18 + 0.3 * c()));
      const face = l.out - r * (0.2 + 0.2 * c());
      const h = high * (0.72 + 0.34 * c());
      const tone = (['burnt', 'iron', 'copper', 'burnt'] as const)[Math.floor(c() * 4)];
      f.box([face + r * 0.8, h, w * 0.97], [(r * 0.8 - face) / 2, l.y - 0.2, z + w / 2], tone, {
        plate: 3.4,
        taper: 0.98,
      });
      if (c() < 0.55) {
        // A wide dark window with the light on, under its own hood.
        const lit = c() < 0.55;
        f.box(
          [0.5, high * 0.2, w * 0.6],
          [-face - 0.05, l.y + high * 0.34, z + w / 2],
          lit ? 'window' : 'iron',
        );
        f.box([1.3, 0.35, w * 0.7], [-face - 0.4, l.y + high * 0.57, z + w / 2], 'copper');
      }
      if (c() < 0.4)
        f.box(
          [2.2 + 2 * c(), 2 + 2 * c(), w * 0.4],
          [-face - 0.8, l.y + high * 0.5 * c(), z + w * (0.25 + 0.5 * c())],
          'copper',
          { plate: 2 },
        );
      specks(
        f,
        -face - 0.2,
        [z + 1, z + w - 1],
        [l.y + 1.5, l.y + h - 0.8],
        Math.round(w * 0.35),
        c,
      );
      z += w;
    }
    // Struts under it, pipes down past it.
    for (const k of [-0.8, -0.3, 0.35, 0.85]) {
      const q = k * l.half;
      f.bar(V(-l.out + 0.8, l.y - 1.4, q), V(-l.out * 0.45, l.y - high * 0.8, q), 0.5, 'iron');
    }
    f.lamp(-l.out + 1, l.y + 3, l.half * (c() - 0.5) * 1.4, 24, 0.8, 6);
  });
  for (const [k, w] of [
    [-0.92, 0.8],
    [0.5, 0.55],
    [0.98, 1],
  ])
    f.pipe(
      [
        [-r * 0.5, r * 1.3, k * r],
        [-r * 0.9, r * 1.1, k * r * 1.03],
        [-r * 0.92, r * 0.5, k * r * 1.04],
        [-r * 0.6, -3, k * r * 1.05],
      ],
      w,
      'copper',
      7,
    );
  // The neck and the dome, leaning out toward the way.
  const y = ledges[3].y + r * 0.62;
  f.shaft([r * 0.5, r * 0.36, r * 0.46], [-r * 0.05, ledges[3].y + r * 0.1, 0], 'iron', {
    seg: 26,
    plate: 3,
  });
  f.at(
    -r * 0.12,
    y,
    r * 0.05,
    new THREE.Quaternion().setFromEuler(new THREE.Euler((c() - 0.5) * 0.05, 0, 0.05)),
    () => saucer(f, r * 0.96, seed + 1),
  );
  if (r > 22)
    f.at(r * 0.12, y - r * 0.14, (c() < 0.5 ? -1 : 1) * r * 1.02, 0, () => {
      f.shaft([r * 0.2, r * 0.14, r * 0.5], [0, -r * 0.62, 0], 'iron', { seg: 18, plate: 3 });
      saucer(f, r * 0.44, seed + 2);
    });
  market(f, r, seed);
}

/** The market under the first ledge and before it: long pale sails, stalls, tents and shacks. */
function market(f: CampForge, r: number, seed: number) {
  const c = chance(seed + 77);
  const y = ledgesOf(r)[0].y - 2;
  const dyes = ['beige', 'linen', 'beige', 'faded'] as const;
  for (let i = 0; i < 4; i++) {
    const [a, b] = [r * (-1.08 + 0.54 * i), r * (-1.08 + 0.54 * i + 0.5)];
    const [low, out] = [3.7 + 1.3 * c(), -r * (1.12 + 0.05 * c()) - 1.5];
    f.sail(
      [V(-r * 0.98, y, a), V(-r * 0.98, y - 0.6, b), V(out, low, b + 1), V(out, low + 0.7, a - 1)],
      1.6,
      dyes[(i + seed) % 4],
    );
    for (const z of [a - 1, b + 1]) f.bar(V(out, -3, z), V(out, low + 1, z), 0.22, 'iron');
  }
  for (let i = 0; i < 5; i++) {
    const z = r * (-0.9 + 0.45 * i) + 2 * (c() - 0.5);
    const x = -r * (0.62 + 0.2 * c());
    if (i % 5 === 3) f.at(x - 1, 0, z, 0, () => tent(f, 3.2 + c(), 4.6 + c(), seed + i));
    else if (i % 5 === 1) f.at(x + 1, 0, z, 0, () => shed(f, 5 + 2 * c(), seed + i));
    else
      f.at(x, 0, z, Math.PI, () =>
        f.at(0, 0, 0, 0, () => stall(f, dyes[(i + 1) % 4], GOODS, seed + i)),
      );
  }
  // Lamps on a wire all along it.
  const n = Math.round(r * 0.55);
  for (let i = 0; i <= n; i++) {
    const z = r * (-1 + (2 * i) / n);
    const sag = 0.7 * Math.sin((i / n) * Math.PI * 4) ** 2;
    f.shaft([0.22, 0.32, 0.5], [-r * 0.9, y - 1 - sag, z], 'neon', { seg: 7 });
    if (i % 3 === 1) f.lamp(-r * 0.9, y - 1.4 - sag, z, 20, 1.3, 3.6);
  }
}

/** A tall block of old machinery on legs, leaning a little, with balconies, pipes and lit rooms. */
export function works(f: Forge, r: number, seed: number) {
  const c = chance(seed);
  const lean = new THREE.Quaternion().setFromEuler(
    new THREE.Euler((c() - 0.5) * 0.06, 0, 0.035 + 0.03 * c()),
  );
  const legs = r * 0.5;
  for (const x of [-0.75, 0.75])
    for (const z of [-0.8, 0.8]) {
      f.bar(V(x * r * 1.1, -9, z * r * 1.1), V(x * r * 0.9, legs + 2, z * r * 0.9), 1.6, 'iron');
      f.box([4.4, 3, 4.4], [x * r * 1.08, -2, z * r * 1.08], 'burnt', { taper: 0.8, plate: 2 });
    }
  f.truss(V(-r * 0.8, 1, -r * 0.8), V(-r * 0.7, legs, r * 0.7), 1.8, 0.4, 'burnt');
  f.at(0, legs, 0, lean, () => {
    let y = 0;
    let wide = r * 0.92;
    let z0 = 0;
    for (let i = 0; i < 4; i++) {
      const high = r * (0.42 + 0.3 * c());
      const long = wide * (0.95 + 0.3 * c());
      f.box(
        [wide * 2, high, long * 2],
        [0, y, z0],
        (['copper', 'burnt', 'sand', 'copper'] as const)[i],
        {
          taper: 0.97,
          plate: 4,
        },
      );
      f.box([wide * 2.14, 0.9, long * 2.1], [0, y + high - 0.5, z0], 'iron', { plate: 5 });
      // Boxes, fins and vents hung on the face, and between them the rooms with their light on.
      const face = -wide - 0.1;
      for (let k = 0; k < 6; k++) {
        const z = z0 + (c() * 2 - 1) * long * 0.8;
        const h = high * (0.2 + 0.4 * c());
        f.box(
          [0.8 + 1.6 * c(), h, 1.4 + 3 * c()],
          [face, y + c() * (high - h), z],
          k % 2 ? 'burnt' : 'iron',
        );
      }
      const n = 4 + Math.floor(3 * c());
      for (let k = 0; k < n; k++) {
        if (c() < 0.3) continue;
        const z = z0 + ((k + 0.5) / n - 0.5) * long * 1.7;
        f.box([0.5, high * 0.24, 1.7], [face - 0.1, y + high * 0.5, z], 'window');
        f.box([0.9, 0.3, 2.3], [face - 0.2, y + high * 0.75, z], 'iron');
      }
      if (i < 3) {
        // A balcony on its brackets, one end farther out than the other.
        const [a, b] = [z0 - long * (0.4 + 0.5 * c()), z0 + long * (0.4 + 0.5 * c())];
        f.box([3.4, 0.4, b - a], [face - 1.6, y + high * 0.2, (a + b) / 2], 'burnt', { plate: 2 });
        rail(f, face - 3.2, y + high * 0.2 + 0.4, a, b);
        for (const z of [a + 1, b - 1])
          f.bar(V(face - 3, y + high * 0.2, z), V(face, y - high * 0.1, z), 0.35, 'iron');
        f.lamp(face - 3, y + high * 0.2 + 3.4, a + 1.5, 22, 1.2, 7);
      }
      y += high;
      wide *= 0.78 + 0.14 * c();
      z0 += (c() - 0.5) * r * 0.3;
    }
    // Pipes down its sides, a crane's arm and the mast.
    for (const k of [-1, 1])
      f.pipe(
        [
          [-r * 0.5, y * 0.9, k * r * 0.5],
          [-r * 0.7, y * 0.86, k * r * 1.1],
          [-r * 0.7, y * 0.4, k * r * 1.16],
          [-r * 0.6, -legs, k * r * 1.2],
        ],
        0.7,
        k > 0 ? 'copper' : 'iron',
        8,
      );
    f.truss(V(0, y, z0), V(-r * 1.25, y + r * 0.42, z0 + r * 0.5), 1.6, 0.35, 'copper');
    f.bar(
      V(-r * 1.25, y + r * 0.42, z0 + r * 0.5),
      V(-r * 1.25, y - r * 0.5, z0 + r * 0.5),
      0.12,
      'iron',
    );
    f.shaft([1.3, 1, 1.8], [-r * 1.25, y - r * 0.62, z0 + r * 0.5], 'burnt', { seg: 10 });
    f.bar(V(r * 0.2, y, z0), V(r * 0.2, y + r * 1.1, z0), 0.3, 'iron');
    f.lamp(r * 0.2, y + r * 1.12, z0, 14, 0.9, 6, 2.1);
  });
}

/** Half a dome out of the rock on a round balcony, props under it. */
export function cliffHome(f: CampForge, r: number, seed: number) {
  f.turned(
    [
      [r * 0.3, -r * 0.55],
      [r * 1.2, -0.8],
      [r * 1.2, -0.8],
      [r * 1.2, 0],
      [r * 1.2, 0],
      [0.01, 0],
    ],
    [0, 0, 0],
    'burnt',
    { seg: 30, plate: 3 },
  );
  ring(f, r * 1.17, 0, 0);
  f.shaft([r * 0.9, r * 0.88, r * 0.42], [0, 0, 0], 'copper', { seg: 30, plate: 3 });
  panes(f, r * 0.9, r * 0.12, r * 0.2, seed);
  f.at(0, r * 0.52, 0, 0, () => saucer(f, r * 1.12, seed));
  for (const z of [-0.7, 0, 0.7])
    f.bar(V(-r * 0.8, -1, z * r), V(r * 0.5, -r * 1.3, z * r * 0.8), 0.6, 'iron');
  f.lamp(-r * 1.05, 3.4, 0, 26, 1.4, 8);
}

/** A thin tower with saucers on it, each a room with light all round. */
export function spire(f: Forge, r: number, seed: number) {
  const c = chance(seed);
  const high = r * (9 + 2 * c());
  f.shaft([r * 1.5, r, 12], [0, -9, 0], 'burnt', { seg: 18, plate: 3 });
  f.shaft([r * 0.62, r * 0.34, high], [0, 2, 0], 'copper', { seg: 16, plate: 3 });
  [0.42, 0.68, 0.93].forEach((u, i) => {
    const [y, w] = [high * u, r * (1.75 - i * 0.42)];
    f.turned(
      [
        [r * 0.4, y - w * 0.4],
        [w, y - 0.6],
        [w, y - 0.6],
        [w, y],
        [w, y],
        [w * 0.8, y],
        [w * 0.8, y],
        [w * 0.74, y + w * 0.34],
        [w * 0.74, y + w * 0.34],
        [w * 0.9, y + w * 0.36],
        [r * 0.3, y + w * 0.62],
      ],
      [0, 0, 0],
      i % 2 ? 'burnt' : 'copper',
      { seg: 24, plate: 2.4 },
    );
    panes(f, w * 0.79, y + w * 0.06, w * 0.2, seed + i);
    ring(f, w * 0.97, y, 0);
  });
  f.round(3, () =>
    f.pipe(
      [
        [r * 0.7, -4, 0],
        [r * 0.62, high * 0.2, 0],
        [r * 0.5, high * 0.4, 0],
      ],
      0.35,
      'iron',
      6,
    ),
  );
  f.bar(V(0, high * 1.02, 0), V(0, high * 1.24, 0), 0.22, 'iron');
  f.lamp(0, high * 1.25, 0, 14, 0.9, 6, 2.8);
  f.lamp(-r * 1.6, high * 0.44, 0, 24, 1.1, 7);
}

/** Boards on two beams from one place to another, with a rail on both sides. It sags. */
function walk(f: Forge, a: THREE.Vector3, b: THREE.Vector3) {
  const n = Math.max(4, Math.round(a.distanceTo(b) / 2.2));
  const side = V(b.z - a.z, 0, a.x - b.x).setLength(1.3);
  const at = (i: number, k = 0, up = 0) => {
    const u = i / n;
    return a
      .clone()
      .lerp(b, u)
      .addScaledVector(side, k)
      .add(V(0, up - 5 * u * (1 - u), 0));
  };
  for (let i = 0; i <= n; i++) {
    f.bar(at(i, -1), at(i, 1), 0.7, i % 3 ? 'burnt' : 'copper');
    for (const k of [-1, 1]) {
      if (i % 2 === 0) f.bar(at(i, k), at(i, k, 2.2), 0.13, 'iron');
      if (i < n) f.bar(at(i, k, 2.2), at(i + 1, k, 2.2), 0.12, 'sand');
      if (i < n) f.bar(at(i, k, -0.4), at(i + 1, k, -0.4), 0.34, 'iron');
    }
  }
}

/** Where a cliff home's floor is, `out` metres in front of the rock's face. */
function perch(h: Home, along = 0, out = 0): THREE.Vector3 {
  const s = h.s + along;
  const [x, z] = besideCanyon(s, h.side * (faceAt(h.s, h.side, h.out) - out));
  return V(x, canyonProfile(h.s, 0) + h.out, z);
}

/** Walks from each cliff home to the next on that wall, and a ladder down from the lowest. */
function walks(f: Forge) {
  const up = HOMES.filter((h) => h.kind === 'cliff');
  up.forEach((a, i) => {
    const b = up[i + 1];
    if (b && b.side === a.side && b.s - a.s < 90)
      walk(f, perch(a, a.r * 0.9, a.r * 0.5), perch(b, -b.r * 0.9, b.r * 0.5));
    const top = perch(a, -a.r * 0.7, a.r * 0.5);
    const foot = perch(a, -a.r * 0.7, a.r * 0.5 + 9);
    foot.y = canyonProfile(a.s, a.side * (faceAt(a.s, a.side, a.out) - a.r * 0.5 - 9));
    const run = V(foot.z - top.z, 0, top.x - foot.x).setLength(0.7);
    for (const k of [-1, 1])
      f.bar(
        top.clone().addScaledVector(run, k),
        foot.clone().addScaledVector(run, k),
        0.2,
        'burnt',
      );
    const n = Math.round(top.distanceTo(foot) / 1.4);
    for (let j = 1; j < n; j++) {
      const p = top.clone().lerp(foot, j / n);
      f.bar(p.clone().addScaledVector(run, -1), p.clone().addScaledVector(run, 1), 0.12, 'iron');
    }
  });
  // Small lamps on wires over the yards, from house to house.
  const low = HOMES.filter((h) => h.kind !== 'cliff');
  low.forEach((a, i) => {
    const b = low[i + 1];
    if (!b || b.side !== a.side || b.s - a.s > 70) return;
    const end = (h: Home): [number, number, number] => {
      const [x, z] = besideCanyon(h.s, homeOff(h) - h.side * h.r * 0.5);
      return [x, canyonProfile(h.s, homeOff(h)) + (h.kind === 'spire' ? 21 : h.r * 1.05), z];
    };
    const [p, q] = [end(a), end(b)];
    f.cable(p, q, 5, 0.1);
    for (let k = 1; k < 8; k++) {
      const u = k / 8;
      const [x, y, z] = p.map((v, j) => v + (q[j] - v) * u);
      const drop = y - 20 * u * (1 - u);
      f.shaft([0.3, 0.42, 0.7], [x, drop - 0.9, z], 'neon', { seg: 7 });
      if (k % 2) f.lamp(x, drop - 1, z, 12, 0.7, 3.4);
    }
  });
}

export function townView(): THREE.Group {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const spills: Forge['spills'] = [];
  const lot = (name: string, tones: Record<Tone, string>, build: (f: CampForge) => void) =>
    later(() => {
      const f = new CampForge(tones);
      build(f);
      spills.push(...settleCamp(group, f, name));
    });
  const make = { terraces, works, spire };
  // By yard, so what is behind you is not drawn.
  for (const [from, to] of [
    [0, 1330],
    [1330, 9999],
  ])
    for (const side of [1, -1] as const)
      for (const painted of [false, true]) {
        const list = HOMES.filter(
          (h) => h.side === side && h.s > from && h.s < to && (h.kind === 'works') === painted,
        );
        if (!list.length) continue;
        lot(painted ? 'works' : 'homes', painted ? PAINTED : DARK, (f) => {
          for (const h of list) {
            if (h.kind === 'cliff')
              f.at(...perch(h, 0, h.r * 0.35).toArray(), canyonAt(h.s).yaw + turnOf(h), () =>
                cliffHome(f, h.r, h.seed),
              );
            else {
              const { kind } = h;
              beside(f, h.s, homeOff(h), 0, turnOf(h), () => make[kind](f, h.r, h.seed));
            }
          }
        });
      }
  lot('camps', DARK, (f) => {
    for (const p of PITCHES)
      beside(f, p.s, p.off, 0, (p.side > 0 ? 0 : Math.PI) + p.turn, () => {
        if (p.what === 'tent') tent(f, 3.4 + (p.seed % 3) * 0.5, 5 + (p.seed % 4) * 0.4, p.seed);
        else if (p.what === 'shed') shed(f, 5 + (p.seed % 3), p.seed);
        else f.at(0, 0, 0, Math.PI, () => stall(f, p.seed % 2 ? 'beige' : 'faded', GOODS, p.seed));
      });
  });
  lot('walks', DARK, walks);
  later(() => group.add(halos(spills, AIR.uAirT)));
  return group;
}
