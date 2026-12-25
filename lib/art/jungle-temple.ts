/*
 * The great temple on the jungle side of Mars (docs/specs/drive-space.md, "The jungle side"). Asked
 * 2026-12-24: "make that one be above a whole complex of those temples with the stairs, but also
 * water running down, and bridges above the water … this clear sense of perspective … creating
 * something majestic is the whole point". Seven levels climb from the lake to the clock temple; a
 * river of liquid gold runs down the middle of them, over a fall at every level, and a stream down
 * each side. Metres from the lake's middle, the lake at 0. Pure.
 */

import { COURT_BACK, LEVELS, TEMPLE } from './jungle-land';
import type { MarsSolid } from './mars-city';

/** Half the width of the gold river, and of a stream; how far out the great stairs run beside it. */
export const RIVER_HALF = 28;
export const STREAM_HALF = 8;
export const STAIR = { x: 60, half: 15, run: 58 } as const;
/** How far a stream runs from the middle of its level. */
export const streamAt = (i: number) => LEVELS[i].half - 20;
/** Where a stream runs on level `i` at `z`: it lands where the level above let it go, and eases out to
 * its own line, for the levels widen as they go down. */
export function streamX(i: number, z: number): number {
  if (i === 5) return streamAt(5);
  const u = Math.min(1, Math.max(0, (z - LEVELS[i + 1].front - 8) / 46));
  return streamAt(i + 1) + (streamAt(i) - streamAt(i + 1)) * u * u * (3 - 2 * u);
}

/** A `roof` is the stepped one with its top left flat and open: ground to stand on, under the clock. */
export type TempleKind = 'hall' | 'ring' | 'steps' | 'roof';
export interface SideTemple {
  x: number;
  y: number;
  z: number;
  level: number;
  kind: TempleKind;
}
/** The lesser temples: a pair on every level below the court, no two levels running the same. */
export const SIDE_TEMPLES: SideTemple[] = LEVELS.slice(0, 6).flatMap((l, i) =>
  [-1, 1].map((side) => ({
    x: side * (l.half - 98),
    y: l.y,
    z: l.front - 60,
    level: i,
    kind: (['hall', 'ring', 'steps', 'hall', 'ring', 'roof'] as const)[i],
  })),
);

/** The great bell: it hangs in the middle arch of the highest bridge, over the river. */
export const BELL = { r: 19, high: 40, y: LEVELS[4].y + 69, z: LEVELS[4].front - 93 } as const;

/** Flowers of circles laid flat in the paving, one each side where a level has the room. */
export const PAVED = LEVELS.slice(0, 4).flatMap((l, i) => {
  const [from, to] = [84, l.half - 146];
  const r = Math.min(26, (to - from) / 2 - 3);
  return [-1, 1].map((side) => ({
    x: (side * (from + to)) / 2,
    y: l.y,
    z: l.front - 58,
    r,
    level: i,
  }));
});

export interface Crossing {
  /** Where its middle is, how far it reaches either side, how high its deck stands and how wide. */
  z: number;
  half: number;
  y: number;
  w: number;
  /** The floor its feet stand on. */
  foot: number;
  great: boolean;
}
/** The bridges: a small arch over the river just above every fall, and three great ones that cross
 * the whole stair from temple to temple. */
export const CROSSINGS: Crossing[] = [
  ...LEVELS.map((l) => ({
    z: l.front - 17,
    half: 41,
    y: l.y + 13,
    w: 11,
    foot: l.y,
    great: false,
  })),
  ...[0, 2, 4].map((i) => ({
    z: LEVELS[i].front - 93,
    half: LEVELS[i].half - 96,
    // The highest carries the bell.
    y: LEVELS[i].y + (i === 4 ? 78 : 50),
    w: 13,
    foot: LEVELS[i].y,
    great: true,
  })),
];

/** What a ship can hit of it: the levels, the clock temple's two halves, the lesser temples, and the
 * decks of the great bridges (you can fly under those). */
export function templeSolids(ground: number): MarsSolid[] {
  const tag = 'temple';
  const box = (
    [x0, x1]: [number, number],
    [y0, y1]: [number, number],
    [z0, z1]: [number, number],
  ): MarsSolid => ({
    kind: 'box',
    tag,
    min: [x0, ground + y0, z0],
    max: [x1, ground + y1, z1],
  });
  const out = LEVELS.map((l, i) =>
    box([-l.half, l.half], [-10, l.y], [LEVELS[i + 1]?.front ?? COURT_BACK, l.front]),
  );
  for (const side of [-1, 1])
    for (let k = 0; k < 6; k++) {
      const [w, d] = [150 - 19 * k, 218 - 27 * k];
      const [a, b] = [side * (36 + 2 * k), side * (36 + 2 * k + w)];
      out.push(
        box(
          [Math.min(a, b), Math.max(a, b)],
          [TEMPLE.y + 4 + 28 * k, TEMPLE.y + 32 + 28 * k],
          [TEMPLE.z - d / 2, TEMPLE.z + d / 2],
        ),
      );
    }
  for (const t of SIDE_TEMPLES)
    out.push(
      box([t.x - 40, t.x + 40], [t.y, t.y + 34], [t.z - 30, t.z + 30]),
      box(
        [t.x - 22, t.x + 22],
        [t.y + 34, t.y + (t.kind === 'roof' ? 60 : 66)],
        [t.z - 20, t.z + 20],
      ),
    );
  for (const c of CROSSINGS)
    if (c.great)
      out.push(box([-c.half, c.half], [c.y - 6, c.y + 4], [c.z - c.w / 2, c.z + c.w / 2]));
  out.push({
    kind: 'column',
    tag,
    x: 0,
    z: BELL.z,
    r: BELL.r,
    y0: ground + BELL.y - BELL.high,
    y1: ground + BELL.y,
  });
  return out;
}
