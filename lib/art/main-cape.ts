/**
 * What the yellow robot wears over his shoulders in the game (docs/specs/drive-mothership.md, "His
 * cape"). Asked 2026-12-27: "add the ability to wear different capes that work well with the movement".
 * The cuts are CAPES in components/robots/cape.ts.
 */

import type { MainCharacter } from '@/lib/art/main-character';

export const MAIN_CAPES = [
  'none',
  'cape',
  'halfcape',
  'sidecape',
  'splitcape',
  'torncape',
  'greatcape',
  'hoodcape',
  'stripedcape',
] as const;
export type MainCape = (typeof MAIN_CAPES)[number];

export const CAPE_NAMES: Record<MainCape, string> = {
  none: 'none',
  cape: 'long',
  halfcape: 'short',
  sidecape: 'one shoulder',
  splitcape: 'two tails',
  torncape: 'torn',
  greatcape: 'great',
  hoodcape: 'with a hood',
  stripedcape: 'striped',
};

export const MAIN_CAPE_KEY = 'drive.space.cape';

export const parseMainCape = (raw: unknown): MainCape =>
  MAIN_CAPES.find((c) => c === raw) ?? 'none';

export const nextCape = (cape: MainCape): MainCape =>
  MAIN_CAPES[(MAIN_CAPES.indexOf(cape) + 1) % MAIN_CAPES.length];

/** Only the yellow robot has capes: the others wear their own coats and bottles. */
export const wearsCapes = (who: MainCharacter) => who === 'yellow';
