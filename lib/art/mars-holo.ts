/**
 * How the map of Mars floats as a hologram (docs/specs/drive-mars-map.md): the flat world seen from a
 * slant, and where the names go. Up on the screen is +z, toward the moon, and left is +x, toward the
 * low sun: Mars as it really lies from above, not mirrored.
 */

import type { MarsPlace } from './mars-places';
import { ARENA } from './space';

/** How far the map reaches: the edge of Mars. */
export const HOLO_R = ARENA;
/** Heights are drawn a little taller than they are. */
const TALL = 1.25;
/** How strongly the far side draws together. */
const DEPTH = 0.23;

export interface HoloView {
  w: number;
  h: number;
  /** The disc's middle on the screen, its half width (px), and the slant: 1 is straight from above. */
  cx: number;
  cy: number;
  r: number;
  flat: number;
  /** The buckle's rings that throw the light up. */
  base: number;
}

const leanOf = (flat: number) => Math.sqrt(1 - flat * flat);

/** Fits the hologram to a screen: slanted where the screen is wide, more from above where it is tall. */
export function holoView(w: number, h: number): HoloView {
  const tall = h > w;
  const low = h < 480;
  // The words at the top of a phone, and the light's cone and the Close button at the bottom.
  const top = tall ? 152 : low ? 48 : 104;
  const foot = tall ? 176 : low ? 64 : 152;
  const room = Math.max(80, h - top - foot);
  const flat = tall ? Math.max(0.6, Math.min(0.9, room / w)) : 0.58;
  // The far edge draws in and the near edge draws out.
  const [far, near] = [1 / (1 + leanOf(flat) * DEPTH), 1 / (1 - leanOf(flat) * DEPTH)];
  const r = Math.max(40, Math.min((w - 8) / 2.2, room / (flat * (far + near))));
  const spare = Math.max(0, room - r * flat * (far + near)) / 2;
  const base = h - (tall ? 96 : low ? 20 : 48);
  return { w, h, cx: w / 2, cy: top + spare + r * flat * far, r, flat, base };
}

/** A place on Mars on the screen: x, y, and how much nearer (over 1) or farther it draws. */
export function onHolo(v: HoloView, x: number, z: number, high = 0): [number, number, number] {
  const k = v.r / HOLO_R;
  const lean = leanOf(v.flat);
  const p = 1 / (1 + ((z * k * lean) / v.r) * DEPTH);
  return [v.cx - x * k * p, v.cy - z * k * v.flat * p - high * k * lean * TALL * p, p];
}

export interface HoloTag {
  place: MarsPlace;
  /** The foot of its thread of light, and the middle of its name. */
  foot: [number, number];
  at: [number, number];
  /** Whether its name has room; if not, only its light shows, and you can still tap it. */
  named: boolean;
}

/** The size of the names (px): a little smaller on a phone. */
export const tagFont = (v: HoloView) => (Math.min(v.w, v.h) < 480 ? 13 : 15);
const TAG_HIGH = 24;
/** How much room a name keeps from the middle of another place, or from you (px). */
const CLEAR = 10;

/**
 * Where each name goes: over its place, or a step up, down or to a side when something is there. No
 * name covers another, the middle of another place, or you. The ground that is owned comes first,
 * then the nearest. A name with no room is left out.
 */
export function holoTags(
  v: HoloView,
  places: readonly MarsPlace[],
  you: { x: number; z: number } | null = null,
): HoloTag[] {
  const feet = places.map((p) => {
    const [x, y] = onHolo(v, ...(p.tag ?? ([p.x, p.z] as const)));
    return { id: p.id, x, y };
  });
  if (you) {
    const [x, y] = onHolo(v, you.x, you.z);
    // The word "you" stands to the right of the arrow.
    feet.push({ id: 'you', x, y }, { id: 'you', x: x + 32, y: y + 12 });
  }
  const taken: [number, number, number][] = [];
  const free = (id: string, x: number, y: number, half: number) =>
    x - half >= 4 &&
    x + half <= v.w - 4 &&
    y >= 16 &&
    taken.every(([a, b, c]) => Math.abs(a - x) >= half + c || Math.abs(b - y) >= TAG_HIGH) &&
    feet.every(
      (f) => f.id === id || Math.abs(f.x - x) >= half + 4 || Math.abs(f.y - y) >= CLEAR + 8,
    );
  const order = [...places].sort(
    (a, b) => Number(a.side === 'open') - Number(b.side === 'open') || a.z - b.z,
  );
  return order.map((place) => {
    const [tx, tz] = place.tag ?? [place.x, place.z];
    const [fx, fy] = onHolo(v, tx, tz);
    const [, high] = onHolo(v, tx, tz, place.high);
    const half = (place.name.length * tagFont(v) * 0.6) / 2 + 4;
    const x = Math.max(4 + half, Math.min(v.w - 4 - half, fx));
    const spots: [number, number][] = [];
    for (const up of [24, 40, 56, 72])
      for (const side of [0, -0.6, 0.6]) spots.push([x + half * side, high - up]);
    for (const down of [24, 40]) spots.push([x, fy + down]);
    const at = spots.find(([a, b]) => free(place.id, a, b, half));
    if (!at) return { place, foot: [fx, fy], at: [fx, fy], named: false };
    taken.push([at[0], at[1], half]);
    return { place, foot: [fx, fy], at, named: true };
  });
}

/** Lines of one height through a field of heights: pieces of [x, z, x, z] (m). */
export function contour(
  f: (x: number, z: number) => number,
  half: number,
  cell: number,
  levels: readonly number[],
): [number, number, number, number][][] {
  const n = Math.round((half * 2) / cell);
  const grid = Array.from({ length: n + 1 }, (_, j) =>
    Array.from({ length: n + 1 }, (_, i) => f(-half + i * cell, -half + j * cell)),
  );
  return levels.map((level) => {
    const out: [number, number, number, number][] = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const corners = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ];
        const cut: [number, number][] = [];
        for (let q = 0; q < 4; q++) {
          const [a, b] = [corners[q], corners[(q + 1) % 4]];
          const [va, vb] = [grid[a[1]][a[0]], grid[b[1]][b[0]]];
          if (va < level === vb < level) continue;
          const t = (level - va) / (vb - va);
          cut.push([
            -half + (a[0] + (b[0] - a[0]) * t) * cell,
            -half + (a[1] + (b[1] - a[1]) * t) * cell,
          ]);
        }
        for (let q = 0; q + 1 < cut.length; q += 2) out.push([...cut[q], ...cut[q + 1]]);
      }
    return out;
  });
}
