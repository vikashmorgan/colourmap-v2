/**
 * The cable car over the canyon race (docs/specs/drive-canyon-race.md, "The cable car"). Asked
 * 2026-12-29: "one big cable car from left to right in the mine race at the exit, after the exit".
 * Where its houses hang on the walls, how its ropes sag, and where the cabin is. Drawn by
 * components/space/canyon-cable.ts. Pure data.
 */

import {
  besideCanyon,
  CAVE,
  canyonAt,
  canyonProfile,
  faceAt,
  type Side,
  type Spot3,
} from './space-canyon-land';

/** Its place along the loop, how high each house stands over the way's middle (left, right), how far
 * the ropes start before the wall, how much they sag, and half the way between the two ropes (m). */
export const CABLE = { s: 6332, high: { left: 104, right: 78 }, reach: 17, sag: 17, half: 4.6 };
/** The cabin: how long and high, and how far its roof hangs under the ropes (m). */
export const CABIN = { long: 42, high: 13, drop: 9 };
/** Metres a second, how long it waits in a house (s), and how far over it is as you fly out. */
export const CABLE_RUN = { pace: 6, wait: 9, seen: 0.3, near: CAVE.to - 50 };

/** Left of the way as you ride is the + side. */
const SIDES = { left: 1, right: -1 } as const satisfies Record<string, Side>;
const highOf = (side: Side) => (side === SIDES.left ? CABLE.high.left : CABLE.high.right);

/** A house's own place: how far off the middle its wall is, and how high over the dirt there. */
export const houseAt = (side: Side) => ({
  off: side * faceAt(CABLE.s, side, highOf(side)),
  up: highOf(side),
});

/** Where the ropes leave a house, over the floor of a house. */
export const ROPE_UP = 13;

const END = {
  left: houseAt(1).off - CABLE.reach,
  right: houseAt(-1).off + CABLE.reach,
};
/** How long the ropes are, from house to house (m). */
export const CABLE_LONG = END.left - END.right;

/** A place on the ropes: `u` 0 is the left house, 1 the right one; `k` metres along the way from
 * the middle between them. */
export function ropeAt(u: number, k = 0): Spot3 {
  const off = END.left + (END.right - END.left) * u;
  const { left, right } = CABLE.high;
  const { yaw } = canyonAt(CABLE.s);
  const [x, z] = besideCanyon(CABLE.s, off);
  const y = canyonProfile(CABLE.s, 0) + ROPE_UP + left + (right - left) * u;
  return [x + Math.sin(yaw) * k, y - CABLE.sag * 4 * u * (1 - u), z + Math.cos(yaw) * k];
}

/** Metres it stays inside each house's mouth. */
const DOCK = (CABIN.long / 2 + 3) / CABLE_LONG;
const CROSSING = ((1 - 2 * DOCK) * CABLE_LONG) / CABLE_RUN.pace;
/** Seconds from leaving the left house to leaving it again. */
export const CABLE_ROUND = 2 * (CROSSING + CABLE_RUN.wait);

/** How far over the cabin is, 0 to 1 from left to right, `t` seconds after it leaves the left. */
export function cabinAt(t: number): number {
  const at = ((t % CABLE_ROUND) + CABLE_ROUND) % CABLE_ROUND;
  const half = CABLE_ROUND / 2;
  const back = at >= half;
  // Slow out of one house and slow into the next.
  const gone = Math.min(1, (back ? at - half : at) / CROSSING);
  const eased = gone + (Math.sin(gone * Math.PI * 2) * -0.35) / (Math.PI * 2);
  return DOCK + (1 - 2 * DOCK) * (back ? 1 - eased : eased);
}

/** The time at which it is as far over as you should see it when the mine throws you out. */
export const SEEN_AT = (() => {
  let t = 0;
  while (cabinAt(t) < CABLE_RUN.seen) t += 0.05;
  return t;
})();

/** Its clock a moment on. As a rider comes to the mine's mouth, still in the dark, the cabin is set
 * on its way from the left, so that it is over the way as they fly out. */
export function cableClock(t: number, dt: number, was: number | null, place: number | null) {
  const out =
    was !== null &&
    place !== null &&
    was < CABLE_RUN.near &&
    place >= CABLE_RUN.near &&
    place < CAVE.to;
  return out ? SEEN_AT : t + dt;
}
