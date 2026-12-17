/**
 * The water city's look (2026-12-17, on Nova City and the lake behind Chinatown: "maybe without
 * lights and neons we could work on atmosphere better, now it looks tutti frutti", "monochrome
 * feel"; docs/specs/drive-nova-city.md, "The look"). Two looks, chosen in the menu's World tab:
 *
 * - Mist (the default): near monochrome, one warm tone from deep sepia to amber, a breath of the
 *   original colour kept and the hottest lights (the ship's thrusters, a burning gate) in theirs;
 *   thick fog in the same tone; the bloom held back so the lights glow softly instead of blazing;
 *   far fewer rain streaks and flying motes.
 * - Neon: the colours as built (the warm towers, Chinatown's neon, the lake's orange glow).
 *
 * Pure: no three.js, no DOM.
 */

import type { WorldId } from './drive-design';

export type WaterLook = 'mist' | 'neon';

export const WATER_LOOKS: { id: WaterLook; name: string }[] = [
  { id: 'mist', name: 'Mist' },
  { id: 'neon', name: 'Neon' },
];

export const MIST = {
  /** The grade's two ends: the deepest shadow (dark sepia ink) and the brightest light (warm amber). */
  SHADOW: [0.03, 0.018, 0.01] as const,
  LIGHT: [0.9, 0.62, 0.34] as const,
  /** How much of the original colour shows through the grade (0 pure monochrome). */
  KEEP: 0.1,
  /** The fog over the water: its density (FogExp2) and colour, the grade's own mid tone. */
  FOG: 0.0062,
  FOG_COL: [0.2, 0.14, 0.085] as const,
  /** The bloom's share kept, so lights glow in the haze rather than blaze. */
  BLOOM: 0.45,
  /** The shares of the rain's streaks and the flying motes kept (2026-12-17: "reduce noise and
   * random stuff"). */
  RAIN: 0.3,
  MOTES: 0.2,
} as const;

/**
 * How far into the mist the picture is (0 as built, 1 full mist): all of Nova City and all of
 * Chinatown Run, its street and the lake behind it (2026-12-17, on Chinatown's street: "reduce noise
 * and random stuff"). Other worlds never.
 */
export function mistLevel(look: WaterLook, world: WorldId): number {
  return look === 'mist' && (world === 'nova' || world === 'chinatown') ? 1 : 0;
}

export function isWaterLook(x: unknown): x is WaterLook {
  return WATER_LOOKS.some((l) => l.id === x);
}
