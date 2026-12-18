/**
 * The water city's look (2026-12-17, on Nova City and the lake behind Chinatown: "maybe without
 * lights and neons we could work on atmosphere better, now it looks tutti frutti", "monochrome
 * feel"; 2026-12-18: "Nova city to vintage bw as I thought", with mood boards of a foggy brutalist
 * city and a snowy road under amber lamps; docs/specs/drive-nova-city.md, "The look"). Three looks,
 * chosen in the menu's World tab:
 *
 * - Vintage (the default): black and white like an old print, silver grey from deep charcoal to
 *   paper, a faint warmth in the lights, a soft film grain; heavy grey fog so the towers stand as
 *   shapes in the haze; the ship's thrusters keep only a hint of their colour.
 * - Mist: near monochrome, one warm tone from deep sepia to amber, a breath of the original colour
 *   kept and the hottest lights (the ship's thrusters, a burning gate) in theirs; thick fog in the
 *   same tone.
 * - Neon: the colours as built (the warm towers, Chinatown's neon, the lake's orange glow).
 *
 * Both graded looks hold the bloom back so lights glow softly instead of blazing, and keep far fewer
 * rain streaks and flying motes. Pure: no three.js, no DOM.
 */

import type { WorldId } from './drive-design';

export type WaterLook = 'vintage' | 'mist' | 'neon';

export const WATER_LOOKS: { id: WaterLook; name: string }[] = [
  { id: 'vintage', name: 'Vintage' },
  { id: 'mist', name: 'Mist' },
  { id: 'neon', name: 'Neon' },
];

type Rgb = readonly [number, number, number];

/** One graded look: what the screen pass, the fog, the bloom and the weather do with it. */
export interface Grade {
  /** The grade's two ends: the deepest shadow and the brightest light. */
  SHADOW: Rgb;
  LIGHT: Rgb;
  /** How much of the original colour shows through the grade (0 pure monochrome). */
  KEEP: number;
  /** How much colour the hottest coloured lights (thrusters, a burning gate) keep (1 all of it). */
  HOT: number;
  /** The film grain's strength (0 none). */
  GRAIN: number;
  /** The fog over the water: its density (FogExp2) and colour, the grade's own mid tone. */
  FOG: number;
  FOG_COL: Rgb;
  /** The bloom's share kept, so lights glow in the haze rather than blaze. */
  BLOOM: number;
  /** The shares of the rain's streaks and the flying motes kept (2026-12-17: "reduce noise and
   * random stuff"). */
  RAIN: number;
  MOTES: number;
}

export const MIST: Grade = {
  SHADOW: [0.03, 0.018, 0.01],
  LIGHT: [0.9, 0.62, 0.34],
  KEEP: 0.1,
  HOT: 1,
  GRAIN: 0,
  FOG: 0.0062,
  FOG_COL: [0.2, 0.14, 0.085],
  BLOOM: 0.45,
  RAIN: 0.3,
  MOTES: 0.2,
};

export const VINTAGE: Grade = {
  SHADOW: [0.028, 0.026, 0.024],
  LIGHT: [0.88, 0.85, 0.79],
  KEEP: 0,
  HOT: 0.15,
  GRAIN: 0.05,
  FOG: 0.0078,
  FOG_COL: [0.17, 0.165, 0.155],
  BLOOM: 0.4,
  RAIN: 0.25,
  MOTES: 0.15,
};

/** The grade a look puts on the screen, or null (Neon: as built). */
export function gradeOf(look: WaterLook): Grade | null {
  return look === 'vintage' ? VINTAGE : look === 'mist' ? MIST : null;
}

/**
 * How far into the graded look the picture is (0 as built, 1 full): all of Nova City and all of
 * Chinatown Run, its street and the lake behind it (2026-12-17, on Chinatown's street: "reduce noise
 * and random stuff"). Other worlds never, and never in Neon.
 */
export function mistLevel(look: WaterLook, world: WorldId): number {
  return gradeOf(look) && (world === 'nova' || world === 'chinatown') ? 1 : 0;
}

export function isWaterLook(x: unknown): x is WaterLook {
  return WATER_LOOKS.some((l) => l.id === x);
}
