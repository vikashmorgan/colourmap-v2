/**
 * The plan of the Rebel town (docs/specs/drive-towns.md, "The Rebel town"; asked 2026-12-27: "the whole
 * town … a bit concentric so that it creates a space around the center divided in two"). Pure: rings
 * round one middle. The tall wing stands in it and parts a round square in two; round the square stand
 * two rings of houses; the last ring is the wall. The two halves of the ship close it like the stones of
 * a ring: the bow in the east, and the stern, which is the arena, in the south.
 *
 * Places are given by how far out they lie (m) and by an angle in degrees: 0 toward the bow, 90 to the
 * south, 180 at the gate, 270 to the north.
 */

export const MIDDLE = { x: 8, z: 2 } as const;
/** How far out each ring lies: the edge of the square, the fronts of the first houses, the glass pipe
 * over the lane behind them, the fronts of the second houses, the wall. */
export const RING = { square: 37, first: 40, pipe: 58.5, second: 77, wall: 116 } as const;
/** The way the arena points, out from the middle. */
export const ARENA = 60;

const rad = (deg: number) => (deg * Math.PI) / 180;
/** A place in the town's plan. */
export const ringAt = (r: number, deg: number): [number, number] => [
  MIDDLE.x + r * Math.cos(rad(deg)),
  MIDDLE.z + r * Math.sin(rad(deg)),
];
/** How a house there is turned so that its front (its own +x) looks at the middle. */
export const inward = (deg: number) => Math.PI - rad(deg);
/** The other way about: how far out, and at which angle (0 to 360). */
export function ringOf(x: number, z: number): { r: number; deg: number } {
  const [dx, dz] = [x - MIDDLE.x, z - MIDDLE.z];
  return { r: Math.hypot(dx, dz), deg: ((Math.atan2(dz, dx) * 180) / Math.PI + 360) % 360 };
}

/** The domes that fell on the town's edge: where, how thick, how they lean, how high a hill they lie on. */
export const DOMES = [
  { at: ringAt(101, 226), r: 19, lean: 0.42, turn: 0.95, hill: 10 },
  { at: ringAt(108, 318), r: 13, lean: -0.26, turn: 2.4, hill: 4 },
] as const;

/** The wall, from tower to tower, on both sides of the gate: north round to the bow's cheek, and south
 * to the arena; then the short piece between arena and bow. */
const arc = (from: number, to: number, n: number): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => ringAt(RING.wall, from + ((to - from) * i) / n));
export const WALLS: readonly (readonly [number, number])[][] = [
  [...arc(187, 337, 32), [138, -46], [162, -42]],
  [...arc(173, 80, 20)],
  [...arc(41, 25, 4), [140, 50], [162, 46]],
];
export const GATE = { x: MIDDLE.x - RING.wall, half: 10 } as const;

const near = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
const ease = (a: number, b: number, v: number) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Where the robot lounge lies, in the second ring; it brings its own sand (robot-lounge.ts). */
export const LOUNGE = { deg: 134, rad: 84, r: 18 } as const;

/** The bikers' bar, half sunk between the arena and the wall: the middle of the hole in its side, and how
 * far round that no sand lies (docs/specs/drive-biker-bar.md). */
export const BIKER_BAR = { deg: 110, rad: 95, r: 9 } as const;

/** Where the fortune teller has her tent (fortune.ts), on level sand `r` round it: a quiet corner of the
 * second ring, across the lane from the last house. */
export const TELLER_TENT = { deg: 149.5, rad: 74, r: 9 } as const;

/** Sand the wind has blown over the town (asked 2026-12-27: "a little bit buried in sand"): hills under
 * the two domes, a bank up against the wall outside, less of it within, and low drifts in the lane.
 * How high it lies at a place in the plan (m). */
export function drift(x: number, z: number): number {
  const { r, deg } = ringOf(x, z);
  if (r > 260) return 0;
  // Kept clear: the gate and its street, the way through the arena, and the bow with its market.
  const clear =
    ease(9, 24, near(deg, 180)) * ease(26, 40, near(deg, ARENA)) * ease(28, 42, near(deg, 0));
  const waves = 0.62 + 0.38 * Math.sin(deg * 0.145 + 1) * Math.sin(deg * 0.061 + 2.2);
  const over = r - RING.wall;
  const bank =
    over > 0
      ? 5.2 * Math.exp(-((over / 30) ** 2)) * ease(-1, 2, over)
      : 1.5 * Math.exp(-((over / 7) ** 2));
  const lane =
    0.8 *
    Math.exp(-(((r - 66) / 6) ** 2)) *
    Math.max(0, Math.sin(deg * 0.19)) *
    ease(12, 30, near(deg, 180));
  let high = (bank * waves + lane) * clear;
  for (const d of DOMES) {
    const off = Math.hypot(x - d.at[0], z - d.at[1]);
    high = Math.max(high, d.hill * (1 - ease(d.r * 0.55, d.r + 17, off)));
  }
  const [lx, lz] = ringAt(LOUNGE.rad, LOUNGE.deg);
  high *= ease(LOUNGE.r, LOUNGE.r + 9, Math.hypot(x - lx, z - lz));
  const [bx, bz] = ringAt(BIKER_BAR.rad, BIKER_BAR.deg);
  high *= ease(BIKER_BAR.r, BIKER_BAR.r + 5, Math.hypot(x - bx, z - bz));
  const [tx, tz] = ringAt(TELLER_TENT.rad, TELLER_TENT.deg);
  high *= ease(TELLER_TENT.r, TELLER_TENT.r + 6, Math.hypot(x - tx, z - tz));
  return high < 0.02 ? 0 : high;
}
