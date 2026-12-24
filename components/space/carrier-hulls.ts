/**
 * The hulls of your two great motherships in worn copper (docs/specs/drive-space.md, "Round 31").
 * Asked 2026-12-24, of the Halo carrier and the Ring-drive: "improve both motherships of the designs
 * we've made for the rest". Rounded bodies in place of the square blocks, thick wings in place of
 * flat plates, and the stations' flat domes, round windows, cups and cables on their backs. The bow
 * points along +z, up is +y; engine flames, neon emblems and painted marks are capital-ships.ts's.
 */

import * as THREE from 'three';
import { HULL_MATERIAL } from '@/components/drive/vehicles';
import { HULL_HALF } from '@/lib/art/space';
import { copperSkin, type Forge, halos, nearAndFar, type Paint, type Shade } from './copper';
import {
  antennaMast,
  bandDome,
  eyeDome,
  porthole,
  portholeDome,
  stackDome,
  whips,
} from './flat-domes';

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
const H = HULL_HALF;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const about = (x: number, y: number, z: number, a: number) =>
  new THREE.Quaternion().setFromAxisAngle(V(x, y, z), a);
/** Lays what stands on y along the ship, its top toward the stern. */
const ASTERN = about(1, 0, 0, -HALF);
const UPSIDE_DOWN = about(0, 0, 1, Math.PI);

/* ── Rounded bodies ────────────────────────────────────────── */

/** A slice of a body: its middle, and how far it reaches to each side and up. */
export interface Slice {
  at: THREE.Vector3;
  side: THREE.Vector3;
  up: THREE.Vector3;
}

/**
 * A closed skin drawn over slices from one end to the other. `square` is how boxy a slice is: 2 is
 * round, 4 a slab with soft edges. Plates run whole round it and along it.
 */
export function loft(
  f: Forge,
  slices: Slice[],
  paint: Paint,
  { seg = 36, plate = 16, square = 2 }: { seg?: number; plate?: number; square?: number } = {},
) {
  const n = f.coarse ? Math.max(8, Math.round(seg * 0.4)) : seg;
  const all = f.coarse
    ? slices.filter((_, i) => i % 3 === 0 || i === slices.length - 1 || slices.length < 5)
    : slices;
  const bend = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / square);
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const widest = Math.max(...all.map((s) => s.side.length() + s.up.length()));
  const round = Math.max(4, 2 * Math.round((widest * Math.PI) / plate / 2));
  let gone = 0;
  all.forEach((s, j) => {
    if (j) gone += s.at.distanceTo(all[j - 1].at);
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      const p = s.at
        .clone()
        .addScaledVector(s.side, bend(Math.cos(a)))
        .addScaledVector(s.up, bend(Math.sin(a)));
      pos.push(p.x, p.y, p.z);
      uv.push((i / n) * round, gone / (plate * 0.8));
      if (!j || !i) continue;
      const [b, d] = [j * (n + 1) + i, (j - 1) * (n + 1) + i];
      index.push(d - 1, d, b - 1, b - 1, d, b);
    }
  });
  // Its faces must look out, whichever way the slices run.
  const [p, q] = [all[0], all[all.length - 1]];
  const mid = all[Math.floor(all.length / 2)];
  const out = mid.side.clone().cross(mid.up).dot(q.at.clone().sub(p.at)) > 0;
  if (!out)
    for (let i = 0; i < index.length; i += 3)
      [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  // One smooth skin where its first side meets its last.
  const norm = g.attributes.normal;
  for (let j = 0; j < all.length; j++) {
    const [a, b] = [j * (n + 1), j * (n + 1) + n];
    const m = V(
      norm.getX(a) + norm.getX(b),
      norm.getY(a) + norm.getY(b),
      norm.getZ(a) + norm.getZ(b),
    );
    m.normalize();
    norm.setXYZ(a, m.x, m.y, m.z);
    norm.setXYZ(b, m.x, m.y, m.z);
  }
  f.add(g, paint);
}

/** One line of a body's plan: [along, half width, half height, height of its middle], in hulls. */
type Line = [z: number, w: number, h: number, y?: number];

/** The plan's width, height and middle at any place along it, eased between its lines. */
function planAt(plan: Line[], z: number): [number, number, number] {
  const last = plan.length - 1;
  const down = plan[0][0] > plan[last][0];
  let i = 0;
  while (i < last - 1 && (down ? z < plan[i + 1][0] : z > plan[i + 1][0])) i++;
  const [a, b] = [plan[i], plan[i + 1]];
  const u = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0])));
  const [before, after] = [plan[Math.max(0, i - 1)], plan[Math.min(last, i + 2)]];
  const ease = (k: 1 | 2 | 3) => {
    const [p0, p1, p2, p3] = [before, a, b, after].map((l) => l[k] ?? 0);
    const v =
      0.5 *
      (2 * p1 +
        (p2 - p0) * u +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u +
        (3 * p1 - p0 - 3 * p2 + p3) * u ** 3);
    return k === 3 ? v : Math.max(0.0005, v);
  };
  return [ease(1), ease(2), ease(3)];
}

/** A body along the ship from its plan. */
function body(
  f: Forge,
  plan: Line[],
  paint: Paint,
  look: { seg?: number; plate?: number; square?: number; n?: number } = {},
) {
  const [from, to] = [plan[0][0], plan[plan.length - 1][0]];
  const n = look.n ?? 28;
  loft(
    f,
    Array.from({ length: n + 1 }, (_, i) => {
      const z = from + ((to - from) * i) / n;
      const [w, h, y] = planAt(plan, z);
      return { at: V(0, y * H, z * H), side: V(w * H, 0, 0), up: V(0, h * H, 0) };
    }),
    paint,
    look,
  );
}

/** A belt round a body: a raised band `wide` m long, `proud` m off its plates. */
function belt(f: Forge, plan: Line[], z: number, wide: number, proud: number, paint: Paint) {
  const [w, h, y] = planAt(plan, z);
  const slice = (dz: number, off: number): Slice => ({
    at: V(0, y * H, z * H + dz),
    side: V(w * H + off, 0, 0),
    up: V(0, h * H + off, 0),
  });
  const half = wide / 2;
  loft(f, [slice(-half, -2), slice(-half, proud), slice(half, proud), slice(half, -2)], paint, {
    seg: 48,
  });
}

/** A thick wing from its root to its tip, rounded in front and thin behind. */
function wing(
  f: Forge,
  root: { at: THREE.Vector3; chord: number; thick: number },
  tip: { at: THREE.Vector3; chord: number; thick: number },
  paint: Paint,
) {
  const n = 9;
  loft(
    f,
    Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n;
      // Fullest at the root, closing at the very tip.
      const end = u > 0.97 ? 0.3 : 1;
      return {
        at: root.at.clone().lerp(tip.at, u),
        side: V(0, 0, ((root.chord + (tip.chord - root.chord) * u) / 2) * (0.4 + 0.6 * end)),
        up: V(0, ((root.thick + (tip.thick - root.thick) * u ** 0.7) / 2) * end, 0),
      };
    }),
    paint,
    { seg: 28, plate: 15 },
  );
}

/**
 * An engine looking astern from the origin: a round cowl `r` wide, then the bell flaring out of it,
 * its throat alight. Returns nothing; the flame belongs at `bellEnd(r)`.
 */
export function cowl(f: Forge, r: number) {
  f.turned(
    [
      [r * 0.97, -r * 1.15],
      [r, r * 0.15],
      [r * 0.94, r * 0.7],
      [r * 0.94, r * 0.7],
      [r * 0.7, r * 0.94],
      [r * 0.5, r * 0.98],
    ],
    [0, 0, 0],
    'burnt',
    { seg: 28, plate: r * 0.47 },
  );
  f.hoop(r * 0.95, r * 0.07, r * 0.7, 'sand', 0, TAU, 28);
  f.turned(
    [
      [r * 0.51, r * 0.63],
      [r * 0.66, r * 1.1],
      [r * 0.86, r * 2.03],
      [r * 0.86, r * 2.03],
      [r * 0.78, r * 2.03],
      [r * 0.5, r * 0.94],
    ],
    [0, 0, 0],
    'copper',
    { seg: 28, plate: r * 0.39 },
  );
  f.hoop(r * 0.83, r * 0.047, r * 2.03, 'sand', 0, TAU, 28);
  f.shaft([r * 0.58, r * 0.58, r * 0.04], [0, r * 1.17, 0], 'neon', { seg: 24 });
  f.lamp(0, r * 2.2, 0, r * 2.8, 1.4, r * 3.9);
}
/** How far behind the cowl's middle its flame starts. */
export const bellEnd = (r: number) => r * 1.5;

/** The flare a dome stands on where it is wider than the hull under it. */
function seat(f: Forge, r: number, dome: () => void) {
  f.turned(
    [
      [r * 0.42, -r * 0.42],
      [r * 0.62, -r * 0.3],
      [r * 0.86, -r * 0.1],
      [r * 1.0, r * 0.03],
    ],
    [0, 0, 0],
    'burnt',
    { seg: 44, plate: r * 0.24 },
  );
  dome();
}

/** Round windows along both flanks of a body, `up` of the way up its side (radians). */
function flankWindows(f: Forge, plan: Line[], from: number, to: number, up: number, r: number) {
  const n = Math.round(((to - from) * H) / (r * 5.2));
  for (let i = 0; i <= n; i++) {
    const z = from + ((to - from) * i) / n;
    const [w, h, y] = planAt(plan, z);
    for (const s of [0, Math.PI]) {
      const [x, yy] = [Math.cos(up) * w * H, Math.sin(up) * h * H];
      // Turned to look straight out of the skin there.
      const lean = Math.atan2(Math.sin(up) / h, Math.cos(up) / w);
      f.at(0, 0, z * H, s, () =>
        f.at(x, y * H + yy, 0, about(0, 0, 1, lean), () => porthole(f, r)),
      );
    }
  }
}

/** A great ring standing across the ship: copper hulls threaded on a dark core, domes looking out. */
function greatRing(f: Forge, z: number, R: number, w: number, n: number) {
  f.at(0, 0, z, ASTERN, () => {
    f.turned(
      [
        [R - w * 0.5, -w * 0.55],
        [R + w * 0.5, -w * 0.55],
        [R + w * 0.5, w * 0.55],
        [R - w * 0.5, w * 0.55],
        [R - w * 0.5, -w * 0.55],
      ],
      [0, 0, 0],
      'iron',
      { seg: 80, plate: 12 },
    );
    f.hoop(R - w * 0.56, 0.9, 0, 'neon', 0, TAU, 110);
    const arc = (TAU / n) * 0.86;
    // A rounded hull in section, so no edge of it is square.
    const skin = Array.from({ length: 13 }, (_, i): [number, number] => {
      const a = (i / 12) * TAU - HALF;
      return [R + w * 0.2 + Math.cos(a) * w * 0.86, Math.sin(a) * w * 0.92];
    });
    f.round(n, (i) => {
      f.turned(skin, [0, 0, 0], i % 3 === 1 ? 'sand' : 'copper', {
        seg: 12,
        plate: 9,
        from: HALF - arc / 2,
        arc,
      });
      for (const e of [-1, 1])
        f.at(0, 0, 0, (e * arc) / 2, () =>
          f.at(R + w * 0.2, 0, 0, about(1, 0, 0, HALF), () =>
            f.shaft([w * 1.02, w * 1.02, 3.4], [0, -1.7, 0], 'burnt', { seg: 22 }),
          ),
        );
      for (const a of [-0.28, 0, 0.28])
        f.at(0, 0, 0, a * arc, () =>
          f.at(R + w * 0.2, 0, 0, about(0, 0, 1, 0.7), () =>
            f.at(w * 0.88, 0, 0, 0, () => porthole(f, w * 0.13)),
          ),
        );
      // Every other hull carries a flat dome on its outer side.
      if (i % 2 === 0)
        f.at(R + w * 0.86, 0, 0, about(0, 0, 1, -HALF), () => portholeDome(f, w * 0.95, 10));
      f.lamp(R - w * 1.5, 0, 0, w * 2.8, 0.7, 0);
    });
  });
}

/* ── The Halo carrier ──────────────────────────────────────── */

/** Its hull from bow to stern: a long round body, a little wider than it is high. */
const HALO_HULL: Line[] = [
  [1.0, 0.006, 0.005],
  [0.97, 0.034, 0.028],
  [0.86, 0.07, 0.058],
  [0.66, 0.108, 0.088],
  [0.4, 0.134, 0.108],
  [0.05, 0.146, 0.118],
  [-0.4, 0.142, 0.118],
  [-0.7, 0.122, 0.112],
];
/** The great ring's place, its radius and the thickness of its hulls (m). */
export const HALO_RING = { z: -0.3 * H, r: 0.42 * H, w: 17 };
/** Where each of the Halo's flames starts, and how wide its engine is. */
export const HALO_ENGINES: { at: [number, number, number]; r: number }[] = [
  ...[HALF, HALF + TAU / 3, HALF - TAU / 3].map((a) => ({
    at: [Math.cos(a) * 33, Math.sin(a) * 33, -0.94 * H] as [number, number, number],
    r: 25,
  })),
  { at: [-0.75 * H, 13, -0.66 * H], r: 15 },
  { at: [0.75 * H, 13, -0.66 * H], r: 15 },
];
/** Where the launch hatch lies on the bow. */
export const HALO_MOUTH = { z: 0.79 * H, y: 0.073 * H, tilt: 0.16 };

export function haloHull(f: Forge) {
  body(f, HALO_HULL, 'copper', { seg: 44, plate: 17, n: 34 });
  for (const z of [0.86, 0.53, 0.24, -0.12, -0.52]) belt(f, HALO_HULL, z, 7, 2.6, 'sand');
  for (const z of [0.515, -0.135]) belt(f, HALO_HULL, z, 2, 1.7, 'neon');
  belt(f, HALO_HULL, -0.3, 40, 5, 'burnt');
  for (const [a, b] of [
    [-0.49, -0.37],
    [-0.09, 0.2],
    [0.27, 0.49],
    [0.56, 0.76],
  ]) {
    flankWindows(f, HALO_HULL, a, b, 0.08, 4.4);
    flankWindows(f, HALO_HULL, a, b, -0.5, 3.2);
  }
  // The stern swells into a round shoulder and closes like a dome over three engines.
  f.at(0, 0, -0.68 * H, ASTERN, () => {
    f.turned(
      [
        [48, -6],
        [58, 12],
        [66, 34],
        [69, 52],
        [69, 52],
        [67, 72],
        [58, 92],
        [40, 106],
        [0.01, 112],
      ],
      [0, 0, 0],
      'copper',
      { seg: 52, plate: 16 },
    );
    f.hoop(69.6, 2.8, 52, 'sand', 0, TAU, 60);
    f.hoop(63, 1.1, 24, 'neon', 0, TAU, 56);
    f.round(14, () => f.at(68.6, 63, 0, 0, () => porthole(f, 3.6)));
  });
  for (const { at, r } of HALO_ENGINES) f.at(...at, ASTERN, () => cowl(f, r));

  // The town on its back, highest amidships.
  const top = (z: number) => planAt(HALO_HULL, z)[1] * H;
  f.at(0, top(0.05) - 12, 0.05 * H, 0.3, () => stackDome(f, 66));
  f.at(0, top(0.36) - 9, 0.36 * H, 0, () => f.gilded(() => portholeDome(f, 42, 16)));
  f.at(0, top(0.6) - 7, 0.6 * H, 0, () => bandDome(f, 26));
  f.at(0, top(-0.47) - 10, -0.47 * H, HALF, () => eyeDome(f, 44));
  f.at(-30, top(-0.62) - 8, -0.635 * H, 0.6, () => antennaMast(f, 92, 19));
  f.at(34, top(-0.62) - 10, -0.63 * H, 0, () => whips(f, 46));
  f.at(24, top(0.2) - 8, 0.215 * H, 2, () => antennaMast(f, 58, 13));
  f.cable([-30, 118, -0.635 * H], [0, 102, 0.0], 14, 0.7);
  f.cable([24, 92, 0.215 * H], [0, 74, 0.36 * H], 6, 0.5);
  // And the smaller one that hangs below.
  for (const [z, dome] of [
    [0.08, () => bandDome(f, 46)],
    [0.42, () => portholeDome(f, 28, 12)],
    [-0.5, () => portholeDome(f, 34, 14)],
  ] as [number, () => void][])
    f.at(0, -top(z) + 9, z * H, UPSIDE_DOWN, dome);
  f.at(0, -top(0.08) - 20, 0.08 * H, UPSIDE_DOWN, () => whips(f, 60));
  // Pipes along its shoulders.
  for (const s of [-1, 1])
    for (const [a, r] of [
      [0.86, 2.6],
      [0.99, 1.7],
    ])
      f.pipe(
        [0.7, 0.45, 0.2, -0.1, -0.4, -0.66].map((z): [number, number, number] => {
          const [w, h] = planAt(HALO_HULL, z);
          return [s * Math.cos(a) * (w * H + 3), Math.sin(a) * (h * H + 3), z * H];
        }),
        r,
        r > 2 ? 'burnt' : 'sand',
      );

  // The great ring, on four braced arms.
  const { z, r: R, w } = HALO_RING;
  greatRing(f, z, R, w, 16);
  for (let i = 0; i < 4; i++) {
    const a = TAU / 8 + (i * TAU) / 4;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const [foot, head] = [V(c * 48, s * 42, z), V(c * (R - w * 0.5), s * (R - w * 0.5), z)];
    f.truss(foot, head, 15, 1.7, 'sand');
    f.bar(foot, head, 6, 'copper', 12);
    f.at(foot.x, foot.y, z, about(0, 0, 1, a - HALF), () =>
      f.shaft([17, 11, 13], [0, 0, 0], 'burnt', { seg: 22 }),
    );
    f.at(head.x, head.y, z, about(0, 0, 1, a + HALF), () =>
      f.shaft([15, 9, 12], [0, 0, 0], 'burnt', { seg: 22 }),
    );
    f.lamp(c * 110, s * 110, z, 70, 1, 0);
  }

  // Thick swept wings, a dome riding each and an engine at the tip.
  for (const s of [-1, 1]) {
    wing(
      f,
      { at: V(s * 0.1 * H, -4, -0.2 * H), chord: 0.46 * H, thick: 30 },
      { at: V(s * 0.75 * H, 13, -0.56 * H), chord: 0.15 * H, thick: 11 },
      'copper',
    );
    f.bar(V(s * 58, -3, -0.42 * H), V(s * 0.71 * H, 12, -0.63 * H), 2.2, 'neon');
    for (const u of [0.3, 0.52, 0.74]) {
      const at = V(s * (0.1 + 0.65 * u) * H, -4 + 17 * u, (-0.2 - 0.36 * u) * H);
      const chord = (0.46 - 0.31 * u) * H;
      loft(
        f,
        [-2.6, 2.6].flatMap((x) => {
          const cut = (k: number): Slice => ({
            at: V(at.x + x, at.y, at.z),
            side: V(0, 0, (chord / 2 + 1.2) * k),
            up: V(0, (15 - 9.5 * u ** 0.7 + 1.4) * k, 0),
          });
          return x < 0 ? [cut(0.6), cut(1)] : [cut(1), cut(0.6)];
        }),
        'sand',
        { seg: 26 },
      );
    }
    f.at(s * 0.4 * H, 8, -0.33 * H, 0, () => bandDome(f, 24));
    f.at(s * 0.565 * H, 9, -0.44 * H, 0, () => portholeDome(f, 14, 10));
    // The pod the tip engine sits in.
    f.at(s * 0.75 * H, 13, -0.66 * H, ASTERN, () => {
      f.turned(
        [
          [0.01, -104],
          [5, -98],
          [11, -78],
          [15.4, -46],
          [15.4, -46],
          [15.8, -10],
        ],
        [0, 0, 0],
        'copper',
        { seg: 28, plate: 8 },
      );
      f.hoop(15.8, 1.2, -46, 'sand', 0, TAU, 30);
      f.hoop(12.4, 0.7, -72, 'neon', 0, TAU, 26);
    });
  }
  // The launch hatch: three copper bars round its triangle of light.
  f.at(0, HALO_MOUTH.y, HALO_MOUTH.z, about(1, 0, 0, HALO_MOUTH.tilt), () => {
    const p = [V(-26, 0, -18), V(26, 0, -18), V(0, 0, 27)];
    p.forEach((a, i) => {
      f.bar(a, p[(i + 1) % 3], 5, 'sand', 8);
    });
    f.lamp(0, 12, 0, 70, 1.6, 0);
  });
}

/* ── The Ring-drive ────────────────────────────────────────── */

/** The stack's decks from the middle out: half width, prow, stern, height, thickness, lit floor. */
export const RING_LAYERS: [number, number, number, number, number, boolean][] = [
  [0.135, 0.84, -0.7, 0.17, 0.034, false],
  [0.115, 0.78, -0.72, 0.142, 0.03, true],
  [0.155, 1.0, -0.74, 0.115, 0.024, false],
  [0.12, 0.7, -0.72, 0.09, 0.03, true],
  [0.1, 1.16, 0.1, 0.064, 0.024, false],
  [0.1, 0.5, -0.7, 0.044, 0.03, true],
  [0.066, 1.3, 0.45, 0.021, 0.022, false],
];
/** The whaleback over the stack, rising to the stern (mirrored below). */
const RING_BACK: Line[] = [
  [0.46, 0.012, 0.004, 0.18],
  [0.38, 0.05, 0.018, 0.182],
  [0.16, 0.074, 0.05, 0.19],
  [-0.12, 0.086, 0.105, 0.2],
  [-0.38, 0.093, 0.165, 0.21],
  [-0.6, 0.094, 0.19, 0.21],
  [-0.78, 0.084, 0.165, 0.205],
  [-0.88, 0.062, 0.1, 0.2],
  [-0.925, 0.034, 0.05, 0.2],
  [-0.94, 0.002, 0.003, 0.2],
];
/** The ring engine's middle along the ship and its radius. */
export const RING_ENGINE = { z: -0.9 * H, r: 0.23 * H };

/** How a deck narrows from its middle to its bow. */
const deckPlan = ([w, zf, zb, y, h]: (typeof RING_LAYERS)[number], up: number): Line[] => [
  [zf, w * 0.05, h * 0.2, up * y],
  [zf - 0.02, w * 0.34, h * 0.42, up * y],
  [zf - 0.1, w * 0.74, h * 0.5, up * y],
  [zf - 0.24, w, h * 0.5, up * y],
  [(zf + zb) / 2 - 0.05, w, h * 0.5, up * y],
  [zb + 0.05, w, h * 0.5, up * y],
  [zb, w * 0.8, h * 0.44, up * y],
];

export function ringHull(f: Forge) {
  for (const up of [-1, 1]) {
    RING_LAYERS.forEach((l, i) => {
      body(f, deckPlan(l, up), l[5] ? 'iron' : i === 2 ? 'sand' : 'copper', {
        seg: 28,
        plate: 15,
        square: 3.4,
        n: 34,
      });
    });
    const back = RING_BACK.map(([z, w, h, y = 0]): Line => [z, w, h, up * y]);
    body(f, back, 'copper', { seg: 40, plate: 16, n: 30 });
    for (const z of [0.05, -0.2, -0.76]) belt(f, back, z, 6, 2.2, 'sand');
    belt(f, back, -0.215, 1.8, 1.4, 'neon');
    flankWindows(f, back, -0.18, 0.02, up * 0.35, 3.4);
  }
  // The middle deck, and the long spar out past every prow.
  body(f, deckPlan([0.172, 1.04, -0.76, 0, 0.034, false], 1), 'copper', {
    seg: 32,
    square: 3.4,
    n: 34,
  });
  f.at(0, 0, 1.38 * H, ASTERN, () => {
    f.turned(
      [
        [0.01, 0],
        [3, 5],
        [6.5, 26],
        [9, 70],
        [10, 200],
      ],
      [0, 0, 0],
      'sand',
      { seg: 20, plate: 9 },
    );
    for (const y of [40, 74, 108]) f.hoop(9.4, 1.1, y, 'burnt', 0, TAU, 22);
    f.lamp(0, -5, 0, 30, 0.8, 16, 3);
  });
  // Cups and a short mast ride the outer fingers.
  for (const s of [-1, 1]) f.at(s * 20, 0.05 * H, 0.93 * H, s, () => antennaMast(f, 26, 7));

  // The town: a great dome on the crest, others stepping down toward the bow.
  f.at(0, 0.385 * H, -0.56 * H, 0.4, () => seat(f, 56, () => f.gilded(() => stackDome(f, 56))));
  f.at(0, 0.27 * H, -0.12 * H, 0, () => seat(f, 40, () => portholeDome(f, 40, 16)));
  f.at(0, 0.18 * H, 0.4 * H, 0, () => portholeDome(f, 46, 18));
  f.at(0, 0.18 * H, 0.63 * H, -HALF, () => eyeDome(f, 27));
  f.at(-24, 0.18 * H, 0.24 * H, 0.8, () => antennaMast(f, 74, 15));
  f.at(27, 0.18 * H, 0.53 * H, 0, () => whips(f, 34));
  f.at(-26, 0.18 * H, 0.52 * H, 2.2, () => antennaMast(f, 40, 9));
  f.cable([-24, 0.35 * H, 0.24 * H], [0, 0.34 * H, -0.12 * H], 12, 0.6);
  f.cable([-24, 0.35 * H, 0.24 * H], [0, 0.26 * H, 0.4 * H], 8, 0.5);
  f.at(0, -0.385 * H, -0.52 * H, UPSIDE_DOWN, () => seat(f, 42, () => bandDome(f, 46)));
  f.at(0, -0.275 * H, -0.12 * H, UPSIDE_DOWN, () => portholeDome(f, 32, 14));
  f.at(0, -0.18 * H, 0.42 * H, UPSIDE_DOWN, () => bandDome(f, 34));
  f.at(0, -0.44 * H, -0.52 * H, UPSIDE_DOWN, () => whips(f, 56));

  // The ring engine's collar: a deep round nacelle, ribbed, with windows round it.
  const { z, r: R } = RING_ENGINE;
  f.at(0, 0, z, ASTERN, () => {
    f.turned(
      [
        [R * 0.93, -58],
        [R * 1.02, -50],
        [R * 1.12, -30],
        [R * 1.16, -6],
        [R * 1.16, -6],
        [R * 1.14, 8],
        [R * 1.05, 17],
        [R * 0.96, 18],
        [R * 0.92, 10],
        [R * 0.92, -58],
      ],
      [0, 0, 0],
      'copper',
      { seg: 72, plate: 14 },
    );
    // The bulkhead in front of the turbine.
    f.turned(
      [
        [0.01, -76],
        [R * 0.55, -72],
        [R * 0.94, -57],
      ],
      [0, 0, 0],
      'iron',
      { seg: 48, plate: 14 },
    );
    f.hoop(R * 1.165, 2.6, -6, 'sand', 0, TAU, 84);
    f.hoop(R * 1.0, 2.2, 18.5, 'sand', 0, TAU, 84);
    f.hoop(R * 1.09, 1, -39, 'neon', 0, TAU, 84);
    f.round(24, (i) => {
      f.box([4, 30, 3], [R * 1.13, -34, 0], 'burnt');
      if (i % 2) f.at(R * 1.155, 2, 0, 0, () => porthole(f, 3.2));
    });
    // Four small domes seated on it, between the backs and the wings.
    f.round(
      4,
      () => f.at(R * 1.1, -18, 0, about(0, 0, 1, -HALF), () => portholeDome(f, 17, 10)),
      TAU / 8,
    );
  });

  // Thick swept wings, a fin and a dome on each, and small wings forward.
  for (const s of [-1, 1]) {
    wing(
      f,
      { at: V(s * 0.13 * H, 0, 0.04 * H), chord: 0.62 * H, thick: 25 },
      { at: V(s * 0.64 * H, 15, -0.44 * H), chord: 0.13 * H, thick: 9 },
      'copper',
    );
    f.bar(V(s * 0.17 * H, 1, -0.245 * H), V(s * 0.62 * H, 14, -0.505 * H), 2.2, 'neon');
    f.at(s * 0.33 * H, 7, -0.13 * H, 0, () => bandDome(f, 27));
    f.at(s * 0.47 * H, 8, -0.27 * H, 0, () => portholeDome(f, 15, 10));
    f.at(s * 0.3 * H, -5, -0.1 * H, UPSIDE_DOWN, () => portholeDome(f, 20, 12));
    // The fin leans out, thick at its foot.
    loft(
      f,
      Array.from({ length: 7 }, (_, i) => {
        const u = i / 6;
        return {
          at: V(s * (0.205 + 0.05 * u) * H, 0.2 * H * u, (-0.42 - 0.13 * u) * H),
          side: V(0, 0, (0.1 - 0.06 * u) * H * (i === 6 ? 0.6 : 1)),
          up: V((7 - 4.5 * u) * (i === 6 ? 0.3 : 1), 0, 0),
        };
      }),
      'burnt',
      { seg: 22, plate: 11 },
    );
    wing(
      f,
      { at: V(s * 0.12 * H, 0, 0.7 * H), chord: 0.17 * H, thick: 9 },
      { at: V(s * 0.3 * H, 4, 0.58 * H), chord: 0.05 * H, thick: 4 },
      'sand',
    );
    // A lamp pod at each wing's tip.
    f.at(s * 0.645 * H, 15, -0.44 * H, ASTERN, () => {
      f.turned(
        [
          [0.01, -46],
          [4, -40],
          [7.5, -14],
          [7.5, 22],
          [5, 34],
          [0.01, 38],
        ],
        [0, 0, 0],
        'copper',
        { seg: 20, plate: 7 },
      );
      f.hoop(7.8, 0.8, -14, 'sand', 0, TAU, 20);
      f.lamp(0, -50, 0, 26, 0.8, 18, 3);
    });
  }
}

/* ── Finishing ─────────────────────────────────────────────── */

export interface CarrierHull {
  group: THREE.Group;
  /** The clock its halos blink by (s). */
  time: { value: number };
}

/** Builds a hull with its far copy and its halos. It weathers as the ship is hurt. */
export function carrierHull(
  build: (f: Forge) => void,
  env: THREE.Texture | null,
  shades: Shade[] = [],
): CarrierHull {
  const group = new THREE.Group();
  const metal = copperSkin();
  metal.name = HULL_MATERIAL;
  metal.userData.hull = true;
  metal.envMap = env;
  const { works, spills } = nearAndFar(
    build,
    V(0.4, 0.7, 0.5).normalize(),
    shades,
    metal,
    V(0, 0, 0),
    H,
    () => {},
  );
  const time = { value: 0 };
  group.add(works, halos(spills, time));
  return { group, time };
}
