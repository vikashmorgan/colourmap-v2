/**
 * The land of the race round the Rebel camp (docs/specs/drive-camp-race.md): the bed of the green river
 * and its lake, the level valley of the aliens, where their mushrooms stand, and the field
 * of magnetic sand.
 * Pure: heights and places, no three.js. Heights are over the desert's floor, as the sand's are.
 */

import { GROVE, nearest, onLine, RIVER, SANDS } from './camp-race';
import type { Vec2 } from './lizard-ride';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (a: number, b: number, v: number) => {
  const u = clamp((v - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** The aliens' colours, all the way round their wheel (the music room has the same). */
export const WHEEL = [
  '#f8ca7c',
  '#f3a868',
  '#ee8c74',
  '#e67ba0',
  '#d676cd',
  '#ac84ea',
  '#8ba0ea',
  '#7cc4d4',
  '#86c59c',
] as const;
/** Once through all of them in this many metres of the way. */
export const TURN = 190;
export const hueAt = (s: number) => (s - GROVE.from) / TURN + 0.42;

/* ── The water ─────────────────────────────────────────────── */

export const LAKE = { x: 262, z: 2878, r: 84 } as const;
/** How far inside the lake's shore a place is (m); below 0, how far up the sand. */
export function inLake(x: number, z: number): number {
  const a = Math.atan2(x - LAKE.x, z - LAKE.z);
  const wild = 0.07 * Math.sin(2 * a + 0.6) + 0.05 * Math.sin(3 * a + 2) + 0.02 * Math.sin(7 * a);
  return LAKE.r * (1 + wild) - Math.hypot(x - LAKE.x, z - LAKE.z);
}
export interface Reach {
  at: Vec2;
  /** The way the race goes up it. */
  yaw: number;
  /** Half its width (m). */
  half: number;
  /** How far along it is from where it runs out into the sand (m). */
  s: number;
}
const STEP = 6;
/** The river from where it runs out into the sand, up to inside the lake. It winds round the line. */
export const REACHES: Reach[] = (() => {
  const out: Reach[] = [];
  const end = nearest([LAKE.x - 45, LAKE.z + 22]);
  const n = Math.ceil((end - RIVER.from) / STEP);
  const middle = (i: number) => {
    const s = i * STEP;
    return onLine(RIVER.from + s, 7 * Math.sin(s * 0.021) * ease(0, 60, s)).at;
  };
  for (let i = 0; i <= n; i++) {
    const s = i * STEP;
    const [a, b] = [middle(i - 1), middle(i + 1)];
    out.push({
      at: middle(i),
      yaw: Math.atan2(b[0] - a[0], b[1] - a[1]),
      half: (19 + 3.5 * Math.sin(s * 0.033 + 1) + 2 * Math.sin(s * 0.081)) * ease(-14, 70, s),
      s,
    });
  }
  return out;
})();

interface Near {
  /** Metres from its middle line, and which piece of it, as a broken number. */
  far: number;
  k: number;
}
/** The nearest place on a broken line, or null if that is more than `most` away. */
function near(line: readonly { at: Vec2 }[], box: Box, x: number, z: number, most: number) {
  if (x < box[0] - most || x > box[1] + most || z < box[2] - most || z > box[3] + most) return null;
  let best = Number.POSITIVE_INFINITY;
  let k = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i].at;
    const [bx, bz] = line[i + 1].at;
    const [dx, dz] = [bx - ax, bz - az];
    const u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    const d = (x - ax - dx * u) ** 2 + (z - az - dz * u) ** 2;
    if (d < best) [best, k] = [d, i + u];
  }
  const far = Math.sqrt(best);
  return far > most ? null : ({ far, k } as Near);
}
type Box = [number, number, number, number];
const boxOf = (line: readonly { at: Vec2 }[]): Box => {
  const [xs, zs] = [line.map((p) => p.at[0]), line.map((p) => p.at[1])];
  return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
};
const pick = (list: readonly number[], k: number) => {
  const i = Math.min(list.length - 2, Math.floor(k));
  return mix(list[i], list[i + 1], k - i);
};
const HALVES = REACHES.map((r) => r.half);
const RIVER_BOX = boxOf(REACHES);
/** This far from the water the dunes stand as they did (m). */
const SHORE = 74;

/* ── The aliens' valley ────────────────────────────────────── */

/** The valley's middle line, from before the mushrooms to behind the sands. */
const VALLEY_FROM = GROVE.from - 12;
const VALLEY = Array.from({ length: Math.ceil((SANDS.to + 26 - VALLEY_FROM) / 8) + 1 }, (_, i) =>
  onLine(VALLEY_FROM + i * 8),
);
const VALLEY_BOX = boxOf(VALLEY);
const [FLAT, WIDE] = [24, 84];

/** The magnetic sand: half its width, and how far from its middle nothing stands up (m). */
export const FIELD = { half: 34, free: 7 } as const;
/** How deep the desert's sand is dug out under it (m), so that it lies in its place. */
const DUG = 0.9;
/** Where on it a place is: how far along the race, and left of the line; null beside it. */
export function onSands(x: number, z: number): { s: number; off: number } | null {
  const n = near(VALLEY, VALLEY_BOX, x, z, FIELD.half);
  if (!n) return null;
  const s = VALLEY_FROM + n.k * 8;
  if (s < SANDS.from || s > SANDS.to) return null;
  const p = onLine(s);
  return { s, off: (x - p.at[0]) * Math.cos(p.yaw) - (z - p.at[1]) * Math.sin(p.yaw) };
}
/** How far in among the mushrooms you are, 0 in the open desert to 1. */
export const among = (s: number) =>
  ease(GROVE.from - 50, GROVE.from + 50, s) * ease(SANDS.from + 44, GROVE.to - 30, s);

/* ── All of it, over a desert ──────────────────────────────── */

export interface CampLand {
  /** What the sand becomes. */
  high(x: number, z: number, sand: number): number;
  bare(x: number, z: number): boolean;
  /** How high the lake lies, and the river at a reach. */
  lake: number;
  river: readonly number[];
  /** How high the water stands at a place, or null on dry land. */
  water(x: number, z: number): number | null;
  /** How deep it is dug out under the magnetic sand at a place; 0 elsewhere. */
  sunk(x: number, z: number): number;
}

const smooth = (list: number[], times: number) => {
  let l = list;
  for (let t = 0; t < times; t++)
    l = l.map((v, i) => (l[Math.max(0, i - 1)] + 2 * v + l[Math.min(l.length - 1, i + 1)]) / 4);
  return l;
};
function dug(x: number, z: number): number {
  const at = onSands(x, z);
  if (!at) return 0;
  const edge = Math.min(FIELD.half - Math.abs(at.off), at.s - SANDS.from, SANDS.to - at.s);
  return DUG * ease(1, 9, edge);
}
/** `plain`: the desert's own height, without its dunes. */
export function campLand(plain: (x: number, z: number) => number): CampLand {
  const across = (at: Vec2, yaw: number, wide: number) =>
    Math.max(
      ...[-1, -0.5, 0, 0.5, 1].map((k) =>
        plain(at[0] + Math.cos(yaw) * k * wide, at[1] - Math.sin(yaw) * k * wide),
      ),
    );
  const river = smooth(
    REACHES.map((r) => across(r.at, r.yaw, 24) + 0.7),
    12,
  );
  // It runs down from the lake, and nowhere up.
  for (let i = 1; i < river.length; i++) river[i] = Math.max(river[i], river[i - 1]);
  let lake = river[river.length - 1];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    for (const r of [0, 45, 88])
      lake = Math.max(lake, plain(LAKE.x + Math.sin(a) * r, LAKE.z + Math.cos(a) * r) + 0.5);
  }
  const last = REACHES[REACHES.length - 1].s;
  for (const [i, r] of REACHES.entries()) {
    const k = ease(last - 190, last - 60, r.s);
    river[i] = mix(river[i], lake, k);
  }
  const level = smooth(
    VALLEY.map((v) => across(v.at, v.yaw, 30) + 1),
    16,
  );
  const bed = (out: number, water: number) =>
    water + 0.55 * ease(0, 10, out) - 2.6 * (1 - ease(-11, 1.5, out));
  const atRiver = (x: number, z: number, most: number) => {
    const n = near(REACHES, RIVER_BOX, x, z, most);
    return n && { out: n.far - pick(HALVES, n.k), y: pick(river, n.k) };
  };
  return {
    lake,
    river,
    high(x, z, sand) {
      let y = sand;
      const v = near(VALLEY, VALLEY_BOX, x, z, WIDE);
      if (v) {
        const s = VALLEY_FROM + v.k * 8;
        // The sands are level; among the mushrooms it still rolls a little.
        const roll =
          0.7 * Math.sin(x * 0.06) * Math.sin(z * 0.05) * ease(SANDS.from, SANDS.from - 50, s);
        y = mix(pick(level, v.k) + roll, y, ease(FLAT, WIDE, v.far)) - dug(x, z);
      }
      const out = -inLake(x, z);
      if (out < SHORE) y = mix(bed(out, lake), y, ease(14, SHORE, out));
      const r = atRiver(x, z, SHORE + 26);
      if (r && r.out < SHORE) {
        const own = mix(bed(r.out, r.y), y, ease(10, SHORE, r.out));
        y = out < 16 ? Math.min(y, own) : own;
      }
      return y;
    },
    bare(x, z) {
      return (
        inLake(x, z) > -SHORE * 0.6 ||
        near(REACHES, RIVER_BOX, x, z, 46) !== null ||
        near(VALLEY, VALLEY_BOX, x, z, 60) !== null
      );
    },
    water(x, z) {
      if (inLake(x, z) > 0) return lake;
      const r = atRiver(x, z, 30);
      return r && r.out < 0 ? r.y : null;
    },
    sunk: dug,
  };
}

/* ── The mushrooms ─────────────────────────────────────────── */

export interface Cap {
  /** How far along the race and left of it, its height to the rim, half its width (m). */
  s: number;
  off: number;
  high: number;
  wide: number;
  lean: number;
  age: number;
}
/** Every so many metres a family of them on either side; they light up together. */
export const EACH = 11;
export interface Clump {
  s: number;
  side: 1 | -1;
  caps: Cap[];
}
const chance = (seed: number) => {
  let s = (seed * 7919) % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};
/** The nearest a stem may come to the line (m). */
export const CLEAR = 13;
export const CLUMPS: Clump[] = (() => {
  const out: Clump[] = [];
  let i = 0;
  for (let s = GROVE.from + 6; s < SANDS.from - 10; s += EACH) {
    const side = i % 2 ? 1 : -1;
    const r = chance(i + 3);
    r();
    // A giant leans over the way in every second family, never two alike.
    const giant = i % 4 < 2;
    const high = giant ? 13 + 5 * r() : 6.5 + 4 * r();
    const wide = high * (0.42 + 0.13 * r());
    const off = CLEAR + 2 + (giant ? 2.5 : 1) + 5 * r();
    const caps: Cap[] = [
      { s, off: side * off, high, wide, lean: giant ? 0.3 : 0.12, age: 0.45 + 0.4 * r() },
    ];
    for (let k = 0; k < 4; k++) {
      const h = (1.4 + 4.2 * r() ** 1.6) * (k ? 1 : 1.5);
      caps.push({
        s: s + (r() - 0.5) * 13,
        off: side * (CLEAR + 1 + 17 * r()),
        high: h,
        wide: h * (0.3 + 0.2 * r()),
        lean: 0.1 + 0.2 * r(),
        age: 0.15 + 0.7 * r(),
      });
    }
    // Far back stand the tallest, so the grove has a depth.
    caps.push({
      s: s + 4 * r(),
      off: -side * (34 + 16 * r()),
      high: 15 + 9 * r(),
      wide: 7 + 4 * r(),
      lean: 0.08,
      age: 0.5 + 0.4 * r(),
    });
    out.push({ s, side, caps });
    i++;
  }
  return out;
})();
/** What a bike runs into there: the stems. */
export const stems = () =>
  CLUMPS.flatMap(({ caps }) =>
    caps.map(({ s, off, high, wide }) => {
      const { at } = onLine(s, off);
      return { x: at[0], z: at[1], r: Math.min(wide * 0.26, high * 0.16) * 1.3, top: high * 0.7 };
    }),
  );
