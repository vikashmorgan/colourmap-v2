/**
 * The lamps of the towns on Mars beat, each side to a rhythm of its own (asked 2026-12-26: the wall
 * is the Rebels' too). One place for it, so every Rebel place burns to the same beat.
 */

/** The slowest breath there is on Mars (s): what both sides once beat to (lib/art/mars-breath.ts). */
const SHARED = 6.25;

/**
 * How strongly a town's lamps burn at a moment, about 1: the Rebels' slow and uneven, like an old
 * engine's, the Pirates' fast and hard. `one` (0 to 1) brings both back to the breath they shared.
 */
export function townBeat(side: 'rebel' | 'pirate', t: number, one = 0): number {
  const own =
    side === 'rebel'
      ? 0.95 + 0.07 * Math.sin(t * 0.83) + 0.05 * Math.sin(t * 2.17 + 1) * Math.sin(t * 0.31)
      : 0.82 + 0.34 * Math.exp(-((t * 1.15) % 1) * 5);
  const shared = 0.92 + 0.16 * (0.5 + 0.5 * Math.sin((t / SHARED) * Math.PI * 2));
  return own + (shared - own) * one;
}
