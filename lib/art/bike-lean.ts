/**
 * Leaning into the curves (docs/specs/drive-bike.md, "Leaning"). Asked 2026-12-27: robots "tilt their
 * bodies as well before the curves. And the bikes also tilt with them." The rider answers the
 * stick at once, the bike comes over after him; and he is the first up again. Radians, + to the left.
 */

export interface Lean {
  /** How far the rider means to be over, and how far the bike is. */
  body: number;
  bike: number;
}
export const upright = (): Lean => ({ body: 0, bike: 0 });

/** The farthest over a bike goes, and the farthest its rider hangs out beside it. */
export const OVER = 0.85;
const OUT = 0.42;
/** How soon each of them follows. */
const QUICK = { body: 9, bike: 4 };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** What a curve needs: `turn` in radians a second, at `speed` metres a second. */
export const needs = (speed: number, turn: number) =>
  clamp(Math.atan2(speed * turn, 24), -OVER, OVER);

/** `asked`: the curve you steer for; `now`: the one the bike is in; `quick`: this
 * bike's own flick (bikes.ts). */
export function stepLean(l: Lean, asked: number, now: number, dt: number, quick = 1) {
  l.body += (asked - l.body) * (1 - Math.exp(-QUICK.body * quick * dt));
  l.bike += (now - l.bike) * (1 - Math.exp(-QUICK.bike * quick * dt));
}

/** How far the rider leans against his bike: out ahead of it, and a little past it all the way round. */
export const hangs = (l: Lean) => clamp(0.9 * (l.body - l.bike) + 0.32 * l.body, -OUT, OUT);
