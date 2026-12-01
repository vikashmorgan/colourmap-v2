/**
 * Drive's camera modes (2026-11-30: "different camera modes, one higher and from higher above
 * gives a bigger view of context"). Pure. C cycles them:
 * - Chase: the camera as ever, close behind.
 * - High: further back and well up, looking further down the road; the bends and what is coming
 *   read sooner.
 * - Sky: far back and high over you, the road laid out ahead like a map, for the side roads and
 *   the jumps.
 */

export interface CamMode {
  id: 'chase' | 'high' | 'sky';
  name: string;
  /** Times the usual distance behind, metres more lift, and how far ahead it looks (m). */
  dist: number;
  lift: number;
  ahead: number;
}

export const CAM_MODES: readonly CamMode[] = [
  { id: 'chase', name: 'Chase', dist: 1, lift: 0, ahead: 6 },
  { id: 'high', name: 'High', dist: 1.9, lift: 5, ahead: 16 },
  { id: 'sky', name: 'Sky', dist: 3, lift: 13, ahead: 30 },
];

/** The next mode after `i` (round again after the last). */
export function nextCamMode(i: number): number {
  return (((i + 1) % CAM_MODES.length) + CAM_MODES.length) % CAM_MODES.length;
}

/** The mode at i (the chase for anything unknown). */
export function camMode(i: number): CamMode {
  return CAM_MODES[i] ?? CAM_MODES[0];
}
