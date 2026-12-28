/**
 * The rock formations of Mars (docs/specs/drive-space.md, "Round 29"). Asked 2026-12-24: "show me
 * rocks on mars and rock formations. And how u blend it with the sand vibes. And how u can use cool
 * geological styles", and, with a photo of one he holds, "rose des sables vibes".
 *
 * Pure: the seven styles as shapes ("how far is this point from the rock"), where each stands, and
 * what of it is solid. Each shape is one piece, the sand banked against its foot included, and
 * stands on y = 0. The view (components/space/formations.ts) draws exactly this.
 */

import type { MarsSolid } from './mars-city';
import type { Field } from './surface-net';

type V3 = [number, number, number];

const fract = (v: number) => v - Math.floor(v);
const chanceAt = (i: number, j: number, k = 0) =>
  fract(Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453);
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Chances laid out in a block that repeats, so the noise is quick. */
const TABLE = Float32Array.from({ length: 4096 }, (_, i) =>
  chanceAt(i & 15, (i >> 4) & 15, i >> 8),
);
/** Soft noise, 0 to 1. */
function noise(x: number, y: number, z: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const k = Math.floor(z);
  const u = ease(x - i);
  const v = ease(y - j);
  const a = i & 15;
  const b = (i + 1) & 15;
  const c = (j & 15) << 4;
  const d = ((j + 1) & 15) << 4;
  const lo = (k & 15) << 8;
  const hi = ((k + 1) & 15) << 8;
  const p = TABLE[a | c | lo] + (TABLE[b | c | lo] - TABLE[a | c | lo]) * u;
  const q = TABLE[a | d | lo] + (TABLE[b | d | lo] - TABLE[a | d | lo]) * u;
  const r = TABLE[a | c | hi] + (TABLE[b | c | hi] - TABLE[a | c | hi]) * u;
  const s = TABLE[a | d | hi] + (TABLE[b | d | hi] - TABLE[a | d | hi]) * u;
  return mix(p + (q - p) * v, r + (s - r) * v, ease(z - k));
}

/** Two shapes run into each other over about `k` metres. */
function blend(a: number, b: number, k: number): number {
  const h = clamp(0.5 + (0.5 * (b - a)) / k);
  return mix(b, a, h) - k * h * (1 - h);
}

/** How far a bed at height y stands out (-1 worn back to 1 hard), stepping at real ledges. */
function ledge(y: number, thick: number, seed: number): number {
  const u = y / thick + 40;
  const i = Math.floor(u);
  const f = clamp((u - i - 0.72) / 0.28);
  return mix(chanceAt(i, seed), chanceAt(i + 1, seed), ease(f)) * 2 - 1;
}

/** Sand banked in a low mound `high` at the middle, gone under the floor past `wide`. */
const bank = (x: number, y: number, z: number, high: number, wide: number, long = wide) => {
  const far = (x / long) ** 2 + (z / wide) ** 2;
  return (y - high * (1.3 * Math.exp(-far * 1.47) - 0.3)) * 0.9;
};

export type FormationKind =
  | 'hoodoos'
  | 'arch'
  | 'yardangs'
  | 'wave'
  | 'honeycomb'
  | 'columns'
  | 'rose';

/** A solid lump: a ball round `at`, or a standing pillar `h` high with its foot at `at`. */
export interface Lump {
  at: V3;
  r: number;
  h?: number;
}

export interface Style {
  /** What a geologist calls it, and the plain name. */
  name: string;
  /** Half its box across x and z, and its top (m). */
  half: [number, number];
  high: number;
  field: Field;
  /** The sand banked against it, alone. */
  sand: Field;
  /** What you bump into. */
  solid: Lump[];
}

/* ── Hoodoos: rain and wind leave a spire under each hard cap ── */

const SPIRES: [number, number, number, number][] = [
  // x, z, radius, height
  [0, 0, 17, 128],
  [38, 20, 14, 98],
  [-34, 26, 15, 84],
  [-20, -36, 13, 106],
  [30, -34, 11, 70],
  [-66, -8, 11, 58],
  [72, -8, 10, 52],
  [4, 58, 10, 46],
];

const hoodoosSand: Field = (x, y, z) => bank(x, y, z, 20, 118);
const hoodoos: Field = (x, y, z) => {
  let d = 1e9;
  const wear = noise(x * 0.09, y * 0.05, z * 0.09) - 0.5;
  for (let i = 0; i < SPIRES.length; i++) {
    const [sx, sz, r, h] = SPIRES[i];
    const u = clamp(y / h);
    const dx = x - sx - 5 * Math.sin(y * 0.035 + i * 2);
    const dz = z - sz - 5 * Math.cos(y * 0.031 + i * 3);
    const far = Math.sqrt(dx * dx + dz * dz);
    if (far - r * 3 > 60) {
      d = Math.min(d, far - r * 3);
      continue;
    }
    // Wide at the foot, drawn in to a neck just under the cap, ribbed bed by bed.
    const wide = r * (1.75 - 1.15 * ease(clamp(u * 1.15))) + r * 0.24 * ledge(y + i * 7, 9.5, 3);
    const shaft = Math.max((far - wide - wear * r * 0.6) * 0.8, y - h);
    const cap =
      (Math.sqrt((far / (r * 1.06)) ** 2 + ((y - h) / (r * 0.52)) ** 2) - 1) * r * 0.5 -
      wear * r * 0.5;
    d = blend(d, Math.min(shaft, blend(shaft, cap, 3)), 9);
  }
  return blend(d, hoodoosSand(x, y, z), 16);
};

/* ── A natural arch: a fin of layered rock worn right through ── */

/** The hole: its middle's height, and half its width and height. */
export const ARCH_HOLE = { y: 44, half: 58, high: 56 };

/** Two banks, one to each leg, with the way through left low. */
const archSand: Field = (x, y, z) =>
  Math.min(bank(x - 94, y, z, 22, 78, 92), bank(x + 94, y, z, 24, 82, 92));
const arch: Field = (x, y, z) => {
  const lump = noise(x * 0.03 + 3, y * 0.03, z * 0.03) - 0.5;
  const fine = noise(x * 0.11, y * 0.11 + 5, z * 0.11) - 0.5;
  const top = 132 - 0.0021 * x * x + 16 * lump;
  const thick =
    25 + 13 * (1 - clamp(y / 70)) + 4.2 * ledge(y - x * 0.07, 12, 11) + 16 * lump + 6 * fine;
  const ends = Math.abs(x + 8 * Math.sin(y * 0.03)) - 128 + y * 0.24 - 14 * lump;
  const bend = z - 14 * Math.sin(x * 0.013);
  const fin = -blend(-blend(Math.abs(bend) - thick, y - top, -14), -ends, 16);
  const { y: hy, half, high } = ARCH_HOLE;
  const hole =
    (Math.sqrt(((x - 8) / half) ** 2 + ((y - hy) / high) ** 2) - 1) * 50 -
    5 * lump -
    2.4 * ledge(y - x * 0.07, 12, 5);
  const rock = -blend(-fin, hole, 9);
  return blend(rock * 0.8, archSand(x, y, z), 18);
};

/* ── Yardangs: ridges the wind has cut into ships' hulls ── */

const RIDGES: [number, number, number, number, number][] = [
  // x, z, half length, half width, height
  [0, 0, 150, 26, 52],
  [-46, 74, 108, 20, 36],
  [58, -72, 112, 21, 41],
  [104, 60, 70, 14, 23],
  [-112, -66, 62, 13, 21],
];

const yardangsSand: Field = (x, y, z) => bank(x, y, z, 11, 128, 210);
const yardangs: Field = (x, y, z) => {
  let d = 1e9;
  // Flutes run with the wind, along x.
  const flute =
    noise(x * 0.012, y * 0.16, z * 0.16) * 0.7 + noise(x * 0.03 + 9, y * 0.34, z * 0.34) * 0.3;
  for (const [rx, rz, long, wide, high] of RIDGES) {
    const u = (x - rx) / long;
    // A blunt prow into the wind, a long tail behind it.
    const s = clamp((1 - u) / 2);
    const plan = Math.abs(u) < 1 ? (Math.sqrt(s) * (1 - s ** 5)) / 0.68 : 0;
    const up = clamp(y / high);
    // Undercut at the foot, where the blown sand bites.
    const side =
      wide * plan * Math.sqrt(Math.max(0, 1 - up ** 2.6)) * (0.76 + 0.3 * ease(clamp(up * 3)));
    const crest = high * Math.min(1, plan * 1.05);
    const q = Math.max(
      Math.abs(z - rz) - side - (flute - 0.5) * 11 - 1.5 * ledge(y, 7, 23),
      y - crest - (flute - 0.5) * 7,
      (Math.abs(u) - 1) * long,
    );
    d = Math.min(d, q * 0.75);
  }
  return blend(d, yardangsSand(x, y, z), 9);
};

/* ── The wave: old dunes turned to stone, worn into bowls and swirls ── */

const waveTop = (x: number, z: number) => {
  const wx = x + 34 * Math.sin(z * 0.021 + 1);
  const wz = z + 30 * Math.sin(x * 0.018);
  const far = (x / 172) ** 2 + (z / 128) ** 2;
  const swell = 62 * Math.exp(-far * 1.5) - 12;
  const trough = Math.abs(Math.sin(wx * 0.021 + wz * 0.011));
  const cross = Math.abs(Math.sin(wz * 0.026 - wx * 0.006 + 1.1));
  return swell * (0.36 + 0.64 * trough ** 0.8 * (0.62 + 0.38 * cross)) + 9 * trough;
};

const wave: Field = (x, y, z) => {
  // Its thin beds stand out as fine steps, tilted one set against the next.
  const set = y + 0.2 * x * Math.sin(z * 0.012) + 9 * Math.sin(x * 0.016 + z * 0.01);
  const steps = 1.5 * ledge(set, 4.2, 31);
  const edge = (x / 190) ** 2 + (z / 146) ** 2;
  return (y - waveTop(x, z) - steps + 26 * Math.max(0, edge - 0.55)) * 0.62;
};

/* ── Honeycomb rock: salt and wind eat it into hollows ── */

const honeycombSand: Field = (x, y, z) => bank(x, y, z, 17, 104);
const honeycomb: Field = (x, y, z) => {
  const lump = noise(x * 0.028 + 7, y * 0.028, z * 0.028) - 0.5;
  const body =
    (Math.sqrt((x / 62) ** 2 + ((y - 30) / 66) ** 2 + (z / 50) ** 2) - 1) * 50 -
    52 * lump -
    4 * ledge(y, 17, 41);
  let rock = body;
  if (Math.abs(body) < 22) {
    // Hollows of every size, packed close, with thin walls left between them.
    const cell = 13;
    const [gx, gy, gz] = [x / cell, y / (cell * 0.8), z / cell];
    const [i, j, k] = [Math.floor(gx), Math.floor(gy), Math.floor(gz)];
    let near = 9;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (let c = -1; c <= 1; c++) {
          const h = TABLE[((i + a) & 15) | (((j + b) & 15) << 4) | (((k + c) & 15) << 8)];
          const o = i + a + 0.2 + 0.6 * h - gx;
          const p = j + b + 0.2 + 0.6 * fract(h * 17.3) - gy;
          const q = k + c + 0.2 + 0.6 * fract(h * 71.7) - gz;
          near = Math.min(near, Math.sqrt(o * o + p * p + q * q) - 0.3 - 0.26 * fract(h * 7.1));
        }
    // A few smooth faces are left between the eaten ones.
    const whole = clamp((noise(x * 0.026, y * 0.026 + 3, z * 0.026) - 0.62) * 6);
    rock = -blend(-body, (near + 0.5 * whole) * cell, 1.6);
  }
  return blend(rock * 0.75, honeycombSand(x, y, z), 13);
};

/* ── Basalt columns: lava that cracked into six-sided pillars as it cooled ── */

/** The pillars, by middle, height and tilt; each is as wide as COLUMN says. */
export const COLUMN = 8.4;
export const PILLARS: { x: number; z: number; h: number; tip: [number, number] }[] = (() => {
  const out: { x: number; z: number; h: number; tip: [number, number] }[] = [];
  for (let i = -9; i <= 9; i++)
    for (let j = -9; j <= 9; j++) {
      const x = COLUMN * Math.sqrt(3) * (i + j / 2);
      const z = COLUMN * 1.5 * j;
      const far = Math.hypot(x * 0.86, z * 1.1) / 88;
      if (far > 1) continue;
      const step = chanceAt(i, j, 5);
      // High at the back, coming down to the sand like a stair.
      const h =
        94 * (1 - far ** 2.2) * (0.62 + 0.38 * Math.sin(x * 0.032 + 0.5)) + (step - 0.5) * 17;
      if (h < 5) continue;
      out.push({
        x,
        z,
        h,
        tip: [(chanceAt(i, j, 6) - 0.5) * 0.3, (chanceAt(i, j, 7) - 0.5) * 0.3],
      });
    }
  return out;
})();

/** Only the sand they stand in: the pillars have edges too clean for the net. */
const columns: Field = (x, y, z) => bank(x, y, z, 19, 122);

/* ── A desert rose: blades of gypsum grown through the sand ── */

/**
 * Its blades, in a few families. Those of a family stand side by side at nearly one tilt, as in the
 * one he holds, and each family crosses the others.
 */
const BLADES = Array.from({ length: 30 }, (_, i) => {
  const family = i % 6;
  const a = family * 2.399963 + 0.4;
  const row = Math.floor(i / 6) - 2;
  const lean = 0.35 + 0.5 * chanceAt(family, 2) + 0.12 * (chanceAt(i, 5) - 0.5);
  // Which way the blade faces: mostly sideways, so it stands up and shows its rim.
  const face: V3 = [
    Math.cos(a + 0.1 * row) * Math.cos(lean),
    Math.sin(lean),
    Math.sin(a + 0.1 * row) * Math.cos(lean),
  ];
  // It grows out along the way its family does, away from the middle.
  const out: V3 = [-Math.sin(a) * 0.75, 0.66, Math.cos(a) * 0.75];
  const push = 14 + 16 * chanceAt(i, 4);
  const at = [0, 1, 2].map((k) => out[k] * push + face[k] * row * 10.5) as V3;
  return { at, face, r: 25 + 15 * chanceAt(i, 9) };
});

const roseSand: Field = (x, y, z) => bank(x, y, z, 12, 86);
const rose: Field = (x, y, z) => {
  const yy = y - 14;
  const core = Math.sqrt(x * x + yy * yy + z * z);
  if (core > 105) return core - 80;
  let d = core - 15;
  const grit = noise(x * 0.2, y * 0.2, z * 0.2) - 0.5;
  for (const { at, face, r } of BLADES) {
    const [px, py, pz] = [x - at[0], yy - at[1], z - at[2]];
    if (px * px + py * py + pz * pz > (r + 14) ** 2) continue;
    const off = px * face[0] + py * face[1] + pz * face[2];
    const far = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - off * off)) / r;
    // Bowed a little like a petal, thick in the middle, its rim round and worn.
    const bow = off - 5 * far * far;
    // Broken, never a true round.
    const torn = far + 0.34 * (noise(x * 0.055 + r, y * 0.055, z * 0.055) - 0.5);
    const past = Math.max(0, torn - 0.9) * r;
    const blade = Math.sqrt(bow * bow + past * past) - 2.9 + 1.1 * far;
    d = blend(d, blade * 0.85 - grit * 1.5, 1.1);
  }
  return blend(d, roseSand(x, y, z), 6);
};

/* ── The styles, and where they stand ──────────────────────── */

const ball = (x: number, y: number, z: number, r: number): Lump => ({ at: [x, y, z], r });
const pillar = (x: number, z: number, r: number, h: number): Lump => ({ at: [x, 0, z], r, h });

/** The basalt stair as a handful of fat pillars, each as high as the lowest real one inside it. */
const STAIR: Lump[] = (() => {
  const out: Lump[] = [];
  const r = 17;
  for (let x = -68; x <= 68; x += 34)
    for (let z = -68; z <= 68; z += 34) {
      const near = PILLARS.filter((p) => Math.hypot(p.x - x, p.z - z) < r);
      const h = near.length > 3 ? near.reduce((s, p) => s + p.h, 0) / near.length : 0;
      if (h > 24) out.push(pillar(x, z, r, h));
    }
  return out;
})();

export const STYLES: Record<FormationKind, Style> = {
  hoodoos: {
    name: 'Hoodoos',
    half: [128, 128],
    high: 146,
    field: hoodoos,
    sand: hoodoosSand,
    solid: SPIRES.map(([x, z, r, h]) => pillar(x, z, r, h)),
  },
  arch: {
    name: 'Natural arch',
    half: [196, 100],
    high: 152,
    field: arch,
    sand: archSand,
    solid: [
      pillar(-96, 0, 26, 104),
      pillar(100, 0, 26, 100),
      ...[-66, -33, 0, 33, 66].map((x) => ball(x, 119 - x * x * 0.0028, 0, 15)),
    ],
  },
  yardangs: {
    name: 'Yardangs',
    half: [226, 138],
    high: 60,
    field: yardangs,
    sand: yardangsSand,
    solid: RIDGES.flatMap(([x, z, long, wide, high]) =>
      [-0.6, -0.1, 0.38].map((u) =>
        ball(x + u * long, high * 0.35, z, Math.min(wide * 1.1, high * 0.6)),
      ),
    ),
  },
  wave: {
    name: 'Cross-bedded sandstone',
    half: [210, 160],
    high: 66,
    field: wave,
    // Bare to its edge: the floor's own sand laps over it.
    sand: (_x, y) => y - 1.5,
    solid: [
      [-60, -26],
      [0, 0],
      [58, 20],
      [-14, 52],
      [18, -56],
    ].map(([x, z]) => ball(x, waveTop(x, z) - 40, z, 40)),
  },
  honeycomb: {
    name: 'Honeycomb rock',
    half: [116, 112],
    high: 108,
    field: honeycomb,
    sand: honeycombSand,
    solid: [ball(0, 34, 0, 46), ball(24, 26, 0, 34), ball(-24, 26, 0, 34), ball(0, 62, 0, 28)],
  },
  columns: {
    name: 'Basalt columns',
    half: [132, 132],
    high: 24,
    field: columns,
    sand: columns,
    solid: STAIR,
  },
  rose: {
    name: 'Desert rose',
    half: [96, 96],
    high: 84,
    field: rose,
    sand: roseSand,
    solid: [ball(0, 24, 0, 34), ball(0, 44, 0, 22)],
  },
};

export interface Formation {
  kind: FormationKind;
  x: number;
  z: number;
  scale: number;
  yaw: number;
}

/** In families, as the ground would sort them, clear of towns, lakes, lanes and other plans. */
export const FORMATIONS: Formation[] = [
  // By the home gate and the dish fields: the arch you meet first.
  { kind: 'arch', x: -800, z: -850, scale: 1, yaw: 0.35 },
  { kind: 'rose', x: -470, z: -1000, scale: 0.8, yaw: 0 },
  // West, between the cliffs and the row of gates.
  { kind: 'hoodoos', x: -2110, z: 250, scale: 1.2, yaw: 0.6 },
  { kind: 'columns', x: -2330, z: 660, scale: 1.25, yaw: 2.2 },
  { kind: 'rose', x: -1960, z: 800, scale: 1, yaw: 1 },
  // South, behind the dome city.
  { kind: 'honeycomb', x: -500, z: 2320, scale: 1.3, yaw: 0.4 },
  { kind: 'wave', x: 60, z: 2620, scale: 1.7, yaw: 0.3 },
  { kind: 'rose', x: 640, z: 2280, scale: 1.7, yaw: 2 },
  { kind: 'hoodoos', x: 760, z: 2820, scale: 1.5, yaw: 3.4 },
  { kind: 'yardangs', x: -900, z: 2950, scale: 1.5, yaw: 0.2 },
  // East, in the open desert past the towers.
  { kind: 'yardangs', x: 3050, z: 260, scale: 1.5, yaw: 0.15 },
  { kind: 'arch', x: 2960, z: -520, scale: 1.5, yaw: -0.5 },
  { kind: 'columns', x: 3080, z: -1180, scale: 1.7, yaw: 0.4 },
  { kind: 'wave', x: 3480, z: -760, scale: 1.4, yaw: 1.3 },
  { kind: 'rose', x: 2900, z: -90, scale: 1.2, yaw: 0.5 },
  { kind: 'honeycomb', x: 2880, z: 900, scale: 1.4, yaw: 2 },
];

/** A point of a formation's own space, out on the plain. */
export function onPlain(f: Formation, [x, y, z]: V3): V3 {
  const [c, s] = [Math.cos(f.yaw) * f.scale, Math.sin(f.yaw) * f.scale];
  return [f.x + x * c + z * s, y * f.scale, f.z - x * s + z * c];
}

/** Everything of the formations you can bump into. */
export function formationSolids(ground: number): MarsSolid[] {
  return FORMATIONS.flatMap((f) =>
    STYLES[f.kind].solid.map(({ at, r, h }): MarsSolid => {
      const [x, y, z] = onPlain(f, at);
      const tag = 'formation';
      if (h === undefined) return { kind: 'ball', pos: [x, ground + y, z], r: r * f.scale, tag };
      return { kind: 'column', x, z, r: r * f.scale, y0: ground, y1: ground + h * f.scale, tag };
    }),
  );
}

/** How far a formation reaches over the plain, sand and all (m). */
export const reachOf = (f: Formation) => Math.max(...STYLES[f.kind].half) * f.scale;

/** The race ground of the Mars Rally, which keeps its own clean sand. */
const RACE = { x0: -2230, x1: 1240, z0: -4060, z1: -1220 };

/** How richly moss may grow on the sand here (0..1): thick round the rocks, thin far out. */
export function mossAt(x: number, z: number): number {
  let best = 0;
  // Bare on the race ground, and thinning toward its edge.
  const dx = Math.max(RACE.x0 - x, x - RACE.x1, 0);
  const dz = Math.max(RACE.z0 - z, z - RACE.z1, 0);
  let bare = clamp(Math.hypot(dx, dz) / 120);
  for (const f of FORMATIONS) {
    const gap = Math.hypot(x - f.x, z - f.z) - reachOf(f) * 0.7;
    best = Math.max(best, 1 - clamp(gap / 420));
    // The basalt pillars stand clean, on clean sand.
    if (f.kind === 'columns')
      bare = Math.min(bare, clamp((Math.hypot(x - f.x, z - f.z) - reachOf(f)) / 120));
  }
  return best * bare;
}
