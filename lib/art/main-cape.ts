/**
 * What your robot wears over its shoulders in the game (docs/specs/drive-mothership.md, "Its cape"). Asked 2026-12-27: "add the ability to wear different capes that work well with the movement".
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

/** The cape among whatever is on its back: bottles and packs are none. */
export const parseMainCape = (back: unknown): MainCape =>
  MAIN_CAPES.find((c) => c === back) ?? 'none';

export const nextCape = (cape: MainCape): MainCape =>
  MAIN_CAPES[(MAIN_CAPES.indexOf(cape) + 1) % MAIN_CAPES.length];

/** Only your robot has capes: the others wear their own coats and bottles. */
export const wearsCapes = (who: MainCharacter) => who === 'yellow';
