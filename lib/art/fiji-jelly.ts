/**
 * Drive: Fiji's jellyfish and its new rings (2026-12-06: "psychedelic effect only if you hit a
 * jellyfish, and you get a few jellyfish on the roads, flying a bit above so you can hit straight
 * into them; another electrocutes you and slows you down"; "the rainbow circles, make them
 * circles of fire"; "some circles that get you into sepia, black and white, with darker edges
 * around, so you go old-school").
 *
 * Pure: where the jellyfish float and which kind, whether you hit one, what a shock does, and where
 * the old-film rings stand. components/drive/fiji-life-view.ts draws them; the engine applies the
 * shock and the film look.
 */

import { LAP } from './fiji-volcano';

export type JellyKind = 'trip' | 'shock';

export interface Jelly {
  s: number;
  u: number;
  kind: JellyKind;
}

/** How high a jellyfish's middle floats over the deck (m, where the car's body passes), how near
 * (m, along and across) and how high off the deck counts as a hit, and how big it is (m). */
export const JELLY = { UP: 1.8, HIT: 2.6, HIT_U: 2.4, HIT_UP: 3.4, R: 1.7 };

/** The jellyfish, on the glass road's open stretches (lap m): pink ones start the trip, blue
 * electric ones shock. A few each lap, at three places across, none over a jump's gap. */
export const JELLIES: readonly Jelly[] = [
  { s: 1150, u: 4, kind: 'trip' },
  { s: 2050, u: -5, kind: 'shock' },
  { s: 2300, u: 0, kind: 'trip' },
  { s: 2620, u: 5, kind: 'shock' },
  { s: 3020, u: -4, kind: 'trip' },
  { s: 3880, u: 3, kind: 'shock' },
  { s: 4420, u: -5, kind: 'trip' },
  { s: 5050, u: 5, kind: 'shock' },
  { s: 5420, u: 0, kind: 'trip' },
];

/** Whether a racer at (s, u), `up` m over the deck, hits jellyfish j (s in lap m, so with the
 * lap's start added). */
export function hitsJelly(j: Jelly, lapStart: number, s: number, u: number, up: number): boolean {
  return (
    Math.abs(s - (lapStart + j.s)) < JELLY.HIT &&
    Math.abs(u - j.u) < JELLY.HIT_U &&
    up > -1 &&
    up < JELLY.HIT_UP
  );
}

/** The shock: how much of your speed it takes at once, how long you crackle (s), and how much
 * slower you pull for it (a share of the throttle). */
export const SHOCK = { SLOW: 0.38, LAST: 1.4, DRAG: 0.45 };

/** How strong the shock's crackle is (0–1) `since` s after it: sharp, then dying. */
export function shockAmount(since: number): number {
  if (since < 0 || since > SHOCK.LAST) return 0;
  return (1 - since / SHOCK.LAST) ** 2;
}

/** The old-film rings: where (lap m), how long the look stays (s), how long it takes to come on
 * and to go (s). */
export const FILM = { AT: [2850, 4750], LIFE: 14, IN: 1.2, OUT: 3 };

const ease = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};

/** How strongly the film look is on (0–1) `since` s after going through a film ring. */
export function filmAmount(since: number): number {
  if (since < 0 || since > FILM.LIFE) return 0;
  return ease(since / FILM.IN) * ease((FILM.LIFE - since) / FILM.OUT);
}

/** The lap a racer at s is on, and that lap's start (m). */
export function lapStartOf(s: number): number {
  return Math.floor(s / LAP) * LAP;
}
