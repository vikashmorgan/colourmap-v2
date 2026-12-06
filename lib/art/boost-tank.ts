/**
 * Drive: the boost bar (2026-12-06: "add the boost bar that replenishes slowly"). Boosting with
 * Space or Shift drains it, Shift twice as fast; let go and it refills slowly. Empty, there is no
 * boost until it has refilled a little. A gate's booster and a ring's surge are free. Pure.
 */

/** How long a full bar lasts on Space (s), how long it takes to refill from empty (s), how long
 * after letting go it waits before refilling (s), and how much must refill before an empty bar
 * boosts again (0–1). */
export const TANK = { LAST: 8, REFILL: 24, WAIT: 0.8, RESTART: 0.15 };

export interface Tank {
  /** How full (0–1). */
  level: number;
  /** Seconds since the last boost. */
  idle: number;
  /** Emptied, and not yet refilled to RESTART. */
  dry: boolean;
}

export const FULL_TANK: Tank = { level: 1, idle: 99, dry: false };

/** One frame: the boost asked for (0, 1 Space, 2 Shift), what is allowed, and the bar after it. */
export function stepTank(
  tank: Tank,
  want: 0 | 1 | 2,
  dt: number,
): { tank: Tank; boost: 0 | 1 | 2 } {
  if (want > 0 && !tank.dry && tank.level > 0) {
    const level = Math.max(0, tank.level - (want * dt) / TANK.LAST);
    return { tank: { level, idle: 0, dry: level <= 0 }, boost: want };
  }
  const idle = tank.idle + dt;
  const level = idle < TANK.WAIT ? tank.level : Math.min(1, tank.level + dt / TANK.REFILL);
  return { tank: { level, idle, dry: tank.dry && level < TANK.RESTART }, boost: 0 };
}
