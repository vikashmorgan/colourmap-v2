/**
 * The blue aliens who live in the game (docs/specs/drive-blue-aliens.md): each a face, what grows on
 * it, and a kind of hand. The numbers are the ones he was shown them by.
 */

import type * as THREE from 'three';
import type { Solid } from '@/components/dali/solids';
import { type AlienHold, alienForearm, alienHand, type PawKind, type Tone } from './arm';
import { type Face, face } from './face';
import { Clay } from './flesh';
import { antennas, ears, fins, pineapple, quiff, roots, veil } from './hair';
import { type Shades, wearShades } from './shades';

interface Look {
  /** Which of the drawn heads it is. */
  nr: number;
  face: Face;
  paw: PawKind;
  fin?: Tone['fin'];
  hair: (c: Clay, f: Solid) => void;
}
const pair = (az: number, el: number, high: number, out: number) =>
  [1, -1].map((s) => ({ az: az * s, el, high, out }));

export const ALIENS = {
  /** Blue; big leaves combed back, blue to violet. */
  quiff: {
    nr: 44,
    face: {
      mood: 'smirk',
      skin: '#2f6fc0',
      deep: '#16387e',
      pale: '#92bce8',
      iris: '#ffb42a',
      skull: [0.086, 0.082],
      eye: { r: 0.0276, up: 0.64 },
    },
    paw: 'long',
    hair: (c, f) => quiff(c, f, ['#17357e', '#7a5cc8', '#a99be6']),
  },
  /** Blue-green; fins for ears with a gold ring through each, two short antennas. */
  finring: {
    nr: 55,
    face: {
      mood: 'grin',
      skin: '#2a94a4',
      deep: '#0f4c68',
      pale: '#a0dcd6',
      iris: '#ffb42a',
      skull: [0.09, 0.079],
      spots: 0.6,
      scales: 0.8,
    },
    paw: 'webbed',
    fin: ['#1f7a90', '#4a70b8', '#9a80d0'],
    hair: (c, f) => {
      fins(c, ['#1f7a90', '#4a70b8', '#9a80d0'], 1);
      antennas(c, f, pair(0.5, 1, 0.09, 0.03), ['#2a94a4', '#1a5a88'], { colour: '#7a6ad0' });
    },
  },
  /** Red; veils that flow back. */
  veil: {
    nr: 49,
    face: {
      mood: 'smile',
      skin: '#c8443c',
      deep: '#701a2a',
      pale: '#f0a890',
      iris: '#4ac0c8',
      skull: [0.086, 0.077],
      scales: 0.6,
    },
    paw: 'curl',
    hair: (c, f) => veil(c, f, ['#b83a38', '#e8743a', '#f8c878']),
  },
  /** Light blue; two antennas, soft dog ears with a gold ring in each. */
  twin: {
    nr: 51,
    face: {
      mood: 'smile',
      skin: '#4aa0d4',
      deep: '#1f5aa4',
      pale: '#b0dcea',
      iris: '#ffb42a',
      skull: [0.09, 0.079],
      eye: { x: 0.044, r: 0.0295 },
    },
    paw: 'pads',
    hair: (c, f) => {
      antennas(c, f, pair(0.62, 0.98, 0.13, 0.05), ['#4aa0d4', '#2a5fae'], { colour: '#8a7ae0' });
      ears(c, 'dog', ['#4aa0d4', '#1f5aa4', '#a86a9c'], 1);
    },
  },
  /** Blue; the tuft of a pineapple, blue to purple. */
  pine: {
    nr: 50,
    face: {
      mood: 'grin',
      skin: '#4a6ad0',
      deep: '#24348a',
      pale: '#a8bcf0',
      iris: '#ffb42a',
      skull: [0.088, 0.08],
    },
    paw: 'strong',
    hair: (c, f) => pineapple(c, f, ['#2a3c9c', '#8a62d0', '#b8a8f0']),
  },
  /** Red; long roots like dreadlocks. */
  roots: {
    nr: 48,
    face: {
      mood: 'calm',
      skin: '#c0503a',
      deep: '#6a1f1e',
      pale: '#eeb090',
      iris: '#ffc83a',
      skull: [0.09, 0.079],
      eye: { up: 0.74 },
      dots: {
        at: [
          [0.72, -0.72, 0.0034],
          [0.54, -0.82, 0.0029],
        ],
        colour: '#ffe0b0',
      },
    },
    paw: 'long',
    hair: (c, f) => roots(c, f, ['#7a2620', '#e8a04a']),
  },
  /** Violet; one big eye, three antennas with lamps, fins for ears. */
  trio: {
    nr: 52,
    face: {
      mood: 'laugh',
      skin: '#6a62cc',
      deep: '#352c86',
      pale: '#c0b8f2',
      iris: '#5ad0d8',
      skull: [0.09, 0.079],
      lone: true,
      eye: { up: 0.7, low: 0.64, pupil: 0.56 },
    },
    paw: 'pads',
    hair: (c, f) => {
      const [a, b] = pair(0.95, 0.86, 0.1, 0.055);
      antennas(c, f, [a, { az: 0, el: 1.2, high: 0.15, out: 0 }, b], ['#6a62cc', '#4a3ca4'], {
        colour: '#ffc266',
        lamp: true,
      });
      fins(c, ['#5a50b8', '#9a70c0', '#e0a0b0']);
    },
  },
  /** Blue; long ears that stand out, two gold rings in each. */
  goblin: {
    nr: 53,
    face: {
      mood: 'smirk',
      skin: '#2f74c4',
      deep: '#143a86',
      pale: '#92c0e8',
      iris: '#ffb42a',
      skull: [0.09, 0.084],
      eye: { up: 0.66 },
      spots: 0.55,
      scales: 0.9,
    },
    paw: 'strong',
    hair: (c) => ears(c, 'goblin', ['#2f74c4', '#143a86', '#8a5a9c'], 2),
  },
} as const satisfies Record<string, Look>;
export type AlienName = keyof typeof ALIENS;
export const ALIEN_NAMES = Object.keys(ALIENS) as AlienName[];

const toneOf = ({ face: { skin, deep, pale, spots }, fin }: Look): Tone => ({
  skin,
  deep,
  pale,
  spots,
  fin,
});

/** A head with its neck: the eyes a little over 0, ahead +z, about 0.2 m high without its hair. */
export function alienHead(who: AlienName, fine = 1, shades?: Shades): THREE.BufferGeometry {
  const look: Look = ALIENS[who];
  const c = new Clay(fine);
  const skull = face(c, look.face);
  look.hair(c, skull);
  if (shades) wearShades(c, skull, look.face, shades);
  return c.done();
}
/** Its arm on this side, in two pieces: see arm.ts for how they lie. */
export const alienArm = (
  who: AlienName,
  side: 1 | -1,
  long: number,
  hold: AlienHold,
  fine = 1,
  size = 1.2,
) => {
  const look: Look = ALIENS[who];
  const tone = toneOf(look);
  return {
    forearm: alienForearm(look.paw, side, long, tone, fine, size),
    hand: alienHand(look.paw, side, hold, tone, fine, size),
  };
};
