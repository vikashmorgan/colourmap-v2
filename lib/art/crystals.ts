/**
 * Crystals for the space game: the shapes and the looks, as plain numbers (asked 2026-12-24: "show me
 * different crystals … like pyrite, but more crystalline"). Every shard is a convex solid kept as the
 * flat faces that bound it, so the drawing can follow light through it.
 */

export type Vec = [number, number, number];
/** A face: its outward direction, and how far it stands from the middle. */
export type Face = [number, number, number, number];
export type Shard = Face[];

export const MAX_FACES = 26;
export const MAX_SHARDS = 64;

export const CRYSTAL_SHAPES = [
  'cubes',
  'faceted',
  'point',
  'cluster',
  'blades',
  'octahedra',
  'staircase',
  'crown',
  'spray',
  'sprig',
  'raft',
  'gateway',
  'meteor',
  'boulder',
] as const;
export type CrystalShape = (typeof CRYSTAL_SHAPES)[number];

const TAU = Math.PI * 2;
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec): Vec => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Moves a shard: its own up turns to `up`, spun by `spin` about it, then carried to `at`. */
export function place(shard: Shard, at: Vec, up: Vec = [0, 1, 0], spin = 0): Shard {
  const y = unit(up);
  const x0 = unit(cross(y, Math.abs(y[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
  const z0 = cross(x0, y);
  const c = Math.cos(spin);
  const s = Math.sin(spin);
  const x: Vec = [x0[0] * c + z0[0] * s, x0[1] * c + z0[1] * s, x0[2] * c + z0[2] * s];
  const z = cross(x, y);
  return shard.map(([a, b, d, h]) => {
    const n: Vec = [
      x[0] * a + y[0] * b + z[0] * d,
      x[1] * a + y[1] * b + z[1] * d,
      x[2] * a + y[2] * b + z[2] * d,
    ];
    return [...n, h + dot(n, at)];
  });
}

function box(a: number, b: number, c: number): Shard {
  return [
    [1, 0, 0, a],
    [-1, 0, 0, a],
    [0, 1, 0, b],
    [0, -1, 0, b],
    [0, 0, 1, c],
    [0, 0, -1, c],
  ];
}

/**
 * A six-sided crystal along y, from `low` to `high`, `r` wide. The sides and the point are never
 * quite even, as in real quartz. `slope` is how steep the point is; `flat` squeezes it to a blade.
 */
function prism(
  rnd: () => number,
  o: { r: number; low: number; high: number; slope?: number; flat?: number; both?: boolean },
): Shard {
  const { r, low, high, slope = 0.5, flat = 1, both = false } = o;
  const out: Shard = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const n = unit([Math.cos(a), 0, Math.sin(a) / flat]);
    const w = r * (0.86 + 0.24 * rnd()) * Math.hypot(n[0], n[2] * flat);
    out.push([...n, w]);
    const tip = (top: number, way: number) => {
      const m = unit([n[0], slope * way, n[2]]);
      const drop = (i % 2 ? 0.1 : 0.0) + 0.16 * rnd();
      out.push([...m, m[1] * (top - way * drop * r)]);
    };
    tip(high, 1);
    if (both) tip(low, -1);
  }
  if (!both) out.push([0, -1, 0, -low]);
  return out;
}

/**
 * One great crystal, grown the way cathedral quartz does: a core, and round it steps of the same
 * crystal, all pointing one way, ending at different heights. `wide` is how broad, `long` half its
 * length, both with the steps on. The core comes first.
 */
function cathedral(rnd: () => number, wide: number, long: number, steps: number): Shard[] {
  const core = { r: wide * 0.62, low: -long * 0.94, high: long, slope: 0.55, both: true };
  const out = [prism(rnd, core)];
  for (let i = 0; i < steps; i++) {
    const a = i * 2.39996 + rnd() * 0.4;
    const u = (i + 0.5) / steps;
    const r = wide * (0.44 - 0.26 * u) * (0.8 + 0.4 * rnd());
    const far = wide * (0.5 + 0.34 * u);
    // The further out, the shorter; each sits a little up or down the core.
    const half = long * (0.8 - 0.5 * u) * (0.75 + 0.4 * rnd());
    const y = (rnd() - 0.5) * 1.5 * (long * 0.92 - half);
    const step = prism(rnd, { r, low: -half, high: half, slope: 0.55, both: true });
    const at: Vec = [far * Math.cos(a), y, far * Math.sin(a)];
    out.push(place(step, at, [(rnd() - 0.5) * 0.07, 1, (rnd() - 0.5) * 0.07], Math.PI / 2));
  }
  return out;
}

const octahedron = (h: number): Shard =>
  [-1, 1].flatMap((x) =>
    [-1, 1].flatMap((y) => [-1, 1].map((z): Face => [...unit([x, y, z]), h / Math.sqrt(3)])),
  );

/** Pyrite's own twelve-sided form, its corners cut by a cube and an octahedron. */
function pyritohedron(h: number): Shard {
  const out: Shard = [];
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      out.push([...unit([0, a, 2 * b]), h], [...unit([a, 2 * b, 0]), h]);
      out.push([...unit([2 * b, 0, a]), h]);
    }
  for (const f of box(h * 1.09, h * 1.09, h * 1.09)) out.push(f);
  for (const [x, y, z] of octahedron(1)) out.push([x, y, z, h * 1.23]);
  return out;
}

const snap = (v: number) => Math.round(v / 0.11) * 0.11;

/** An explosion of crystals out of the ground at y = 0: long ones up, short ones out to the sides. */
function burst(rnd: () => number, n: number): Shard[] {
  const out: Shard[] = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const lean = 0.06 + 1.3 * u ** 0.8;
    const a = i * 2.39996;
    const up: Vec = [Math.sin(lean) * Math.cos(a), Math.cos(lean), Math.sin(lean) * Math.sin(a)];
    const high = (1.2 - 0.62 * u) * (0.62 + 0.45 * rnd());
    const r = (0.115 - 0.06 * u) * (0.65 + 0.6 * rnd());
    out.push(place(prism(rnd, { r, low: -0.12, high }), [0, -0.06, 0], up, a));
  }
  return out;
}

/** Each shape about 1 from the middle to its edge. */
export function crystalShards(shape: CrystalShape): Shard[] {
  const rnd = seeded(97 + CRYSTAL_SHAPES.indexOf(shape) * 131);
  switch (shape) {
    case 'cubes': {
      // Pyrite cubes grown through each other.
      const lean: Vec = [0.18, 1, 0.1];
      return [
        place(box(0.5, 0.5, 0.5), [0, 0, 0], lean, 0.1),
        place(box(0.3, 0.3, 0.3), [0.46, 0.4, 0.28], lean, 0.1),
        place(box(0.25, 0.25, 0.25), [-0.5, 0.36, 0.3], [0.5, 1, -0.3], 0.7),
        place(box(0.32, 0.32, 0.32), [-0.3, -0.45, 0.32], lean, 0.1),
        place(box(0.2, 0.2, 0.2), [0.5, -0.3, 0.46], [-0.4, 1, 0.5], 0.4),
        place(box(0.26, 0.26, 0.26), [0.1, 0.6, -0.3], [0.1, 1, 0.5], 1.0),
        place(box(0.15, 0.15, 0.15), [0.12, 0.56, 0.42], lean, 0.1),
        place(box(0.12, 0.12, 0.12), [-0.62, 0.02, 0.4], lean, 0.1),
        place(box(0.28, 0.28, 0.28), [0.5, -0.4, -0.3], lean, 0.1),
        place(box(0.1, 0.1, 0.1), [0.2, -0.56, 0.52], [0.6, 1, 0.2], 0.3),
      ];
    }
    case 'faceted':
      return [
        place(pyritohedron(0.6), [0, 0.06, 0], [0.45, 1, 0.5], 0.75),
        place(pyritohedron(0.42), [0.36, -0.34, 0.14], [0.5, 1, 0], 0.9),
        place(pyritohedron(0.27), [-0.42, -0.4, 0.2], [0, 1, 0.7], 0.2),
        place(pyritohedron(0.15), [-0.14, -0.62, 0.36], [0.7, 1, 0.4], 0.5),
      ];
    case 'point': {
      const main = prism(rnd, { r: 0.33, low: -1.12, high: 1.12, slope: 0.52, both: true });
      return [
        place(main, [0, 0, 0], [0.1, 1, 0.05], 0.3),
        place(
          prism(rnd, { r: 0.13, low: -0.42, high: 0.5, slope: 0.5, both: true }),
          [0.32, -0.3, 0.16],
          [0.42, 1, 0.1],
          0.2,
        ),
      ];
    }
    case 'cluster': {
      const out: Shard[] = [];
      for (let i = 0; i < 26; i++) {
        // A golden spiral over the whole ball, the long ones pointing up.
        const y = 1 - (2 * (i + 0.5)) / 26;
        const a = i * 2.39996;
        const w = Math.sqrt(1 - y * y);
        const up = unit([w * Math.cos(a), y + 0.25, w * Math.sin(a)]);
        const long = 0.42 + 0.34 * Math.max(0, up[1]) + 0.26 * rnd();
        const r = 0.085 + 0.075 * rnd() + (i < 3 ? 0.06 : 0);
        out.push(
          place(
            prism(rnd, { r, low: -0.05, high: long + (i < 3 ? 0.18 : 0) }),
            [0, -0.1, 0],
            up,
            a,
          ),
        );
      }
      return out;
    }
    case 'blades': {
      const out: Shard[] = [];
      for (let i = 0; i < 24; i++) {
        const a = (i / 23 - 0.5) * 2.5 + (rnd() - 0.5) * 0.12;
        const up: Vec = [Math.sin(a), Math.cos(a), (rnd() - 0.5) * 0.75];
        const high = (1.25 + 0.5 * rnd()) * (1 - 0.2 * Math.abs(a));
        const blade = prism(rnd, {
          r: 0.06 + 0.05 * rnd(),
          low: -0.24 - 0.2 * rnd(),
          high,
          slope: 0.22,
          flat: 0.45,
          both: true,
        });
        out.push(place(blade, [0, -0.62, 0], up, rnd() * 3));
      }
      return out;
    }
    case 'octahedra':
      return [
        place(octahedron(0.72), [0, 0.2, 0], [0.12, 1, 0.08], 0.4),
        place(octahedron(0.5), [0.12, -0.52, 0.1], [0.12, 1, 0.08], 0.4),
        place(octahedron(0.34), [-0.42, -0.14, 0.34], [0.12, 1, 0.08], 0.4),
        place(octahedron(0.3), [0.5, 0.06, 0.26], [0.3, 1, -0.2], 0.9),
        place(octahedron(0.22), [-0.14, 0.62, 0.3], [0.12, 1, 0.08], 0.4),
        place(octahedron(0.24), [-0.3, -0.62, 0.0], [-0.4, 1, 0.2], 0.1),
      ];
    case 'staircase': {
      // Bismuth: each cube grew at its edges only, so its faces step down like stairs.
      const out: Shard[] = [];
      const grow = (at: Vec, size: number, steps: number, up: Vec, spin: number) => {
        const w = size / (steps + 0.6);
        for (let k = 0; k < steps; k++) {
          const s = size - k * w;
          const h = w / 2;
          const e = s - h;
          for (const a of [-1, 1])
            for (const b of [-1, 1]) {
              const bars: [Shard, Vec][] = [
                [box(s, h, h), [0, a * e, b * e]],
                [box(h, s, h), [a * e, 0, b * e]],
                [box(h, h, s), [a * e, b * e, 0]],
              ];
              for (const [bar, mid] of bars) out.push(place(place(bar, mid), at, up, spin));
            }
        }
      };
      grow([-0.1, -0.12, 0], 0.62, 3, [0.2, 1, 0.25], 0.5);
      grow([0.5, 0.52, 0.2], 0.3, 2, [0.2, 1, 0.25], 0.5);
      return out;
    }
    case 'crown': {
      const both = true;
      const out = [
        place(prism(rnd, { r: 0.2, low: -0.8, high: 0.95, slope: 0.4, both }), [0, 0, 0]),
      ];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        const h = 0.2 + 0.16 * rnd() + (i % 4 === 0 ? 0.14 : 0);
        const shard = prism(rnd, { r: 0.055 + 0.04 * rnd(), low: -h, high: h, slope: 0.35, both });
        const far = 0.86 + 0.06 * rnd();
        const mid: Vec = [far * Math.cos(a), (rnd() - 0.5) * 0.1, far * Math.sin(a)];
        out.push(place(shard, mid, [0.28 * Math.cos(a), 1, 0.28 * Math.sin(a)], rnd()));
      }
      return out;
    }
    case 'spray':
      return burst(rnd, 30);
    case 'sprig':
      return burst(rnd, 8);
    case 'raft': {
      // A floating block of cubes on one grid, some raised and some hanging: a small dark city.
      const out: Shard[] = [];
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39996;
        const far = 0.86 * Math.sqrt(i / 26);
        const h = 0.24 * (1 - 0.62 * far) * (0.7 + 0.6 * rnd());
        const y = (rnd() - 0.55) * 0.34 * (1 - 0.5 * far);
        const at: Vec = [snap(far * Math.cos(a)), y, snap(far * Math.sin(a) * 0.8)];
        out.push(place(box(h, h * (0.8 + 0.7 * rnd()), h), at));
      }
      return out;
    }
    case 'meteor':
      return cathedral(rnd, 0.52, 1.12, 20);
    case 'boulder':
      return cathedral(rnd, 0.82, 0.92, 26);
    case 'gateway': {
      // Dark cubes standing in a ring, wide enough to fly through.
      const out: Shard[] = [];
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU;
        const h = 0.13 + 0.07 * rnd() + (i % 5 === 0 ? 0.05 : 0);
        const far = 0.72 + 0.09 * rnd();
        const at: Vec = [far * Math.cos(a), far * Math.sin(a), (rnd() - 0.5) * 0.16];
        out.push(place(box(h, h, h * (0.9 + 0.6 * rnd())), at, [0.16, 1, 0], 0.12));
      }
      for (let i = 0; i < 12; i++) {
        const a = rnd() * TAU;
        const h = 0.03 + 0.04 * rnd();
        const far = 0.95 + 0.12 * rnd();
        const at: Vec = [far * Math.cos(a), far * Math.sin(a), (rnd() - 0.5) * 0.4];
        out.push(place(box(h, h, h), at, [rnd() - 0.5, 1, rnd() - 0.5], rnd()));
      }
      return out;
    }
  }
}

/** The corners of each face of a shard, in order round it (empty where a face is cut away). */
export function faceCorners(shard: Shard): Vec[][] {
  const EPS = 1e-5;
  return shard.map((f, i) => {
    const found: Vec[] = [];
    for (let j = 0; j < shard.length; j++)
      for (let k = j + 1; k < shard.length; k++) {
        if (j === i || k === i) continue;
        const a: Vec = [f[0], f[1], f[2]];
        const b: Vec = [shard[j][0], shard[j][1], shard[j][2]];
        const c: Vec = [shard[k][0], shard[k][1], shard[k][2]];
        const bc = cross(b, c);
        const det = dot(a, bc);
        if (Math.abs(det) < 1e-7) continue;
        const ca = cross(c, a);
        const ab = cross(a, b);
        const p = [0, 1, 2].map(
          (m) => (f[3] * bc[m] + shard[j][3] * ca[m] + shard[k][3] * ab[m]) / det,
        ) as Vec;
        if (shard.some((g) => dot(g, p) > g[3] + EPS)) continue;
        if (found.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < EPS * 4))
          continue;
        found.push(p);
      }
    if (found.length < 3) return [];
    const mid = [0, 1, 2].map((m) => found.reduce((s, p) => s + p[m], 0) / found.length) as Vec;
    const n: Vec = [f[0], f[1], f[2]];
    const u = unit([found[0][0] - mid[0], found[0][1] - mid[1], found[0][2] - mid[2]]);
    const v = cross(n, u);
    const angle = (p: Vec) => {
      const d: Vec = [p[0] - mid[0], p[1] - mid[1], p[2] - mid[2]];
      return Math.atan2(dot(d, v), dot(d, u));
    };
    return found.sort((p, q) => angle(p) - angle(q));
  });
}

/** How a crystal is made: polished metal, or clear stone that light goes through. */
export interface CrystalLook {
  id: string;
  name: string;
  family: 'metal' | 'mars' | 'clear' | 'glow';
  /** Colour at the root and at the tips (metal: what it reflects; clear: what it lets through). */
  root: string;
  tip: string;
  clear: boolean;
  /** 0 mirror, 1 dull. */
  rough: number;
  /** Fine growth lines across the faces, as on pyrite. */
  lines: number;
  /** How much Mars rock still clings to it, and the rock's colour. */
  crust: number;
  rock: string;
  /** Green-blue weathering, as on old copper. */
  patina: number;
  /** Oil-film colours, as on bismuth. */
  film: number;
  /** Mist inside a clear one. */
  milk: number;
  /** Light from inside: its colour and strength. */
  glow: string;
  power: number;
}

const look = (
  id: string,
  name: string,
  family: CrystalLook['family'],
  root: string,
  tip: string,
  more: Partial<CrystalLook> = {},
): CrystalLook => ({
  id,
  name,
  family,
  root,
  tip,
  clear: family === 'clear' || family === 'glow',
  rough: 0.12,
  lines: 0,
  crust: 0,
  rock: '#7d4a30',
  patina: 0,
  film: 0,
  milk: 0.25,
  glow: '#000000',
  power: 0,
  ...more,
});

export const CRYSTAL_LOOKS: CrystalLook[] = [
  look('pyrite', 'Pyrite gold', 'metal', '#cdb06a', '#f2dda0', { lines: 1, rough: 0.14 }),
  look('silver', 'Silver steel', 'metal', '#a9a49c', '#e6e0d6', { rough: 0.08 }),
  look('copper', 'Polished copper', 'metal', '#a85e38', '#eda06c', { rough: 0.12, lines: 0.3 }),
  look('bronze', 'Dark bronze', 'metal', '#4a3324', '#a07048', { rough: 0.2, lines: 0.5 }),
  look('rainbow', 'Rainbow metal', 'metal', '#d8b880', '#e8c8a0', { rough: 0.12, film: 1 }),

  look('rust', 'Rust red metal', 'mars', '#74382a', '#d88860', { rough: 0.2, crust: 0.3 }),
  look('sand', 'Sand gold in rock', 'mars', '#b98a50', '#f2cf94', { crust: 0.4, lines: 0.8 }),
  look('verdigris', 'Copper gone green', 'mars', '#a85e38', '#e89a66', { patina: 1, rough: 0.18 }),
  look('ember', 'Dark metal, red rock', 'mars', '#3b271b', '#c0683c', {
    crust: 0.45,
    rock: '#8a4326',
    rough: 0.16,
  }),

  look('lake', 'Lake green', 'clear', '#0f8a58', '#9cec94', { milk: 0.4 }),
  look('teal', 'Blue into green', 'clear', '#1060b0', '#84ecb0', { milk: 0.35 }),
  look('sulfur', 'Sulfur yellow', 'clear', '#d08a18', '#fbdc6c', { milk: 0.5 }),
  look('deep', 'Deep blue', 'clear', '#1c4690', '#88bee0', { milk: 0.35 }),
  look('amber', 'Mars amber', 'clear', '#b83c0c', '#fcb450', { milk: 0.25 }),
  look('copper-stone', 'Clear copper', 'clear', '#a03a10', '#f09c56', { milk: 0.2 }),
  look('smoke', 'Clear with a rust root', 'clear', '#a8552c', '#f4ece0', { milk: 0.2, crust: 0.2 }),

  // Whole crystals as big as a station: deep colour.
  look('whole-copper', 'Whole copper', 'clear', '#b0400e', '#f8a052', { milk: 0.42 }),
  look('whole-gold', 'Whole gold', 'clear', '#a85208', '#ffc438', { milk: 0.3 }),
  look('whole-red', 'Whole red', 'clear', '#6e1408', '#e8683a', { milk: 0.3 }),
  look('whole-amber', 'Whole amber', 'clear', '#8c2e08', '#f09a40', { milk: 0.3 }),
  look('whole-blue', 'Whole blue', 'clear', '#0c2a78', '#4a94ee', { milk: 0.42 }),

  look('glow-green', 'Green glow', 'glow', '#1f8a5c', '#a8e6a0', { glow: '#2fe06a', power: 1 }),
  look('glow-gold', 'Warm yellow glow', 'glow', '#c87410', '#fcd870', {
    glow: '#ffa024',
    power: 1,
  }),
  look('glow-teal', 'Blue-green glow', 'glow', '#1a5a96', '#8fe0c4', {
    glow: '#18b8c8',
    power: 0.9,
  }),
  look('glow-ember', 'Ember glow', 'glow', '#8c2c0c', '#f8a050', { glow: '#ff4a10', power: 1 }),
];
