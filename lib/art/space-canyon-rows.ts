/**
 * The rows of orange lights along both edges of the Canyon Race (docs/specs/drive-canyon-race.md,
 * "Fire and lights that run ahead of you"). Asked 2026-12-28: "rows of fires that shoot as you pass in
 * front of you forward, like one after the other, tack, tack, tack … And maybe some lights as well,
 * some orange lights … create the racetrack feeling." In a few stretches only, evenly spaced. The fires
 * stand in space-canyon-pipes.ts. Pure; the looks are components/space/canyon-rows.ts.
 */

import {
  besideCanyon,
  canyonHalf,
  canyonProfile,
  type Side,
  type Spot3,
} from './space-canyon-land';

/** Where they run: out of the town, into the mine, out of the sandy passage, and home. */
export const LIGHT_ROWS = [
  { from: 261, to: 387 },
  { from: 3201, to: 3516 },
  { from: 5966, to: 6098 },
  { from: 6327, to: 6624 },
];
/** Metres between two, how far past the edge of the way they stand but never further
 * from its middle than `most`, and how high the light is. */
export const LIGHT = { every: 9, out: 2.5, most: 47, high: 2.7 };
/** How long before you are beside it a light goes off (s): with the fires. */
export const LIGHT_LEAD = 1.3;

export interface RowLight {
  /** On the sand, over the desert floor. */
  at: Spot3;
  s: number;
  side: Side;
}
export const ROW_LIGHTS: RowLight[] = LIGHT_ROWS.flatMap((r) =>
  Array.from({ length: Math.floor((r.to - r.from) / LIGHT.every) + 1 }, (_, i) => {
    const s = r.from + i * LIGHT.every;
    return ([1, -1] as const).map((side): RowLight => {
      const off = side * Math.min(canyonHalf(s) + LIGHT.out, LIGHT.most);
      const [x, z] = besideCanyon(s, off);
      return { at: [x, canyonProfile(s, off), z], s, side };
    });
  }).flat(),
);
