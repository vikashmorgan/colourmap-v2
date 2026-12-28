/**
 * The Dust Riders (docs/specs/drive-biker-gangs.md): who rides with them, what they wear and on which
 * bike. "Black on black is not as cool … the old rusted paint vibes" (2026-12-27): so the leather is
 * black and every robot under it has its own old paint. Change somebody here and it changes wherever
 * they ride or stand.
 */

import type { BikerWear } from '@/components/mothership/biker-jackets';
import type { Part } from '@/components/mothership/rebel-cast';
import type { RobotChoice } from '@/components/mothership/rebel-robot';
import type { Recipe } from '@/components/robots/head';
import type { Tone } from '@/components/robots/kit';

export interface Biker extends Part {
  /** How big, next to the others. */
  size: number;
  /** The hover bike they ride. */
  bike: 'bagger' | 'chopper' | 'bobber' | 'cruiser' | 'nomad' | 'vintage';
}

const paint = (plate: string, second: string, light: string): Tone => ({
  plate,
  second,
  dark: '#2a1f19',
  trim: '#8a7f73',
  pad: '#2a1d16',
  light,
  painted: true,
});
const rider = (
  bike: Biker['bike'],
  biker: Omit<BikerWear, 'sign'>,
  head: Omit<Recipe, 'neck'>,
  rest: RobotChoice,
  size: number,
  late: number,
): Biker => ({
  kind: 'robot-plain',
  bike,
  choice: {
    head: { ...head, neck: 'bellows' },
    biker: { ...biker, sign: true },
    cut: 'biker',
    cloth: 'leather',
    hands: 'two paints',
    discs: false,
    ...rest,
  },
  manner: { sway: 1.3, arms: 1.1, late },
  size,
});

/** The leader first. */
export const DUST_RIDERS_GANG: Biker[] = [
  rider(
    'bagger',
    { kind: 'road', rolled: true },
    { skull: 'block', face: 'lone', ears: 'dome', tone: paint('#8c5338', '#43332b', '#ffb040') },
    { body: 'shield' },
    1.07,
    0,
  ),
  rider(
    'chopper',
    { kind: 'gilet' },
    { skull: 'hound', face: 'lone', ears: 'cups', tone: paint('#b07a28', '#3c5058', '#ff5a12') },
    { body: 'shield', cloth: 'jeans' },
    1,
    3.1,
  ),
  rider(
    'cruiser',
    { kind: 'racer' },
    { skull: 'bell', face: 'glass', ears: 'pebble', tone: paint('#c8b894', '#7d523c', '#ff5a12') },
    { body: 'pistons' },
    0.98,
    6.4,
  ),
  rider(
    'bobber',
    { kind: 'cutoff' },
    { skull: 'bulldog', face: 'slot', ears: 'drum', tone: paint('#75443a', '#b5a27e', '#ffb040') },
    { body: 'shield' },
    1.08,
    1.7,
  ),
  rider(
    'vintage',
    { kind: 'denim', rolled: true },
    { skull: 'hammer', face: 'lone', ears: 'shell', tone: paint('#6d8f8a', '#94663f', '#ff5a12') },
    { body: 'grille' },
    0.97,
    4.6,
  ),
  rider(
    'nomad',
    { kind: 'studded' },
    {
      skull: 'anvil',
      face: 'glass',
      ears: 'speaker',
      jaw: 'muzzle',
      tone: paint('#77775a', '#865a3f', '#ffb040'),
    },
    { body: 'shield', cloth: 'jeans' },
    1.1,
    8.3,
  ),
];
