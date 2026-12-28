/**
 * The shape of the mounds (docs/specs/drive-mounds.md): each is one coherent piece of earth, not
 * blocks added together, so both the outside and the hollow inside are worked out as a distance to
 * the surface and skinned afterwards (components/mound/nets.ts). Metres, as in mound-hunt.ts. Pure.
 */

import type { Vec2 } from './blade-duel';
import { onPath, ROOMS, TUNNEL_R, TUNNELS } from './mound-hunt';

export type Vec3 = [number, number, number];
export type Field = (x: number, y: number, z: number) => number;

const TAU = Math.PI * 2;

/** Joins two shapes with a soft fillet `k` metres wide. */
export function join(a: number, b: number, k: number): number {
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
const cut = (a: number, b: number, k: number) => -join(-a, -b, k);

/** Lumps in the earth, about -1 to 1. */
const lumps = (x: number, y: number, z: number) =>
  Math.sin(x * 1.1 + y * 0.6) * Math.sin(z * 1.3 - y * 0.8) * 0.6 +
  Math.sin(x * 2.7 + z * 1.9) * Math.sin(y * 2.3 + z * 0.7) * 0.4;

export interface Spire {
  at: Vec2;
  /** How wide its foot is, how high it stands. */
  r: number;
  high: number;
  /** How many flutes run up it, and where they start. */
  flutes: number;
  turn: number;
}

/** The mound you enter: a cathedral of spires, a porch over the way in. */
export const SPIRES: Spire[] = [
  { at: [-3, -46], r: 23, high: 64, flutes: 9, turn: 0.4 },
  { at: [-21, -38], r: 14, high: 39, flutes: 7, turn: 1.9 },
  { at: [16, -40], r: 15, high: 46, flutes: 8, turn: 2.7 },
  { at: [6, -66], r: 18, high: 52, flutes: 8, turn: 0.9 },
  { at: [-17, -62], r: 15, high: 47, flutes: 7, turn: 3.6 },
  { at: [-8, -27], r: 8, high: 25, flutes: 6, turn: 0.2 },
  { at: [8, -26], r: 7.5, high: 20, flutes: 6, turn: 1.2 },
  { at: [0, -21], r: 7.6, high: 15, flutes: 5, turn: 2.2 },
  { at: [-9, -19], r: 6.2, high: 12, flutes: 5, turn: 1.7 },
  { at: [-25, -21], r: 4.5, high: 13, flutes: 5, turn: 1.1 },
  { at: [26, -25], r: 5, high: 17, flutes: 5, turn: 0.6 },
];

/** How wide a spire is at a height: a broad foot, a long waist, a blunt tip. */
export function spireRadius(s: Spire, y: number, a: number): number {
  const u = Math.max(0, y / s.high);
  if (u >= 1) return 0;
  const body = 0.2 + 0.8 * Math.exp(-u * 3.1);
  const tip = Math.sqrt(Math.max(0, 1 - u ** 5));
  // Flutes run up it like the folds of a cloth, and wander a little.
  const fold = Math.abs(Math.sin((a * s.flutes) / 2 + s.turn + Math.sin(y * 0.11 + s.turn) * 0.5));
  // It went up a course at a time: each one stands a little proud of the next.
  const course = 0.03 * Math.sin(y * 1.7 + 0.8 * Math.sin(a * 3 + s.turn));
  return s.r * body * tip * (0.8 + 0.24 * fold ** 0.7 + course);
}

/** The mound before anyone dug into it: below 0 in the earth. */
export const bulk: Field = (x, y, z) => {
  let d = 99;
  for (const s of SPIRES) {
    const lean = y * 0.03 * Math.sin(s.turn * 5);
    const [dx, dz] = [x - s.at[0] - lean, z - s.at[1]];
    const h = Math.sqrt(dx * dx + dz * dz);
    if (h - s.r > d + 4) continue;
    const top = y > s.high ? y - s.high : 0;
    d = join(d, (h - spireRadius(s, y, Math.atan2(dx, dz))) * 0.75 + top, 2.6);
  }
  return d + lumps(x * 0.9, y * 0.9, z * 0.9) * 0.28;
};

/** The outside, with the way in: below 0 in the earth. */
export const outside: Field = (x, y, z) => {
  const d = bulk(x, y, z);
  // The way in, with a thick worn lip.
  const { off } = onPath(TUNNELS[0], [x, z]);
  const mouth = Math.hypot(off, (y - 1.2) * 0.82) - (TUNNEL_R + 1.35);
  return cut(d, -mouth, 1.4);
};

/** Shafts the mound breathes through, open to the sky: over the nursery and the queen. */
export const SHAFTS: { at: Vec2; r: number; top: number }[] = [
  { at: [-17, -76], r: 1.7, top: 24 },
  { at: [2, -112], r: 2.6, top: 30 },
];

/** Columns the roof stands on, just off the floor you fight on. */
export const COLUMNS: { at: Vec2; r: number }[] = [1, 2, 3].flatMap((i) => {
  const { at, r } = ROOMS[i];
  const doors = [TUNNELS[i - 1].at(-1), TUNNELS[i]?.[0]].filter(Boolean) as Vec2[];
  return Array.from({ length: 7 }, (_, k) => {
    const a = (k / 7) * TAU + i * 1.3;
    return [at[0] + Math.sin(a) * (r + 1.7), at[1] + Math.cos(a) * (r + 1.7)] as Vec2;
  })
    .filter((p) => doors.every((d) => Math.hypot(p[0] - d[0], p[1] - d[1]) > 6))
    .map((p, k) => ({ at: p, r: 0.6 + 0.25 * ((k * 0.618) % 1) }));
});

/** Small round holes in the walls: something looks out of a few of them. */
export const HOLES: { at: Vec3; r: number; out: Vec2 }[] = [1, 2, 3].flatMap((i) => {
  const { at, r, high } = ROOMS[i];
  return Array.from({ length: 13 }, (_, k) => {
    const a = k * 2.399 + i;
    const y = 2.6 + ((k * 0.618) % 1) * (high * 0.42);
    const out: Vec2 = [Math.sin(a), Math.cos(a)];
    // The walls lean in as they rise.
    const wall = (r + 3) * (1 - (y / high) ** 2.6) ** (1 / 2.6);
    return {
      at: [at[0] + out[0] * (wall + 0.5), y, at[1] + out[1] * (wall + 0.5)] as Vec3,
      r: 0.6 + 0.4 * ((k * 0.37) % 1),
      out,
    };
    // Never behind a column.
  }).filter((h) =>
    COLUMNS.every((c) => Math.hypot(h.at[0] - c.at[0], h.at[2] - c.at[1]) > c.r + 1.2),
  );
});

/** The hollow inside: below 0 in the air. */
export const inside: Field = (x, y, z) => {
  let d = 99;
  for (let i = 1; i < ROOMS.length; i++) {
    const { at, r, high } = ROOMS[i];
    const [dx, dz] = [x - at[0], z - at[1]];
    const h = Math.sqrt(dx * dx + dz * dz);
    if (h > r + 9) continue;
    const a = Math.atan2(dx, dz);
    // Ribs climb the wall and meet in the roof; low shelves run round it.
    const up = Math.min(1, Math.max(0, y) / high);
    const rib = 0.55 * Math.abs(Math.sin(a * 7 + i + y * 0.12)) - 0.3;
    const shelf = 0.22 * Math.sin(y * 2.4 + Math.sin(a * 3) * 1.2) * Math.min(1, y);
    const wide = r + 3 + (rib + shelf) * (1 - up * 0.5);
    const e = (Math.abs(h / wide) ** 2.6 + Math.abs(Math.max(y, 0) / high) ** 2.6) ** (1 / 2.6);
    d = Math.min(d, (e - 1) * Math.min(wide, high) * 0.8);
  }
  for (const path of TUNNELS) {
    const { off, along } = onPath(path, [x, z]);
    if (off > 9) continue;
    const ring = 0.16 * Math.sin(along * 2.1);
    d = join(d, Math.hypot(off, (y - 1.2) * 0.84) - (TUNNEL_R + 1.25 + ring), 1.8);
  }
  for (const s of SHAFTS) {
    const h = Math.hypot(x - s.at[0], z - s.at[1]);
    if (h < s.r + 6 && y > 4)
      d = join(d, Math.max(h - s.r * (1 + 0.12 * Math.sin(y * 1.3)), y - s.top - 2), 3);
  }
  for (const o of HOLES) {
    const dx = x - o.at[0];
    const dy = (y - o.at[1]) * 1.1;
    const dz = z - o.at[2];
    const h = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (h < o.r + 3) d = join(d, h - o.r, 0.4);
  }
  for (const c of COLUMNS) {
    const dx = x - c.at[0];
    const dz = z - c.at[1];
    const h = Math.sqrt(dx * dx + dz * dz);
    if (h > 6) continue;
    // Thick where it stands and where it takes the roof.
    const flare = 1.5 * Math.exp(-y * 1.1) + 1.2 * Math.exp(-Math.max(0, 7 - y) * 0.7);
    d = cut(d, c.r + flare + 0.12 * Math.sin(y * 3.1) - h, 0.8);
  }
  d += lumps(x * 1.6, y * 1.6, z * 1.6) * 0.13 * Math.min(1, Math.max(0, y) * 0.8);
  d = cut(d, -y, 0.9);
  // Toward the way in it becomes the doorway itself, so the two skins meet without a step.
  const near = Math.min(1, Math.max(0, (z + 28) / 5));
  if (!near) return d;
  const { off } = onPath(TUNNELS[0], [x, z]);
  const k = near * Math.min(1, Math.max(0, 5.4 - Math.hypot(off, (y - 1.2) * 0.82)));
  return k ? d * (1 - k) - outside(x, y, z) * k : d;
};

/** The way a field climbs fastest at a spot. */
export function slope(f: Field, [x, y, z]: Vec3, e = 0.08): Vec3 {
  const d: Vec3 = [
    f(x + e, y, z) - f(x - e, y, z),
    f(x, y + e, z) - f(x, y - e, z),
    f(x, y, z + e) - f(x, y, z - e),
  ];
  const l = Math.hypot(...d) || 1;
  return [d[0] / l, d[1] / l, d[2] / l];
}

/** Where a line from `from` along `way` first crosses the surface, or null within `most` metres. */
export function strikeAt(f: Field, from: Vec3, way: Vec3, most = 60): Vec3 | null {
  const p: Vec3 = [...from];
  const sign = Math.sign(f(...p)) || 1;
  for (let gone = 0; gone < most; ) {
    const d = f(...p) * sign;
    if (d < 0.03) return p;
    const step = Math.max(0.03, d * 0.6);
    for (let i = 0; i < 3; i++) p[i] += way[i] * step;
    gone += step;
  }
  return null;
}
