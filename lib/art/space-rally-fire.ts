/**
 * The fire of the Mars Rally (docs/specs/drive-space.md, "Round 50: fire in the rally, and nothing
 * flat over the track"). Asked 2026-12-26: "when you go fast and you get the fire that blasts as you
 * pass. Or that blasts in front of you forward".
 *
 * The gas under Mars, pumped through the works, burns off in copper mouths on both edges of the
 * track, in runs that lead up to some of the gates. A racer sets them off by speed alone. At top
 * speed your next arch bursts into a wall of fire too, and opens for you. It is only to look at and
 * hear: nothing here changes the race. Pure data and rules: components/space/rally-fire.ts draws it.
 */

import type { Racer } from './space-rally';
import {
  COURSE_LENGTH,
  courseAt,
  GATES,
  hotAt,
  lakeAt,
  onCourse,
  rallyFloor,
  WAY_HALF,
} from './space-rally-land';
import { RALLY_PACE } from './space-rally-ship';

export interface Mouth {
  x: number;
  y: number;
  z: number;
  /** The way the race goes past it. */
  yaw: number;
  s: number;
  side: 1 | -1;
  /** One of a tight row: how high it goes beside a whole one, and it cracks instead of booming. */
  row?: number;
}

/** The gates a run of fire leads up to: every other one, and the start. Not all: it stays special. */
export const AVENUES = [0, 1, 3, 5, 7, 9];
/** How far before its gate each pair stands (m), the last one nearest. */
export const PAIRS = [240, 200, 160, 120, 80, 40];
/** Before these gates the pairs stand close together, and smaller, and go off in a quick beat (asked
 * 2026-12-28 for the canyon, and then for here: "one after the other, tack, tack, tack"). */
export const BEATS = [0, 5, 9];
export const ROW = { pairs: 10, every: 24, high: 0.62 };
/** Metres from the middle of the track: past the lamps, before the pipeline. */
export const MOUTH_OFF = WAY_HALF + 9;

const round = (s: number) => ((s % COURSE_LENGTH) + COURSE_LENGTH) % COURSE_LENGTH;

/** Every mouth, in the order you pass them, out of the lake and the magma. */
export const MOUTHS: Mouth[] = AVENUES.flatMap((k) => {
  const row = BEATS.includes(k);
  const pairs = row
    ? Array.from({ length: ROW.pairs }, (_, i) => (ROW.pairs - i) * ROW.every)
    : PAIRS;
  return pairs.flatMap((back) =>
    ([-1, 1] as const).flatMap((side): Mouth[] => {
      const s = round(GATES[k].s - back);
      const c = courseAt(s);
      const x = c.x + Math.cos(c.yaw) * side * MOUTH_OFF;
      const z = c.z - Math.sin(c.yaw) * side * MOUTH_OFF;
      if (hotAt(s, side * MOUTH_OFF) < 6 || lakeAt(x, z) > 0) return [];
      const at: Mouth = { x, y: rallyFloor(x, z), z, yaw: c.yaw, s, side };
      return [row ? { ...at, row: ROW.high } : at];
    }),
  );
});

/** Slower than `from` a mouth only coughs; at `full` metres a second it blasts its highest. */
export const HEAT = { from: 60, full: 160 };
/** How long before you are beside it a mouth goes off (s): the run erupts ahead of you. */
export const LEAD = 1.3;
/** A mouth needs this long before it can go off again (s). */
export const AGAIN = 2.6;
/** From this speed the next arch bursts into fire, this long before you reach it (s). */
export const WALL = { speed: 138, lead: 1.15 };

/** How strongly a mouth blasts for a racer at this speed, 0.15 to 1: faster is always bigger. */
export function heatOf(speed: number): number {
  const u = Math.max(0, Math.min(1, (speed - HEAT.from) / (HEAT.full - HEAT.from)));
  return 0.15 + 0.85 * u ** 1.5;
}

/** What you hear of it: a blast, the crack of one in a row, an arch bursting into fire. */
export type FireSound = 'blast' | 'beat' | 'wall';

export interface Blast {
  /** When it went off, on the scene's clock. */
  at: number;
  /** 0 to 1. */
  strong: number;
  yours: boolean;
}

export interface RallyFires {
  mouths: Blast[];
  /** The arch on fire: which gate, since when, and how far you are from it (s), once past below 0. */
  wall: { gate: number; at: number; left: number; off: number } | null;
}

/** What the fires need to know of the race they stand along. */
export interface FireCourse {
  mouths: Mouth[];
  length: number;
  /** Half the width that counts as on the way. */
  half: number;
  on(x: number, z: number): { s: number; off: number };
  /** How fast everybody goes there (RaceTrack): at its own full speed the fire is full too. */
  pace?: number;
  /** The arches that burst into fire, if any do. */
  gates: { s: number }[];
}
export const RALLY_FIRES: FireCourse = {
  mouths: MOUTHS,
  length: COURSE_LENGTH,
  half: WAY_HALF,
  on: onCourse,
  pace: RALLY_PACE,
  gates: GATES,
};

export const newFires = (course = RALLY_FIRES): RallyFires => ({
  mouths: course.mouths.map(() => ({ at: -99, strong: 0, yours: false })),
  wall: null,
});

/** Sets off what the racers have come near to at time `t`; answers with what you hear. */
export function lightFires(
  f: RallyFires,
  racers: Racer[],
  t: number,
  course = RALLY_FIRES,
): FireSound[] {
  const { length, gates } = course;
  /** Metres from one place on the loop on to another, the way the race goes. */
  const onwards = (from: number, to: number) => (((to - from) % length) + length) % length;
  const heard: FireSound[] = [];
  for (const c of racers) {
    const you = c.id === 'you';
    const { s, off } = course.on(c.pos[0], c.pos[2]);
    // Off the track, or crawling, you wake nothing.
    if (c.speed > 20 && Math.abs(off) < course.half * 2) {
      let lit: FireSound | null = null;
      course.mouths.forEach((m, i) => {
        const b = f.mouths[i];
        // One that a rival set off goes off again for you.
        if (t - b.at < (you && !b.yours ? 0.5 : AGAIN)) return;
        if (onwards(s, m.s) > c.speed * LEAD) return;
        b.at = t;
        b.strong = heatOf(c.speed / (course.pace ?? 1)) * (you ? 1 : 0.6) * (m.row ?? 1);
        b.yours = you;
        lit = m.row ? 'beat' : 'blast';
      });
      if (lit && you) heard.push(lit);
    }
    if (!you) continue;
    const w = f.wall;
    if (w) {
      const left = onwards(s, gates[w.gate].s);
      w.left = (left > length / 2 ? left - length : left) / Math.max(40, c.speed);
      // Where you will go through it: held once you are there.
      if (w.left > 0) w.off = off;
      if (w.left < -1.5 || t - w.at > 4) f.wall = null;
    } else if (
      gates[c.next] &&
      c.next > 0 &&
      c.done === null &&
      c.speed > WALL.speed * (course.pace ?? 1)
    ) {
      const left = onwards(s, gates[c.next].s) / c.speed;
      if (left < WALL.lead && left > 0.5) {
        f.wall = { gate: c.next, at: t, left, off };
        heard.push('wall');
      }
    }
  }
  return heard;
}
