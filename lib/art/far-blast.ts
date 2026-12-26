/**
 * The great explosion far off behind a fight (docs/specs/drive-tantrum.md, "The far explosion"): how
 * it flashes, climbs, spreads and drifts apart. Only a sight: it hurts nobody. Pure: no three.js.
 */

import { POOL } from './deep-mine';
import type { ArenaId } from './duel-arenas';

/** Seconds: when it begins to thin out, and when nothing is left of it. */
export const BLAST = { thins: 50, over: 66 };

export interface BlastLook {
  /** 0..1: the first white light. One soft swell, never a flicker. */
  flash: number;
  /** 0..1: how much the fire inside still shows. */
  heat: number;
  /** As parts of its full height: the middle of its head, the head's half width, the stem's. */
  up: number;
  head: number;
  stem: number;
  /** The dust that runs out over the ground, and the pale ring round its neck, as half widths. */
  skirt: number;
  ring: number;
  /** 0..1: how solid it is, and the ring. */
  solid: number;
  ringSolid: number;
  /** How far the head has rolled out over itself (radians). */
  roll: number;
}

const ease = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};

/** How it looks this long after it went off, or null when there is nothing to see. */
export function blastAt(age: number): BlastLook | null {
  if (age < 0 || age >= BLAST.over) return null;
  const climb = 1 - Math.exp(-age / 4.5);
  return {
    flash: ease(age / 0.35) * Math.exp(-Math.max(0, age - 0.35) / 0.9),
    heat: 0.22 + 0.78 * Math.exp(-age / 11),
    up: 0.1 + 0.62 * climb + age * 0.0006,
    head: 0.1 + 0.25 * (1 - Math.exp(-age / 5)) + age * 0.0014,
    stem: 0.03 + 0.032 * climb,
    skirt: 0.08 + 0.42 * (1 - Math.exp(-age / 7)) + age * 0.002,
    ring: 0.1 + 0.34 * (1 - Math.exp(-age / 4)),
    solid: 1 - ease((age - BLAST.thins) / (BLAST.over - BLAST.thins)),
    ringSolid: ease((age - 1.2) / 1.5) * (1 - ease((age - 9) / 9)),
    roll: 5 * (1 - Math.exp(-age / 14)) + age * 0.05,
  };
}

export interface BlastSpot {
  /** Beside the arena's best view (radians): it stands next to what is worth seeing, not over it. */
  aside: number;
  /** How far off, how tall at its fullest, and how far over the ground outside it begins (m). */
  far: number;
  tall: number;
  lift: number;
  /** Its foot is lost in mist up to this part of its height: where far land would cut it off. */
  mist?: number;
  /** How much of the haze between lies over it, 1 when left out: less where all round it is red. */
  air?: number;
}

/** Where it stands from each arena, or null where walls close the sky off. The dome floats in space:
 * there it hangs beside the planet. */
export const ARENA_BLASTS: Record<ArenaId, BlastSpot | null> = {
  temple: { aside: 0.3, far: 3600, tall: 1500, lift: 0, mist: 0.6 },
  mesa: { aside: 0.3, far: 3600, tall: 1500, lift: 0 },
  dome: { aside: 0.42, far: 3600, tall: 1500, lift: -200 },
  // Down in the pit you see no horizon: it rises out of the lake, between its two best views.
  mine: { aside: 0.88, far: 330, tall: 190, lift: POOL.y, air: 0.1 },
  // Beside the fallen ring, never over the moon in it.
  ring: { aside: 0.45, far: 3600, tall: 1500, lift: 0 },
  throne: null,
};

/** The first one as soon as you look its way, or by `most`; the next once the sky has cleared (s). */
export const ARENA_TIMES = { first: 1.2, most: 20, next: BLAST.over + 14 };
/** You look its way when it is this near the middle of the picture (radians). */
export const ARENA_SEEN = 0.5;

/** Whether one goes off now in an arena: `since` is the age of the last one, null before the first. */
export function blastDue(
  t: number,
  since: number | null = null,
  { seen = false, locked = false } = {},
): boolean {
  const { first, most, next } = ARENA_TIMES;
  if (since === null) return t >= most || (t >= first && (seen || locked));
  // Locked blades wheel round to face it: the best moment there is.
  return since >= next + most || (since >= next && seen) || (since >= BLAST.over && locked);
}
