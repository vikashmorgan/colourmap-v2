/**
 * Chinatown's rain (2026-11-30: "make rain more esthetic. in chinatown"). Pure: no three.js.
 *
 * Before, the rain was only the oncoming motes (streaks out of the vanishing point). Now it falls in
 * the world round the camera: thin drops slanting a little in the wind, each streaked by how fast
 * it passes you (still, a short fall; flat out, long lines rushing by), bright at the head and
 * fading along its tail. Most are silver; some carry the street's neon (pink, cyan) and its lantern
 * gold. Where they land on the road, small splashes flick up and are gone. Under a roof (Undertown,
 * the deep way) it does not rain.
 */

export type Rgb = [number, number, number];

/** The box of rain round the camera (m: across and along, and high), and the drops in it. */
export const RAIN_BOX = { W: 64, H: 30, DROPS: 4200 } as const;

/** How the drops fall: speed (m/s), the wind's slant (m/s, across x and y), and how long a moment
 * each streak shows (s) and its longest (m). */
export const FALL = { SPEED: 24, WIND_X: 2.5, WIND_Y: 1.2, STREAK: 0.028, LONGEST: 5 } as const;

/** The drops' colours, and the share of each (they sum to 1): silver, neon pink, cyan, lantern gold. */
export const DROP_TINTS: readonly { rgb: Rgb; share: number }[] = [
  { rgb: [0.42, 0.47, 0.58], share: 0.68 },
  { rgb: [1.0, 0.28, 0.6], share: 0.12 },
  { rgb: [0.3, 0.8, 1.0], share: 0.11 },
  { rgb: [1.0, 0.68, 0.32], share: 0.09 },
];

/** The tint of a drop by its number (u in 0..1 picks by share). */
export function dropTint(u: number): Rgb {
  let acc = 0;
  for (const t of DROP_TINTS) {
    acc += t.share;
    if (u < acc) return t.rgb;
  }
  return DROP_TINTS[DROP_TINTS.length - 1].rgb;
}

/** The splashes: how many at once, how long each lives (s), how far ahead of the camera they land
 * (m, the nearest and furthest) and how high they flick (m). */
export const SPLASH = { MAX: 260, LIFE: 0.22, NEAR: 4, FAR: 40, HIGH: 0.35 } as const;

/**
 * A drop's streak: from its head back along the way it moves past the camera (the fall and the wind
 * less the camera's own motion), as long as that motion carries it in FALL.STREAK s, never past
 * FALL.LONGEST m. Returns the tail's offset from the head (x, y, z).
 */
export function streak(camVx: number, camVy: number, camVz = 0): Rgb {
  const rx = FALL.WIND_X - camVx;
  const ry = FALL.WIND_Y - camVy;
  const rz = -FALL.SPEED - camVz;
  const len = Math.hypot(rx, ry, rz) * FALL.STREAK;
  const k = Math.min(len, FALL.LONGEST) / (len || 1);
  return [-rx * FALL.STREAK * k, -ry * FALL.STREAK * k, -rz * FALL.STREAK * k];
}

/** How much rain falls (0..1): a steady rain always in Chinatown, heavier in the Rain weather and
 * the lake's storm; none under a roof. */
export function rainAmount(weatherWet: number, storm: number, covered: boolean): number {
  if (covered) return 0;
  return Math.min(1, 0.7 + 0.3 * Math.max(weatherWet > 0.5 ? 1 : 0, storm));
}

/** A splash's height over the road `age` s after it lands: up and back down in SPLASH.LIFE. */
export function splashLift(age: number): number {
  if (!(age >= 0) || age > SPLASH.LIFE) return 0;
  const k = age / SPLASH.LIFE;
  return SPLASH.HIGH * 4 * k * (1 - k);
}
