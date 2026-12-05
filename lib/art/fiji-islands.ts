/**
 * Drive: Fiji's islands (docs/specs/drive-fiji.md, step 2, "Above the ocean"). Small sandy
 * islands with palms out on the sea beside the road: one may stand in each 420 m of the lap, on
 * either side, from 50 to 420 m out. The same slot always gives the same island, so the view can
 * ask for any stretch. None ever stands under the road or its rails: an island whose sand would
 * come within CLEAR m of the deck anywhere along its stretch is dropped.
 */

import { pointAt, type Track } from './track';

/** One island: where it stands (s along the road, its centre x, y in the game plane), its sand's
 * radius (m), its hill's height (m), how many palms, and its seed for the view's details. */
export interface Island {
  s: number;
  x: number;
  y: number;
  r: number;
  peak: number;
  palms: number;
  seed: number;
}

/** One slot every EVERY m; the share of slots holding an island; how far out (m, from the deck's
 * edge to the sand), how big (m), and the least gap from the sand to the deck (m). */
export const ISLES = {
  EVERY: 420,
  KEEP: 0.7,
  MIN_OUT: 50,
  MAX_OUT: 420,
  MIN_R: 16,
  MAX_R: 75,
  CLEAR: 24,
  /** The deck beyond the road's edge (its rails, fiji-view's FIJI_DECK.OUT, and a margin). */
  DECK: 2,
};

/** A steady pseudo-random number in [0, 1) for slot k and channel c. */
export function isleHash(k: number, c: number): number {
  const v = Math.sin(k * 127.1 + c * 311.7 + 0.5) * 43758.5453;
  return v - Math.floor(v);
}

/** The nearest the road's deck comes to (x, y) over [s0, s1], in m (from its edge, so negative
 * means on it). */
export function deckGap(track: Track, x: number, y: number, s0: number, s1: number): number {
  let best = Number.POSITIVE_INFINITY;
  for (let s = Math.max(0, s0); s <= s1; s += 6) {
    const p = pointAt(track, s, 0);
    const d = Math.hypot(p.x - x, p.y - y) - track.def.half(s) - ISLES.DECK;
    if (d < best) best = d;
  }
  return best;
}

/** Each track's islands, slot by slot, once worked out (the view asks every frame). */
const memo = new WeakMap<Track, Map<number, Island | null>>();

/** The island in slot k, if one stands there. */
export function islandIn(track: Track, k: number): Island | null {
  let m = memo.get(track);
  if (!m) {
    m = new Map();
    memo.set(track, m);
  }
  const known = m.get(k);
  if (known !== undefined) return known;
  const isle = placeIsland(track, k);
  m.set(k, isle);
  return isle;
}

function placeIsland(track: Track, k: number): Island | null {
  if (k < 0 || isleHash(k, 0) > ISLES.KEEP) return null;
  const s = (k + 0.2 + 0.6 * isleHash(k, 1)) * ISLES.EVERY;
  const side = isleHash(k, 2) < 0.5 ? 1 : -1;
  const r = ISLES.MIN_R + (ISLES.MAX_R - ISLES.MIN_R) * isleHash(k, 3) ** 1.6;
  const out = ISLES.MIN_OUT + (ISLES.MAX_OUT - ISLES.MIN_OUT) * isleHash(k, 4);
  const u = side * (track.def.half(s) + ISLES.DECK + out + r);
  const c = pointAt(track, s, u);
  // The road bends: check every stretch of it that could come near.
  const reach = Math.abs(u) + r + 200;
  if (deckGap(track, c.x, c.y, s - reach, s + reach) < r + ISLES.CLEAR) return null;
  return {
    s,
    x: c.x,
    y: c.y,
    r,
    peak: 2 + r * 0.12 * (0.4 + isleHash(k, 5)),
    palms: Math.round(2 + (r / ISLES.MAX_R) * 9 * (0.5 + 0.5 * isleHash(k, 6))),
    seed: k,
  };
}

/** The islands whose s falls in [s0, s1), in order. */
export function islandsBetween(track: Track, s0: number, s1: number): Island[] {
  const out: Island[] = [];
  for (let k = Math.floor(s0 / ISLES.EVERY); k * ISLES.EVERY < s1; k++) {
    const isle = islandIn(track, k);
    if (isle && isle.s >= s0 && isle.s < s1) out.push(isle);
  }
  return out;
}
