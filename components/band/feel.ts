/**
 * How a musician feels it (docs/specs/drive-band.md): the big slow gestures of a body that plays, from
 * nothing but the time and how loud it is. A film that knows the notes can set any of them itself.
 */

export interface Feel {
  /** 1 he leans back and lifts the instrument to the sky, -1 he bends down over it. */
  lift: number;
  /** Which way his weight goes, -1 to 1. */
  sway: number;
  /** Which way he turns, -1 to 1. */
  turn: number;
  /** How deep his knees are, 0 to 1. */
  dip: number;
  /** His foot off the ground on the beat, 0 to 1. */
  tap: number;
  /** The horn out of his mouth, or the hand off the strings, 0 to 1. */
  rest: number;
  /** The picking arm thrown up over his shoulder, 0 to 1. */
  swing: number;
}

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const wave = (t: number, every: number, at = 0) => Math.sin((t / every + at) * Math.PI * 2);

/** `beat` is how long one beat is, in seconds. */
export function feel(t: number, level: number, beat = 1): Feel {
  const loud = Math.max(0, Math.min(1, level));
  // Two slow waves that never quite meet, so it does not look like a clock.
  const slow = 0.65 * wave(t, beat * 8) + 0.35 * wave(t, beat * 5.3, 0.2);
  const pulse = Math.max(0, wave(t, beat, 0.25)) ** 2;
  return {
    lift: mix(-0.25 + 0.2 * slow, 0.45 + 0.55 * slow, loud),
    sway: mix(0.35, 0.9, loud) * wave(t, beat * 4),
    turn: mix(0.25, 0.7, loud) * wave(t, beat * 6, 0.1),
    dip: 0.18 + 0.32 * loud * (0.5 - 0.5 * slow) + 0.14 * pulse,
    tap: pulse,
    rest: 0,
    swing: 0,
  };
}
