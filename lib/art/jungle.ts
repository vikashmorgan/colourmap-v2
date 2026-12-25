/*
 * The jungle side of Mars (docs/specs/drive-space.md, "The jungle side"): the plan of its first
 * valley. The pumps draw the red up out of the lake, glass tubes carry it to the towers and the gas
 * works, and the clock temple sends it home through the door. Everything here is the shape and the
 * place of things, in metres from the lake's middle, the lake's surface at 0. The ground they stand
 * on is in jungle-land.ts. Pure: no three.js.
 */

import {
  BLADES,
  COURT_BACK,
  DOOR,
  dice,
  GASWORKS,
  jungleLand,
  LEVELS,
  noise,
  PADS,
  PUMPS,
  shoreAt,
  smooth,
  TEMPLE,
  WOOD_R,
} from './jungle-land';
import type { MarsSolid } from './mars-city';
import type { Vec3 } from './space';

/* ── The lines: what the valley says to the sky ──────────── */

export interface Way {
  /** Half its width (m). */
  w: number;
  pts: [number, number][];
}
type Stroke = [number, number][];
const ring = (r: number, x = 0, z = 0, n = 120): Stroke =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [x + Math.cos(a) * r, z + Math.sin(a) * r];
  });
const both = (half: Stroke[]): Stroke[] => [
  ...half,
  ...half.map((l) => l.map(([x, y]): [number, number] => [-x, y])),
];
const coil = (x: number, y: number, r: number, turns: number, from = 0): Stroke =>
  Array.from({ length: Math.round(turns * 40) + 1 }, (_, i, n = Math.round(turns * 40)) => {
    const u = i / n;
    const a = from + u * turns * Math.PI * 2;
    return [x + Math.cos(a) * r * (1 - 0.92 * u), y + Math.sin(a) * r * (1 - 0.92 * u)];
  });

/**
 * Six figures as big as towns, each in one stroke or a few, in a square of -1..1 with its head up
 * (+y, away from the lake). Each one keeps a place for a city still to come.
 */
export const FIGURES: { name: string; strokes: Stroke[] }[] = [
  {
    name: 'hummingbird',
    strokes: [
      ...both([
        // Half the beak and body, then a wing of long feathers and a fan of a tail.
        [
          [0, 1],
          [0.025, 0.52],
          [0.1, 0.44],
          [0.11, 0.33],
          [0.05, 0.26],
          [0.12, 0.16],
          [0.13, -0.12],
          [0.05, -0.34],
        ],
        [
          [0.12, 0.16],
          [0.95, 0.34],
          [0.97, 0.27],
          [0.2, 0.1],
          [0.88, 0.16],
          [0.89, 0.09],
          [0.2, 0.03],
          [0.76, 0.0],
          [0.76, -0.07],
          [0.2, -0.05],
          [0.6, -0.15],
          [0.58, -0.22],
          [0.13, -0.12],
        ],
        [
          [0.05, -0.34],
          [0.36, -0.86],
          [0.29, -0.89],
          [0.04, -0.46],
          [0.15, -0.95],
          [0.08, -0.97],
          [0, -0.5],
        ],
      ]),
    ],
  },
  {
    name: 'sun',
    strokes: [
      ring(0.9, 0, 0, 72),
      ring(0.62, 0, 0, 60),
      ring(0.34, 0, 0, 40),
      ...Array.from({ length: 12 }, (_, i): Stroke => {
        const a = (i / 12) * Math.PI * 2;
        const b = a + Math.PI / 12;
        return [
          [Math.cos(a) * 0.9, Math.sin(a) * 0.9],
          [Math.cos(b) * 0.62, Math.sin(b) * 0.62],
          [Math.cos(a) * 0.34, Math.sin(a) * 0.34],
        ];
      }),
    ],
  },
  {
    name: 'spider',
    strokes: [
      ring(0.24, 0, -0.42, 40).map(([x, y]) => [x, y * 1.15 + 0.06]),
      ring(0.13, 0, 0, 28),
      ring(0.09, 0, 0.22, 24),
      ...both([
        [
          [0.12, 0.05],
          [0.4, 0.34],
          [0.36, 0.66],
          [0.5, 0.96],
        ],
        [
          [0.13, 0.02],
          [0.62, 0.2],
          [0.72, 0.5],
          [0.92, 0.62],
        ],
        [
          [0.13, -0.03],
          [0.64, -0.06],
          [0.78, -0.34],
          [0.95, -0.38],
        ],
        [
          [0.1, -0.08],
          [0.46, -0.3],
          [0.5, -0.66],
          [0.68, -0.95],
        ],
        [
          [0.03, 0.3],
          [0.13, 0.42],
          [0.07, 0.52],
        ],
      ]),
    ],
  },
  {
    name: 'serpent',
    strokes: [
      [
        ...coil(0, 0.42, 0.52, 3, -Math.PI / 2).reverse(),
        [0.42, -0.1],
        [0.42, -0.3],
        [-0.42, -0.3],
        [-0.42, -0.5],
        [0.42, -0.5],
        [0.42, -0.7],
        [-0.3, -0.7],
        [-0.3, -0.92],
        [0.05, -0.92],
      ],
    ],
  },
  {
    name: 'ship',
    // The old ones drew what they had seen: a ship like yours, going home.
    strokes: [
      ...both([
        [
          [0, 0.98],
          [0.1, 0.6],
          [0.14, 0.2],
          [0.85, -0.42],
          [0.85, -0.58],
          [0.2, -0.42],
          [0.16, -0.56],
          [0, -0.56],
        ],
        [
          [0.3, 0.02],
          [0.3, -0.36],
        ],
        [
          [0.1, -0.62],
          [0.05, -0.95],
        ],
        [
          [0.55, -0.56],
          [0.55, -0.8],
        ],
      ]),
      ring(0.075, 0, 0.36, 24),
      ring(0.13, 0, -0.14, 28),
    ],
  },
  {
    name: 'condor',
    strokes: [
      ...both([
        [
          [0, 0.92],
          [0.07, 0.8],
          [0.06, 0.5],
          [0.14, 0.4],
          [0.3, 0.62],
          [0.96, 0.78],
          [0.9, 0.6],
          [0.98, 0.5],
          [0.84, 0.42],
          [0.88, 0.3],
          [0.7, 0.26],
          [0.72, 0.14],
          [0.5, 0.14],
          [0.16, 0.08],
          [0.12, -0.3],
          [0.34, -0.8],
          [0.2, -0.76],
          [0.14, -0.94],
          [0.06, -0.8],
          [0, -0.95],
        ],
        [
          [0.12, -0.3],
          [0.3, -0.36],
          [0.4, -0.28],
        ],
      ]),
    ],
  },
];
/** How far out the figures lie, and how big each is (m from its middle to its edge). */
export const FIGURE_AT = 1910;
export const FIGURE_R = 360;
/** Where a figure's middle lies: between the six ways, the first to the right of the temple. */
export const figureAt = (i: number): [number, number] => {
  const a = Math.PI / 6 + (i * Math.PI) / 3;
  return [Math.sin(a) * FIGURE_AT, -Math.cos(a) * FIGURE_AT];
};

/** Every line cut in the forest floor: circles round the lake, twelve ways out from it, a flower of
 * six arcs between them, and the figures. */
export const WAYS: Way[] = (() => {
  const out: Way[] = [
    { w: 9, pts: ring(462) },
    { w: 6, pts: ring(760) },
    { w: 10, pts: ring(1440, 0, 0, 200) },
    { w: 5, pts: ring(1484, 0, 0, 200) },
  ];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const at = (d: number): [number, number] => [Math.sin(a) * d, -Math.cos(a) * d];
    // The rivers run where the ways east and west would.
    if (i % 6 !== 3) out.push({ w: i % 2 ? 6 : 9, pts: [at(462), at(1440)] });
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const pts = ring(760, Math.sin(a) * 760, -Math.cos(a) * 760, 96);
    let run: [number, number][] = [];
    for (const p of [...pts, [0, 0] as [number, number]]) {
      const d = Math.hypot(...p);
      if (d > 470 && d < 1436) run.push(p);
      else {
        if (run.length > 1) out.push({ w: 5, pts: run });
        run = [];
      }
    }
  }
  FIGURES.forEach(({ strokes }, i) => {
    const [x, z] = figureAt(i);
    const l = Math.hypot(x, z);
    const [ux, uz] = [x / l, z / l];
    for (const s of strokes)
      out.push({
        w: 8,
        pts: s.map(([a, b]) => [
          x + (ux * b - uz * a) * FIGURE_R,
          z + (uz * b + ux * a) * FIGURE_R,
        ]),
      });
  });
  return out;
})();

/** The lines as a picture of how far each spot is from the nearest one's edge: half its side (m),
 * points a side, and the farthest it tells (m); inside a line is under 0, down to -LINE_IN. */
export const LINES_HALF = 2350;
export const LINES_N = 2048;
export const LINE_IN = 8;
export const LINE_OUT = 24;
export const LINES: Uint8Array = (() => {
  const out = new Uint8Array(LINES_N * LINES_N).fill(255);
  const m = (LINES_HALF * 2) / LINES_N;
  const at = (v: number) => Math.round((v + LINES_HALF) / m - 0.5);
  const clip = (v: number) => Math.min(LINES_N - 1, Math.max(0, v));
  for (const { w, pts } of WAYS)
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1];
      const [dx, dz] = [pts[i][0] - ax, pts[i][1] - az];
      // Long ones in short pieces, so no piece looks far round itself.
      const n = Math.ceil(Math.hypot(dx, dz) / 60);
      for (let k = 0; k < n; k++) {
        const [px, pz] = [ax + (dx * k) / n, az + (dz * k) / n];
        const [ex, ez] = [dx / n, dz / n];
        const far = w + LINE_OUT;
        const l2 = ex * ex + ez * ez || 1;
        for (
          let j = clip(at(Math.min(pz, pz + ez) - far));
          j <= clip(at(Math.max(pz, pz + ez) + far));
          j++
        )
          for (
            let q = clip(at(Math.min(px, px + ex) - far));
            q <= clip(at(Math.max(px, px + ex) + far));
            q++
          ) {
            const [x, z] = [(q + 0.5) * m - LINES_HALF - px, (j + 0.5) * m - LINES_HALF - pz];
            const t = Math.min(1, Math.max(0, (x * ex + z * ez) / l2));
            const d = Math.hypot(x - ex * t, z - ez * t) - w;
            const v = Math.round(((Math.max(-LINE_IN, d) + LINE_IN) / (LINE_IN + LINE_OUT)) * 255);
            const c = j * LINES_N + q;
            if (v < out[c]) out[c] = v;
          }
      }
    }
  return out;
})();
/** How far a spot is from the edge of the nearest line (m, no more than LINE_OUT): under 0 is on it. */
export function lineGap(x: number, z: number): number {
  const m = (LINES_HALF * 2) / LINES_N;
  const [i, j] = [Math.floor((x + LINES_HALF) / m), Math.floor((z + LINES_HALF) / m)];
  if (i < 0 || j < 0 || i >= LINES_N || j >= LINES_N) return LINE_OUT;
  return (LINES[j * LINES_N + i] / 255) * (LINE_IN + LINE_OUT) - LINE_IN;
}

export interface Peak {
  x: number;
  z: number;
  r: number;
  h: number;
  seed: number;
}
/** Stone needles standing out of the trees, as in the wettest old valleys. */
export const PEAKS: Peak[] = (() => {
  const r = dice(77);
  // Two pairs stand behind the great temple, like pillars that hold up its sky.
  const out: Peak[] = [
    { x: 268, z: -1610, r: 78, h: 620, seed: 41 },
    { x: 452, z: -1535, r: 88, h: 500, seed: 212 },
  ].flatMap((p) => [{ ...p, x: -p.x, seed: p.seed + 3 }, p]);
  for (let i = 0; out.length < 34 && i < 6000; i++) {
    const a = r() * Math.PI;
    const d = 1500 + 1500 * r();
    const [x, z] = [Math.sin(a) * d, -Math.cos(a) * d];
    const p = { x, z, r: 60 + 95 * r(), h: 190 + 330 * r(), seed: 1 + Math.floor(r() * 900) };
    if (x < p.r + 60) continue;
    if (FIGURES.some((_, i) => Math.hypot(figureAt(i)[0] - x, figureAt(i)[1] - z) < FIGURE_R + p.r))
      continue;
    if (d - p.r < 1500) continue;
    if (out.some((q) => Math.hypot(q.x - x, q.z - z) < (q.r + p.r) * 1.25)) continue;
    // One each side: the valley is a face, the same left and right.
    out.push({ ...p, x: -x, seed: p.seed + 3 });
    out.push(p);
  }
  return out;
})();

export interface Hive {
  x: number;
  z: number;
  r: number;
  h: number;
  seed: number;
  /** One gold cap among the copper ones. */
  gold: boolean;
}
/** The towers grown like hives, a quarter either side of the temple, the tallest in the middle. */
export const QUARTERS = [
  { x: -625, z: -361, r: 175, n: 10 },
  { x: 625, z: -361, r: 175, n: 10 },
] as const;
export const HIVES: Hive[] = (() => {
  const r = dice(23);
  const q = QUARTERS[0];
  const mine: Hive[] = [];
  for (let i = 0; mine.length < q.n && i < 4000; i++) {
    const a = r() * Math.PI * 2;
    const d = mine.length ? q.r * Math.sqrt(r()) : 0;
    const [x, z] = [q.x + Math.cos(a) * d, q.z + Math.sin(a) * d];
    const mid = 1 - d / q.r;
    const size = 17 + 13 * mid + 6 * r();
    if (mine.some((m) => Math.hypot(m.x - x, m.z - z) < (m.r + size) * 1.3)) continue;
    mine.push({
      x,
      z,
      r: size,
      h: 62 + 120 * mid + 34 * r(),
      seed: mine.length,
      gold: mine.length === 0,
    });
  }
  return [...mine, ...mine.map((h) => ({ ...h, x: -h.x, seed: h.seed + 100 }))];
})();

/** Stone rings in the lake round the heart pump: radius, how wide, and where each is open. */
export const LAKE_RINGS = [
  { r: 74, w: 9, open: 0.5 },
  { r: 118, w: 7, open: 2.6 },
  { r: 168, w: 11, open: 4.4 },
] as const;

export interface Line {
  /** The tube's width, and the points it goes through (heights over the ground or the lake). */
  r: number;
  pts: Vec3[];
}
const over = (x: number, z: number, up: number): Vec3 => [x, Math.max(0, jungleLand(x, z)) + up, z];
/**
 * How the red goes round: out of the heart to the pumps and the gas works, up through both quarters
 * of towers to the clock in the temple; and from the pumps along the shore to the door.
 */
export const TUBES: Line[] = (() => {
  const h = HIVES[0];
  const [t, p] = [TEMPLE, PUMPS];
  const side = (k: number): Vec3[] => [
    over(k * 610, 262, 26),
    over(k * 690, 120, 44),
    over(k * 700, -130, 50),
    over(k * (-h.x + h.r + 8), h.z + 40, 66),
    over(k * (-h.x + h.r + 8), h.z - 36, 78),
    over(k * 520, -600, 52),
    over(k * 390, -800, 50),
    over(k * 330, -1040, 46),
    [k * 142, t.y + 52, t.z + 14],
  ];
  return [
    {
      r: 5.5,
      pts: [
        [-26, 34, 16],
        [-120, 46, 72],
        [-280, 40, 160],
        over(-420, 246, 32),
        over(p.x + 50, p.z + 6, 26),
      ],
    },
    {
      r: 5.5,
      pts: [
        [26, 34, 16],
        [120, 46, 72],
        [280, 40, 160],
        over(420, 246, 32),
        over(GASWORKS.x - 70, GASWORKS.z + 6, 26),
      ],
    },
    { r: 4.6, pts: side(-1) },
    { r: 4.6, pts: side(1) },
    {
      r: 6.2,
      pts: [
        over(p.x - 20, p.z + 78, 30),
        over(-500, 540, 34),
        over(-330, 660, 36),
        over(-200, 705, 48),
        over(-98, DOOR.z - 16, 62),
      ],
    },
  ];
})();

/** Small old temples lost among the trees: place, size, and which kind. */
export const SHRINES = [
  // Ring gates on the first circle, where the small ways cross it.
  { x: -400, z: -231, s: 1, kind: 'eye' },
  { x: 400, z: -231, s: 1, kind: 'eye' },
  { x: -231, z: 400, s: 1, kind: 'eye' },
  { x: 231, z: 400, s: 1, kind: 'eye' },
  { x: -500, z: 866, s: 1.5, kind: 'steps' },
  { x: 500, z: 866, s: 1.5, kind: 'steps' },
  { x: -720, z: 1247, s: 1.3, kind: 'steps' },
  { x: 720, z: 1247, s: 1.3, kind: 'steps' },
] as const;

/** Whether nothing built stands within `gap` of a point. */
export function openGround(x: number, z: number, gap: number): boolean {
  return (
    !LEVELS.some((l) => Math.abs(x) < l.half + gap && Math.abs(z - l.front + 57) < 58 + gap) &&
    !(Math.abs(x) < 95 + gap && z < LEVELS[0].front + 75 && z > LEVELS[0].front) &&
    !(Math.abs(x) < 225 + gap && z < LEVELS[6].front && z > COURT_BACK - gap) &&
    PADS.every((p) => Math.hypot(p.x - x, p.z - z) > p.r * 0.93 + gap) &&
    HIVES.every((h) => Math.hypot(h.x - x, h.z - z) > h.r * 1.25 + gap) &&
    SHRINES.every((h) => Math.hypot(h.x - x, h.z - z) > 38 * h.s + gap) &&
    PEAKS.every((p) => Math.hypot(p.x - x, p.z - z) > p.r * 0.95 + gap)
  );
}

export const TREE_KINDS = ['crown', 'halo', 'parasol', 'curl', 'spire'] as const;
export type TreeKind = (typeof TREE_KINDS)[number];
export interface Tree {
  kind: TreeKind;
  x: number;
  y: number;
  z: number;
  /** Its height (m), its turn, and its own shade 0..1. */
  h: number;
  turn: number;
  tint: number;
}

/** The forest: a closed roof of crowns, and out of it the strange ones. */
export const TREES: Tree[] = (() => {
  const r = dice(5);
  const out: Tree[] = [];
  const cell = 26;
  const taken = new Map<string, number>();
  const n = Math.ceil(WOOD_R / cell);
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      const [x, z] = [(i + 0.15 + 0.7 * r()) * cell, (j + 0.15 + 0.7 * r()) * cell];
      const [a, b, c, e] = [r(), r(), r(), r()];
      const d = Math.hypot(x, z);
      if (d > WOOD_R) continue;
      // Far off, fewer and broader.
      const thin = smooth(700, WOOD_R, d);
      if (a < 0.62 * thin) continue;
      const s = shoreAt(x, z);
      if (s < 9 || lineGap(x, z) < 11 || !openGround(x, z, 8)) continue;
      // Whole groves of one strange kind, and lone ones between.
      const grove = noise(x * 0.0052 + 21, z * 0.0052 + 4);
      let kind: TreeKind = 'crown';
      if (b < 0.055 || (grove > 0.72 && b < 0.3)) kind = 'halo';
      else if (b < 0.13 || (grove < 0.27 && b < 0.5)) kind = 'parasol';
      else if (b < 0.165 || (s < 75 && b < 0.4)) kind = 'curl';
      else if (b < 0.22) kind = 'spire';
      const tall = { crown: 30, halo: 58, parasol: 47, curl: 34, spire: 56 }[kind];
      const near = 0.62 + 0.38 * smooth(10, 110, s);
      const big = kind === 'crown' ? 1 + 0.62 * thin : 1 + 0.3 * thin;
      const h = tall * (0.75 + 0.55 * c) * near * big;
      const key = `${Math.floor(x / 60)},${Math.floor(z / 60)}`;
      if (kind !== 'crown') {
        if ((taken.get(key) ?? 0) > 1) kind = 'crown';
        else taken.set(key, (taken.get(key) ?? 0) + 1);
      }
      out.push({
        kind,
        x,
        y: jungleLand(x, z) - 1,
        z,
        h: kind === 'crown' ? Math.min(h, 46) : h,
        turn: e * Math.PI * 2,
        tint: Math.min(
          1,
          Math.max(0, 0.25 + 0.5 * noise(x * 0.004, z * 0.004 + 60) + 0.5 * (r() - 0.4)),
        ),
      });
    }
  return out;
})();

/** The gas plants: great skins on stalks that fill, glow and let go, by the works that tap them. */
export interface Bladder {
  x: number;
  z: number;
  h: number;
  r: number;
  beat: number;
}
export const BLADDERS: Bladder[] = (() => {
  const r = dice(311);
  const out: Bladder[] = [];
  for (let i = 0; out.length < 46 && i < 9000; i++) {
    const near = out.length < 30;
    const a = r() * Math.PI * 2;
    const d = near ? 135 + 130 * r() : 420 + 800 * r();
    const [cx, cz] = near ? [GASWORKS.x, GASWORKS.z] : [0, 0];
    const [x, z] = [cx + Math.cos(a) * d, cz + Math.sin(a) * d];
    const size = near ? 9 + 12 * r() : 8 + 7 * r();
    if (shoreAt(x, z) < 6 || lineGap(x, z) < Math.min(size, 20)) continue;
    if (HIVES.some((h) => Math.hypot(h.x - x, h.z - z) < h.r * 1.2 + size)) continue;
    if (!near && !openGround(x, z, size)) continue;
    if (out.some((b) => Math.hypot(b.x - x, b.z - z) < (b.r + size) * 0.95)) continue;
    out.push({ x, z, h: 24 + 34 * r(), r: size, beat: r() });
  }
  return out;
})();

/** What a ship can hit, with the lake's surface at `ground`. */
export function jungleSolids(ground: number): MarsSolid[] {
  const tag = 'jungle';
  const col = (x: number, z: number, r: number, y0: number, y1: number): MarsSolid => ({
    kind: 'column',
    tag,
    x,
    z,
    r,
    y0: ground + y0,
    y1: ground + y1,
  });
  const out: MarsSolid[] = [];
  for (const p of PEAKS) {
    const y = jungleLand(p.x, p.z);
    out.push(
      col(p.x, p.z, p.r * 0.9, y - 40, y + p.h * 0.55),
      col(p.x, p.z, p.r * 0.66, y, y + p.h),
    );
  }
  for (const h of HIVES) {
    const y = jungleLand(h.x, h.z);
    out.push(col(h.x, h.z, h.r, y, y + h.h));
  }
  for (const b of BLADDERS)
    out.push({
      kind: 'ball',
      pos: [b.x, ground + jungleLand(b.x, b.z) + b.h, b.z],
      r: b.r * 0.9,
      tag,
    });
  out.push(col(0, 0, 34, -10, 66));
  for (const e of [-1, 1]) out.push(col(e * BLADES.x, BLADES.z, 26, BLADES.y, BLADES.y + 255));
  for (const [x, z, r, h] of [
    [GASWORKS.x - 34, GASWORKS.z - 52, 32, 62],
    [GASWORKS.x + 44, GASWORKS.z - 40, 27, 52],
    [GASWORKS.x + 52, GASWORKS.z + 46, 24, 46],
    [PUMPS.x - 46, PUMPS.z - 8, 40, 58],
  ])
    out.push(col(x, z, r, 0, h));
  return out;
}
