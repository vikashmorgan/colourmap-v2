/**
 * Drive: the G-force mask (docs/specs/drive-game.md, "Camera and feel"), every world. Pure.
 *
 * 2026-11-23: "when u turn intensely bring a light darker edge blur mask to show the g pressure.
 * same when u get hit". The screen's edges darken and blur a little with the sideways pull of a
 * hard turn, and a hit gives a brief soft pulse of the same mask. Never a flash; subtle at most.
 */

/** From this sideways pull (m/s²) the mask begins, and by this it is full. */
export const G_FROM = 10;
export const G_FULL = 34;
/** The most the turn's mask reaches, and a hit's pulse. */
export const G_MAX = 0.5;
export const HIT_PULSE = 0.45;
/** How long a hit's pulse takes to fade (s, its time constant), and how fast it swells. */
export const HIT_FADE = 0.35;
const HIT_RISE = 0.06;

function smooth(e0: number, e1: number, v: number): number {
  const k = Math.min(1, Math.max(0, (v - e0) / (e1 - e0)));
  return k * k * (3 - 2 * k);
}

/** The mask from the sideways pull of a turn (m/s²). */
export function turnMask(lateral: number): number {
  return G_MAX * smooth(G_FROM, G_FULL, Math.abs(lateral));
}

/** A hit's soft pulse, `age` seconds after it: swells in a few hundredths, fades over a third of a
 * second. Nothing before the hit. */
export function hitMask(age: number, power = 1): number {
  if (!(age >= 0)) return 0;
  return HIT_PULSE * Math.min(1, power) * Math.min(1, age / HIT_RISE) * Math.exp(-age / HIT_FADE);
}

/** Both together, never past the most a turn gives plus a little. */
export function gMask(lateral: number, hitAge: number, hitPower = 1): number {
  return Math.min(0.7, turnMask(lateral) + hitMask(hitAge, hitPower));
}

/** Eases the mask: quick to come (4/s), slow to go (1.8/s), so it breathes with the turn. */
export function easeMask(current: number, target: number, dt: number): number {
  const rate = target > current ? 4 : 1.8;
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

/**
 * The lens in a turn (2026-11-30: "add a slight lens blur when u turn"): the picture smears a
 * little sideways the way you turn, most at its edges, with a faint colour fringe. From the body's
 * turn rate (rad/s, + left), signed; begins at LENS.FROM, full by LENS.FULL, never past LENS.MAX.
 */
export const LENS = { FROM: 0.1, FULL: 1.0, MAX: 0.9, RATE: 5 } as const;

export function lensBlur(yawRate: number): number {
  return Math.sign(yawRate) * LENS.MAX * smooth(LENS.FROM, LENS.FULL, Math.abs(yawRate));
}

/** Eases the lens toward its target (LENS.RATE per second), either way. */
export function easeLens(current: number, target: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-LENS.RATE * dt));
}

/**
 * Speed at the edges (2026-11-30: "more blur on the outer edges of screen like a blur effect when u
 * turn or speed … or go faster. also with a bit of extra darkness on the edge that goes with it"):
 * the G mask's blurred, darkened frame also grows with speed, from FROM of the top speed to its
 * most at FULL, a little more on boost.
 */
export const SPEED_EDGE = { FROM: 0.45, FULL: 1.05, MAX: 0.4, BOOST: 0.12 } as const;

export function speedEdge(speedN: number, boost: number): number {
  return (
    SPEED_EDGE.MAX * smooth(SPEED_EDGE.FROM, SPEED_EDGE.FULL, speedN) +
    SPEED_EDGE.BOOST * Math.min(1, Math.max(0, boost))
  );
}
