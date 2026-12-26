/**
 * Leaving your mothership, seen from space (docs/specs/drive-space.md, "Out of the triangle gate").
 * Asked 2026-12-25: "from inside the mothership to outside through the triangle gate … so that it
 * flows well". The fight waits while you come down the last of the launch tunnel, burst out of the
 * gate and ease to flying speed at the very point where the fight begins. Pure rules: no three.js.
 */

import { CRUISE } from './space';

/** Seconds from the tunnel to the controls being yours. */
export const DEPART_TIME = 3.4;
/** Metres flown on top of cruising: you come out fast and ease down. */
const PUSH = 150;
/** The tunnel you leave by, and how far before your starting point its gate stands: just clear of the
 * longest carrier's nose, so no hull stands in it. */
export const EXIT_GATE = { half: 14, height: 20, long: 360 };
export const EXIT_AT = 75;
/** How high over the tunnel's floor you fly. */
export const EXIT_FLY = 5.6;
/** Metres of the tunnel's hull that show outside, on your carrier's prow. */
export const EXIT_SHELL = 130;

const smooth = (x: number) => {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
};

export interface Departure {
  /** Metres still to fly to your starting point, and how fast you go. */
  left: number;
  speed: number;
  /** 1 on the gate's own line, easing to 0 at your place beside it, and the lean of that move. */
  line: number;
  lean: number;
  /** Still between the tunnel's walls. */
  inside: boolean;
  /** How far out your squadron still is: 1 while you are in the tunnel, 0 in its place round you. */
  apart: number;
}

/** Where you are `t` seconds after the tunnel shows. At DEPART_TIME you are simply flying. */
export function departAt(t: number): Departure {
  const x = 1 - Math.max(0, Math.min(1, t / DEPART_TIME));
  const left = CRUISE * DEPART_TIME * x + PUSH * x * x;
  // Out of the gate, over the open metres, you slide to your own place.
  const open = Math.max(0, Math.min(1, 1 - left / EXIT_AT));
  return {
    left,
    speed: CRUISE + (2 * PUSH * x) / DEPART_TIME,
    line: 1 - smooth(open),
    lean: Math.sin(Math.PI * smooth(open)),
    inside: left > EXIT_AT,
    apart: smooth(left / (EXIT_AT * 1.6)),
  };
}
