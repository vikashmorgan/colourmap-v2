/**
 * The sun setting behind Jupiter (docs/specs/drive-space.md, "Round 27: one world"): every few
 * minutes over the fight in space the sun slides across the sky, goes behind the planet, lights its
 * air in one thin ring, and comes back. Pure: no three.js.
 */

import type { Vec3 } from './space';

/** Every SUNSET_EVERY seconds the sun sets; it takes SUNSET_GO to get there and as long to come
 * back, and stays behind the planet for SUNSET_DARK. You always arrive in full light. */
export const SUNSET_EVERY = 300;
export const SUNSET_GO = 50;
export const SUNSET_DARK = 16;

const ease = (u: number) => {
  const k = Math.min(1, Math.max(0, u));
  return k * k * (3 - 2 * k);
};

/** How far along its way to the planet the sun is: 0 at home, 1 behind the planet's middle. */
export function sunsetAt(t: number): number {
  const u = (t % SUNSET_EVERY) - (SUNSET_EVERY - 2 * SUNSET_GO - SUNSET_DARK);
  if (u <= 0) return 0;
  if (u < SUNSET_GO) return ease(u / SUNSET_GO);
  if (u < SUNSET_GO + SUNSET_DARK) return 1;
  return ease(1 - (u - SUNSET_GO - SUNSET_DARK) / SUNSET_GO);
}

/** The way to the sun, `k` of the way round from `home` to `planet` (both one long). */
export function sunToward(home: Vec3, planet: Vec3, k: number): Vec3 {
  const dot = home[0] * planet[0] + home[1] * planet[1] + home[2] * planet[2];
  const a = Math.acos(Math.min(1, Math.max(-1, dot)));
  if (a < 1e-6) return [...home];
  const p = Math.sin((1 - k) * a) / Math.sin(a);
  const q = Math.sin(k * a) / Math.sin(a);
  return [home[0] * p + planet[0] * q, home[1] * p + planet[1] * q, home[2] * p + planet[2] * q];
}

/** How much of the sun the planet hides: 0 clear of it, 1 wholly behind. `edge` is how wide the
 * planet looks from its middle to its rim (rad). */
export function hiddenBy(sun: Vec3, planet: Vec3, edge: number): number {
  const dot = sun[0] * planet[0] + sun[1] * planet[1] + sun[2] * planet[2];
  const off = Math.acos(Math.min(1, Math.max(-1, dot)));
  return ease((edge * 1.08 - off) / (edge * 0.3));
}
