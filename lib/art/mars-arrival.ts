/**
 * How you arrive over Mars (docs/specs/drive-space.md, "Round 53"). Asked 2026-12-29: "maybe you start
 * a bit behind, a bit more back when you arrive in Mars", "so that we really make the arrival epic
 * with a sense of perspective and greatness". As you come out of the gate the camera lets your ship
 * run ahead and rises behind it, holds the wide view of the city while the elephants come out of the
 * dust, then closes up again. You fly all the while. Pure.
 */

/** Seconds the whole of it takes, and how long the camera is on its way out and back in. */
export const ARRIVAL_SHOT = 9;
const OUT = 2.4;
const IN = 3.2;

/** How much further back and higher the camera stands at its widest (m). */
export const ARRIVAL_BACK = 62;
export const ARRIVAL_UP = 13;

const ease = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};

/** How wide the view is `t` seconds after you came out: 0 the usual one, 1 the widest. */
export const arrivalWide = (t: number): number =>
  t < 0 ? 0 : ease(t / OUT) * ease((ARRIVAL_SHOT - t) / IN);
