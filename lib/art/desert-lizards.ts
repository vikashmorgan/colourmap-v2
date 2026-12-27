/**
 * The lizard men who ambush you after the crash (docs/specs/drive-desert-lizards.md): who there is.
 */

export type DesertLizard = 'bare' | 'scarf' | 'cape' | 'shawl' | 'chief';

/** The four who come out of the sand, and the one they answer to. */
export const DESERT_LIZARDS: DesertLizard[] = ['bare', 'scarf', 'cape', 'shawl', 'chief'];

/** Their dyes: madder and earth, faded by the sun. */
export const BONE_TONES = {
  burgundy: '#4a1518',
  wine: '#2c1013',
  ochre: '#7d5426',
  sand: '#94744d',
  brown: '#33231a',
  linen: '#8c7a60',
} as const;
