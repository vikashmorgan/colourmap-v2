/**
 * Drive: Fiji's psychedelic mode (docs/specs/drive-fiji.md, "Psychedelic mode", step 7). A ring
 * of light stands over the road; drive through it and the world goes liquid for a while: the
 * picture ripples, mirrors itself and echoes outward, its hues turning slowly, then eases back.
 * Never a flash (the mellow rule: colours lean slowly). Pure: where the rings are and how strong
 * the trip is; components/drive/fiji-life-view.ts draws the rings and engine.ts the pass.
 */

/** The rings: where along the lap (m, on the low stretches), their radius (m), how high their
 * middle stands over the deck (m), and how far off the middle (m) still passes through. */
export const RINGS = { AT: [1700, 3600], R: 7.5, UP: 4.5, THROUGH: 6.5 };

/** The trip: how long it lasts in all (s), how long it takes to come on and to ease off (s). */
export const TRIP = { LIFE: 16, IN: 2.5, OUT: 4.5 };

/** Whether moving from s0 to s1 (m, this frame) at u across the road takes the car through the
 * ring at lap m `at` (`lapStart` the lap's start). */
export function throughRing(at: number, s0: number, s1: number, u: number): boolean {
  return s0 < at && s1 >= at && Math.abs(u) < RINGS.THROUGH;
}

const ease = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};

/** How strong the trip is (0–1) `since` s after the car went through a ring (negative, or past
 * its life: none). Comes on and eases off smoothly; never steps. */
export function tripAmount(since: number): number {
  if (since < 0 || since > TRIP.LIFE) return 0;
  return ease(since / TRIP.IN) * ease((TRIP.LIFE - since) / TRIP.OUT);
}

/** The most the trip may change in one frame at 60 fps: slow enough never to flash. */
export const TRIP_STEP = 0.02;
