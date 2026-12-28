/**
 * Night on Mars (docs/specs/drive-space.md, "Round 48: night on Mars"): one slow day that everybody
 * shares, read off the world's own time. The golden sun goes down where it always stands, the stars come out,
 * and the small white moon rises where the sun set, so every shade already lying on the sand stays
 * true. At dawn it all runs backwards. In the middle of the night everything lights up green for a
 * minute. Pure: no three.js.
 */

/** A whole day (s), and how it is shared out: full day, sunset, full night, then the dawn. */
export const MARS_DAY = { day: 660, sunset: 120, night: 300, dawn: 120 };
export const MARS_DAY_LONG = MARS_DAY.day + MARS_DAY.sunset + MARS_DAY.night + MARS_DAY.dawn;

export interface MarsHour {
  /** How dark it is: 0 in the day, 1 at night. The one number most things need. */
  night: number;
  /** How red the sky is: 0 by day and by night, 1 as the sun touches the sand. */
  dusk: number;
  /** How high the light in the sky stands, as a slope: the sun, and once it has set the moon. */
  up: number;
  /** True once that light is the moon. */
  moon: boolean;
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** The slopes the sun and the moon stand at when they are up, and when they are gone. */
export const SUN_UP = 0.185;
export const MOON_UP = 0.3;
const GONE = -0.07;

/** The light `k` of the way from day (0) to night (1). */
export function hourAt(k: number): MarsHour {
  const moon = k > 0.62;
  return {
    night: ease(0.12, 0.85, k),
    dusk: ease(0.04, 0.34, k) * (1 - ease(0.46, 0.9, k)),
    up: moon
      ? GONE + (MOON_UP - GONE) * ease(0.62, 1, k)
      : SUN_UP + (GONE - SUN_UP) * ease(0, 0.62, k),
    moon,
  };
}

/** How far into the night the world is at a time (s since 1970, `worldTime()`): 0 to 1. */
export function nightAt(time: number): number {
  const t = ((time % MARS_DAY_LONG) + MARS_DAY_LONG) % MARS_DAY_LONG;
  const { day, sunset, night, dawn } = MARS_DAY;
  if (t < day) return 0;
  if (t < day + sunset) return (t - day) / sunset;
  if (t < day + sunset + night) return 1;
  return 1 - (t - day - sunset - night) / dawn;
}

/** The green moment (s): how long it takes to rise, to stand and to sink away again. */
export const GREEN = { rise: 9, stand: 38, sink: 16 };
export const GREEN_LONG = GREEN.rise + GREEN.stand + GREEN.sink;

/** How far the sky and the sand are lit up green at a time: 0 but for once, at the heart of the night. */
export function greenAt(time: number): number {
  const t = ((time % MARS_DAY_LONG) + MARS_DAY_LONG) % MARS_DAY_LONG;
  const at = t - (MARS_DAY.day + MARS_DAY.sunset + (MARS_DAY.night - GREEN_LONG) / 2);
  return ease(0, GREEN.rise, at) * (1 - ease(GREEN.rise + GREEN.stand, GREEN_LONG, at));
}
