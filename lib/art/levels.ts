/**
 * Power levels for the arena's enemies (asked 2026-12-17: "level 1, 2, 3 ... a system of power").
 *
 * Two kinds of enemy:
 * - **Fixed**: who they are is their level. A goblin grunt is level 1, the goblin brute 2, the
 *   goblin fire mage 3. The same holds for the cactus brawlers.
 * - **Transforming**: robots and lizardmen come at level 1, 2 or 3 and change as they rise: more
 *   armour (shoulder plates, then body plates and a helmet), a fire-forged weapon, a bigger body.
 *
 * Every level is tougher: more health, harder hits, a better guard. Later waves bring higher levels.
 */

export type Level = 1 | 2 | 3;

export interface LevelScale {
  /** Health multiplier. */
  hp: number;
  /** Damage multiplier. */
  power: number;
  /** Added to how often the AI blocks or dodges a wind-up (0..1). */
  guard: number;
  /** Body size multiplier, for transforming kinds only. */
  size: number;
}

export const LEVELS: Record<Level, LevelScale> = {
  1: { hp: 1, power: 1, guard: 0, size: 1 },
  2: { hp: 1.5, power: 1.25, guard: 0.12, size: 1.08 },
  3: { hp: 2.1, power: 1.5, guard: 0.25, size: 1.16 },
};

/** Kinds whose level is who they are ('creature:murk' is the goblin fire mage). */
export const FIXED_LEVEL: Record<string, Level> = {
  'creature:skiv': 1,
  'creature:grenna': 2,
  'creature:murk': 3,
  'cactus:burr': 1,
  'cactus:thorn': 2,
  'cactus:sol': 3,
};

/** Kinds that transform as they level up. */
export const TRANSFORMING = [
  'robot:rusk',
  'robot:brute',
  'creature:sarrak',
  'creature:vyss',
  'creature:kesh',
] as const;

export const transforms = (key: string) => (TRANSFORMING as readonly string[]).includes(key);

/**
 * The level a transforming kind comes at in wave n (from 1); i is its place in the wave, so a wave
 * can mix levels. Waves 1–2 are all level 1; level 2 starts showing from wave 3, level 3 from wave
 * 7, and from wave 11 every one is level 3.
 */
export function transformLevel(wave: number, i: number): Level {
  const k = Math.floor((wave + (i % 2)) / 4);
  return Math.max(1, Math.min(3, 1 + k)) as Level;
}

/** An enemy kind's level in wave n at place i. Unknown kinds are level 1. */
export function levelOf(key: string, wave = 1, i = 0): Level {
  if (transforms(key)) return transformLevel(wave, i);
  return FIXED_LEVEL[key] ?? 1;
}

const ROMAN: Record<Level, string> = { 1: 'I', 2: 'II', 3: 'III' };

/** A level as it is written in the ring: I, II, III. */
export const levelName = (l: Level) => ROMAN[l];
