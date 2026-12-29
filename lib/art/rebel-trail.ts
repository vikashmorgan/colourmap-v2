/**
 * The road into the Rebel town (docs/specs/drive-trails.md; asked 2026-12-26: "a cowboy feel in the
 * transitions between the places … more playable, more movable, more aesthetic … more unique"). Pure:
 * where it runs, what stands beside it, and how the evening comes down as you ride it.
 *
 * It is laid in the town's own plan (inTown): x runs along the street, the gate at -128, and the road
 * comes from far down -x, straight out of the open dunes and into the low sun.
 */

import { fromTown, inTown, REBEL_TOWN } from './faction-towns';
import type { Post } from './lizard-land';
import type { Vec2 } from './lizard-ride';

/** Where the road begins, where the camera draws back, where the sand begins to cover the picture and has covered it, and the town's gate. */
export const TRAIL = { from: -1060, wide: -400, veil: -250, end: -205, gate: -128 } as const;
/** Half the packed sand (m). */
export const BED = 3.6;

const ease = (a: number, b: number, v: number) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** How far to the side the road swings at x: long lazy bends, straight for the ribs and the town. */
export const swing = (x: number): number =>
  30 * Math.sin((x + 560) / 105) * (1 - ease(-640, -540, x)) * ease(-1100, -980, x);

/** The way it runs at x, as an angle off the street's own line. */
export const bendAt = (x: number): number => Math.atan2(swing(x + 1) - swing(x - 1), 2);

/** A place on the road (`off` to its side), in the world. */
export function onTrail(x: number, off = 0): Vec2 {
  const a = bendAt(x);
  return inTown(REBEL_TOWN, x - Math.sin(a) * off, swing(x) + Math.cos(a) * off);
}

/** A place in the world, in the town's plan. */
export const toPlan = ([x, z]: Vec2): Vec2 => fromTown(REBEL_TOWN, x, z);

/** What stands beside the road, each a piece of a ship that time made something else of. */
export const STOPS = {
  /** A fuel tank, now the well. */
  tank: { x: -850, off: -21 },
  /** An engine's bell, now somebody's home, and it hums in the wind. */
  bell: { x: -655, off: 25 },
  /** A hull's frames, now a shaded gate over the road. */
  ribs: { from: -505, to: -412 },
} as const;

/** Where the little robots play on the road (docs/specs/drive-small-robots.md): room to run on both sides. */
export const PLAY_SPOTS: { at: Vec2; yaw: number }[] = [-940, -745, -575, -335].map((x) => {
  const [at, to] = [onTrail(x), onTrail(x + 1)];
  return { at, yaw: Math.atan2(to[0] - at[0], to[1] - at[1]) };
});

/** How many frames of the hull stand, and how far to each side of the road their feet are (m). */
export const RIBS = 9;
export const RIB_WIDE = 15.5;

export type MarkKind = 'fin' | 'leg' | 'mast';
/** The way-marks: all on one side, a lamp on each, one wire from lamp to lamp. */
export const MARKS: { x: number; off: number; kind: MarkKind }[] = (() => {
  const out: { x: number; off: number; kind: MarkKind }[] = [];
  const kinds: MarkKind[] = ['fin', 'leg', 'fin', 'mast'];
  for (let i = 0, x = TRAIL.from + 14; x < -150; i++, x += 41) {
    // The ribs carry the lamps themselves.
    if (x > STOPS.ribs.from - 14 && x < STOPS.ribs.to + 14) continue;
    out.push({ x, off: 8.5, kind: kinds[i % 4] });
  }
  return out;
})();

/** How far a place in the world is from the middle of the town (m). */
export const townFar = ([x, z]: Vec2): number => Math.hypot(x - REBEL_TOWN.x, z - REBEL_TOWN.z);

/** How far the evening of the Rebel town has come down on you: 0 out in the dunes, 1 at its gate. */
export const duskAt = (far: number): number => 1 - ease(190, 760, far);

/** How much of the picture the blown sand has, that far from the town: from whichever side you come,
 * it closes before you are among the houses, and turning back it opens again. */
export const sandAt = (far: number): number => 1 - ease(-TRAIL.end, -TRAIL.veil, far);

/** Where you stand to ride it from its beginning, looking down it. */
export const TRAIL_HEAD: { at: Vec2; yaw: number } = (() => {
  const at = onTrail(TRAIL.from + 6);
  const to = onTrail(TRAIL.from + 26);
  return { at, yaw: Math.atan2(to[0] - at[0], to[1] - at[1]) };
})();

/** Where the bell stands and the way it looks: `along` its own axis from its foot, in the world. */
const bellAt = (along: number): Vec2 => {
  const { x, off } = STOPS.bell;
  const a = bendAt(x);
  const turn = Math.PI - 0.75;
  return inTown(
    REBEL_TOWN,
    x - Math.sin(a) * off + Math.cos(turn) * along,
    swing(x) + Math.cos(a) * off - Math.sin(turn) * along,
  );
};

/** What you ride round: the way-marks, the well's legs, the bell and the feet of the ribs. The road
 * itself is always clear. */
export function trailPosts(floor: (x: number, z: number) => number): Post[] {
  const post = ([x, z]: Vec2, r: number, high: number): Post => ({
    x,
    z,
    r,
    top: floor(x, z) + high,
  });
  const out = MARKS.map((m) => post(onTrail(m.x, m.off), 1.3, 9));
  const { tank, ribs } = STOPS;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 - 0.05;
    out.push(post(onTrail(tank.x + Math.cos(a) * 8.2, tank.off + Math.sin(a) * 8.2), 1.6, 11));
  }
  // The trough under the spout.
  out.push(post(onTrail(tank.x + 1.4, tank.off), 2.6, 1.2));
  for (const [along, r] of [
    [-13, 3.4],
    [-7, 5],
    [-1, 7],
    [4, 8.4],
  ])
    out.push(post(bellAt(along), r, 13));
  for (let i = 0; i < RIBS; i++) {
    const x = ribs.from + (i * (ribs.to - ribs.from)) / (RIBS - 1);
    // Two of them have lost an arm.
    for (const side of i === 0 || i === 3 ? [1] : [-1, 1])
      out.push(post(onTrail(x, side * RIB_WIDE), 1.5, 9));
  }
  return out;
}
