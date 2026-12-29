/** A row of slow pictures, seen while you sit in one of the bars (docs/specs/drive-jazz-bars.md). Pure. */

export interface Shot {
  at: [number, number, number];
  look: [number, number, number];
  fov: number;
  /** Where it has drifted to at its end. */
  to: [number, number, number];
  time: number;
}

/** Which picture it is after `t` seconds, round and round, and how far through it (0 to 1). */
export function shotIn(shots: readonly Shot[], t: number): { shot: Shot; nr: number; k: number } {
  let left = t % shots.reduce((s, v) => s + v.time, 0);
  for (const [nr, shot] of shots.entries()) {
    if (left < shot.time) return { shot, nr, k: left / shot.time };
    left -= shot.time;
  }
  return { shot: shots[0], nr: 0, k: 0 };
}
