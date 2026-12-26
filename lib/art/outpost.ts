/**
 * The pirates' outpost hidden in the rocks (docs/specs/drive-towns.md; asked 2026-12-26: "it's like a
 * pirate outpost … very desert vibey. And it's a small outpost in the rocks hidden"). Pure: the crack
 * between two ridges it lies in, and what stands where. In its plan x runs in from the sand to the
 * back of the crack, z across it.
 */

const ease = (a: number, b: number, v: number) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** From the first stones out on the sand to where the ridges run out again (m along x). */
export const ROCKS = { from: -138, to: 154 } as const;
/** The fire everybody sits round. */
export const HEARTH = { x: 14, z: -10 } as const;
/** The supply pod that fell in: jammed between the walls over the back of the crack. */
export const POD = { x: 44, low: 15, high: 25, r: 5.6 } as const;

/** The crack at a place along it: its middle, and half its width. Below 0 the walls have met. It turns
 * once behind its mouth, so nobody out on the sand can see in. */
export function laneAt(x: number): { mid: number; half: number } {
  const mid = 15 - 25 * ease(-78, -18, x) + 1.6 * Math.sin(x * 0.09);
  const half =
    4.2 +
    2.2 * ease(-66, -92, x) +
    30 * ease(-96, -150, x) +
    15.5 * ease(-34, 6, x) -
    33 * ease(48, 84, x);
  return { mid, half };
}

/** The beds of the rock lie level through both ridges: the height WALL's shares are of (m). */
const BEDS = 44;

/** Where each ridge begins and ends: the south one reaches out past the other and hides the gap. */
const REACH = { south: [-134, 150], north: [-106, 136] } as const;

/** How high the ridge on one side stands there (m); `side` is the sign of z. They are no pair: a
 * long broken wall with towers on it, and a lower shelf that has lost its top. */
export function ridgeAt(x: number, side: number): number {
  const [from, to] = side < 0 ? REACH.south : REACH.north;
  // Their ends come down in steps, bed by bed.
  const step = (k: number) => k - 0.075 * Math.sin(k * Math.PI * 6);
  const up = step(ease(from, from + 15, x)) * step(1 - ease(to - 22, to, x));
  // Towers and notches, with steep sides.
  const tooth = (at: number, wide: number) => ease(wide, wide * 0.55, Math.abs(x - at));
  const crest =
    side < 0
      ? 27 + 17 * tooth(-96, 15) + 11 * tooth(-52, 17) + 9 * tooth(2, 26) + 14 * tooth(62, 24)
      : 19 + 7 * tooth(-78, 14) + 13 * tooth(-30, 17) + 11 * tooth(26, 20) + 21 * tooth(74, 26);
  return up * (crest + 1.6 * Math.sin(x * 0.31 + side) + 0.9 * Math.sin(x * 0.83));
}

/** A wall of the crack from foot to crest and down the far side: how far back from the crack's edge,
 * and how high as a share of the ridge. Ledges stick out, and the top leans in over you. */
export const WALL: readonly (readonly [number, number])[] = [
  [-1.6, -0.03],
  [-0.4, 0.03],
  [0.4, 0.08],
  [0.7, 0.17],
  [0.9, 0.25],
  [-0.5, 0.265],
  [-0.4, 0.3],
  [1.2, 0.32],
  [1.4, 0.42],
  [1.1, 0.52],
  [-0.9, 0.54],
  [-1.2, 0.6],
  [0.2, 0.63],
  [-0.4, 0.72],
  [-1.4, 0.8],
  [-2.6, 0.83],
  [-2.7, 0.9],
  [-1.2, 0.93],
  [0.6, 0.975],
  [5, 1],
  [9, 0.97],
  [10.5, 0.8],
  [16, 0.76],
  [17.5, 0.57],
  [26, 0.53],
  [28, 0.35],
  [38, 0.29],
  [41, 0.16],
  [56, 0.08],
  [84, -0.06],
];

/** A place on a wall: `u` counts down WALL's points. */
export function wallAt(x: number, side: number, u: number): { y: number; z: number } {
  const i = Math.min(WALL.length - 2, Math.max(0, Math.floor(u)));
  const k = u - i;
  const [a, b] = [WALL[i], WALL[i + 1]];
  const high = ridgeAt(x, side);
  const share = a[1] + (b[1] - a[1]) * k;
  const back = a[0] + (b[0] - a[0]) * k;
  // Each bed keeps its height; where the ridge is lower, the rock above it is simply gone.
  const y = Math.min(share * BEDS, high - 0.4 * Math.max(0, 1 - high / 6));
  const { mid, half } = laneAt(x);
  // Buttresses and bays, deeper the higher the wall; its foot keeps to the crack's edge.
  const wide = 0.35 + 0.65 * ease(0, 0.25, share);
  const bay =
    wide *
    (1.5 * Math.sin(x * 0.21 + side * 2 + share * 1.5) +
      0.9 * Math.sin(x * 0.47 + side * 5 + share * 4) +
      0.45 * Math.abs(Math.sin(x * 0.83 + side)));
  const [from, to] = side < 0 ? REACH.south : REACH.north;
  // Seen from above, each ridge narrows toward its ends.
  const scale =
    back > 4 ? 0.3 + 0.7 * ease(from - 6, from + 46, x) * (1 - ease(to - 40, to, x)) : 1;
  return { y: share < 0 ? -1.5 : y, z: mid + side * (half + back * scale + bay) };
}

/** How far across the plan a wall's face is at a height (m), and never under its ledges. */
export function faceAt(x: number, side: number, y: number): number {
  let u = 0;
  while (u < 18 && wallAt(x, side, u).y < y) u += 0.25;
  return wallAt(x, side, u).z;
}
