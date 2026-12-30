/**
 * The old cosmonauts of the robo-communists (docs/specs/drive-army-coats.md). Asked 2026-12-29: "Russian
 * communist cosmonauts with the glass dome on their heads and the suits. Very old school vibes." Three of
 * them, for the abandoned space station: heavy canvas from around 1960, each bleached its own way.
 */

import type { ArmyWear } from '@/components/mothership/army-coats';
import type { RobotChoice } from '@/components/mothership/rebel-robot';
import type { Recipe } from '@/components/robots/head';
import type { Tone } from '@/components/robots/kit';

const tone = (plate: string, second: string): Tone => ({
  plate,
  second,
  dark: '#2a1f19',
  trim: '#8a7f73',
  pad: '#2a1d16',
  light: '#ff5a12',
  painted: true,
});

const suit = (
  head: Pick<Recipe, 'skull' | 'face' | 'ears' | 'tone'>,
  cloth: RobotChoice['cloth'],
  dye?: ArmyWear['dye'],
): RobotChoice => ({
  head: { ...head, neck: 'bellows', covered: true },
  army: { kind: 'cosmonaut', dye },
  cut: 'space',
  cloth,
  discs: false,
  dome: true,
  pack: 'air',
  star: 'back',
});

export const COSMONAUTS = {
  /** The first one up, in the orange they look for on the ground. */
  first: suit(
    { skull: 'block', face: 'lone', ears: 'dome', tone: tone('#c8b894', '#8a3a26') },
    'signal',
  ),
  /** The one who went outside. */
  walker: suit(
    { skull: 'bell', face: 'glass', ears: 'pebble', tone: tone('#7a3328', '#3c2b24') },
    'canvas',
    { base: '#a39d80', worn: '#d8d0ae', deep: '#4a4433', folds: 1 },
  ),
  /** The engineer, who stayed. */
  engineer: suit(
    { skull: 'crate', face: 'lone', ears: 'cushion', tone: tone('#a5772c', '#4a3a2c') },
    'fieldgrey',
    { base: '#5d6150', worn: '#9a9c84', deep: '#25281d', folds: 1 },
  ),
} satisfies Record<string, RobotChoice>;
