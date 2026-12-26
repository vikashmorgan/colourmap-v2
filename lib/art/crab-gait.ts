/**
 * How a real crab walks (docs/specs/drive-mothership.md, "Golden crabs"). Pure: no three.js.
 *
 * Asked 2026-12-26: "I want golden crabs that really look like crabs … real crabs that are not robot
 * crabs. And that walk like real crabs. And a few more gestures".
 *
 * A crab has eight walking legs. Four are down while the other four swing, front to back on one side
 * against back to front on the other, and it goes sideways: the legs on the side it goes to reach
 * out and pull, those behind push. A foot that is down stays where it is on the ground while the
 * body passes over it.
 *
 * Everything here is in the crab's own frame: +z is the way it faces, +x its left.
 */

export type Vec3 = [number, number, number];

/** The part of a step a foot spends on the ground. */
export const DUTY = 0.58;
/** The furthest a foot goes between setting down and lifting (m). */
export const REACH = 1.45;

export interface Leg {
  /** +1 its left, -1 its right. */
  side: 1 | -1;
  /** 0 the front leg to 3 the back one. */
  i: number;
  /** Where it joins the body. */
  hip: Vec3;
  /** Where its foot rests, on the ground. */
  home: Vec3;
}

/** Which way each leg points when it stands, front to back (radians, ahead of straight out). */
const FAN = [0.62, 0.2, -0.22, -0.68];
const OUT = [1.24, 1.42, 1.38, 1.12];

export const LEGS: Leg[] = ([1, -1] as const).flatMap((side) =>
  [0, 1, 2, 3].map((i): Leg => {
    const hip: Vec3 = [side * (0.86 - Math.abs(i - 1) * 0.09), 0.66, 0.26 - i * 0.24];
    return {
      side,
      i,
      hip,
      home: [
        hip[0] + side * Math.cos(FAN[i]) * OUT[i],
        0,
        hip[2] + Math.sin(FAN[i]) * OUT[i] * 1.05,
      ],
    };
  }),
);

/** Steps a second at a speed: slow when it creeps, a blur when it runs. */
export const stepRate = (speed: number) => Math.min(4.2, 0.9 + speed * 0.4);

/** When in the step each leg lifts: neighbours take turns, with a small ripple down the side. */
export const legPhase = (leg: Pick<Leg, 'side' | 'i'>) =>
  (((leg.i + (leg.side > 0 ? 0 : 1)) % 2) * 0.5 + leg.i * 0.045) % 1;

/**
 * Where a foot is at `phase` (whole steps), while the body goes at `v` ([left, ahead] m/s) and turns
 * at `turn` (rad/s).
 */
export function footAt(leg: Leg, phase: number, v: [number, number], turn = 0): Vec3 {
  const [hx, , hz] = leg.home;
  // How the ground runs under this foot.
  const gx = v[0] + turn * hz;
  const gz = v[1] - turn * hx;
  const speed = Math.hypot(gx, gz);
  if (speed < 1e-4) return [...leg.home];
  const span = Math.min(REACH, (speed * DUTY) / stepRate(Math.hypot(v[0], v[1])));
  const [ux, uz] = [gx / speed, gz / speed];
  const p = (((phase + legPhase(leg)) % 1) + 1) % 1;
  let k: number;
  let y = 0;
  if (p < DUTY) k = 0.5 - p / DUTY;
  else {
    const s = (p - DUTY) / (1 - DUTY);
    // Off the ground quickly, forward, and set down gently.
    k = -0.5 + s * s * (3 - 2 * s);
    y = Math.sin(Math.PI * s ** 0.8) * Math.min(0.42, 0.1 + speed * 0.07);
  }
  return [hx + ux * span * k, y, hz + uz * span * k];
}

/** How a two-part leg bends to put its foot at `foot`: turn at the hip, then the hip's and the
 * knee's lift, with the knee up high as crabs hold it. `a` and `b` are the two parts' lengths. */
export function bendLeg(hip: Vec3, foot: Vec3, a: number, b: number) {
  const [dx, dy, dz] = [foot[0] - hip[0], foot[1] - hip[1], foot[2] - hip[2]];
  const flat = Math.hypot(dx, dz);
  const d = Math.max(Math.abs(a - b) + 0.02, Math.min(a + b - 0.01, Math.hypot(flat, dy)));
  const at = (x: number, y: number, z: number) =>
    Math.acos(Math.max(-1, Math.min(1, (x * x + y * y - z * z) / (2 * x * y))));
  return {
    /** Round the upright, for a leg built along +x. */
    yaw: Math.atan2(-dz, dx),
    /** The upper part's lift over level. */
    hip: Math.atan2(dy, flat) + at(a, d, b),
    /** How far the lower part folds down from the line of the upper one. */
    knee: at(a, b, d) - Math.PI,
  };
}

/** Which way it holds itself: side-on as it goes, face-on to snap. */
export const SIDE_ON = 1.32;
export const crabYaw = (toYou: number, side: number, state: string) =>
  state === 'snap' ? toYou : toYou + side * SIDE_ON;

/** It goes in darts, and stands stock still between them: seconds of each. */
export const DART = { go: 1.3, stop: 0.8 };
/** 1 in a dart, 0 while it stands. */
export function darting(since: number, id: number): number {
  const u = (since + id * 0.37) % (DART.go + DART.stop);
  if (u < 0.12) return u / 0.12;
  if (u < DART.go - 0.1) return 1;
  return Math.max(0, (DART.go - u) / 0.1);
}

/**
 * How a golden crab comes at you: [toward you, across], as parts of its speed. It darts in a line
 * that bends a little, stops, and darts again. With you away it runs to and fro, side-on.
 */
export function goldGo(
  c: { id: number; since: number; side: number },
  d: number,
  here = true,
): [number, number] {
  const k = darting(c.since, c.id);
  if (!here) return [0, 0.5 * k * Math.sign(Math.sin(c.since * 0.9 + c.id))];
  const bend = 0.45 * Math.sin(c.since * 0.7 + c.id * 2) * Math.min(1, d / 20);
  return [Math.sqrt(1 - bend * bend) * k, bend * k];
}
