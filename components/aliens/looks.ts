/**
 * The blue aliens who live in the game (docs/specs/drive-blue-aliens.md): each a face, what grows on
 * it, and a kind of hand. The numbers are the ones he was shown them by.
 */

import * as THREE from 'three';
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
  /** `dye` turns colours drawn for its own skin into those of the skin it has. */
  hair: (c: Clay, f: Solid, dye: Dye) => void;
}
type Dye = <T extends string[]>(...own: T) => T;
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
    hair: (c, f, dye) => quiff(c, f, dye('#17357e', '#7a5cc8', '#a99be6')),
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
    hair: (c, f, dye) => {
      fins(c, dye('#1f7a90', '#4a70b8', '#9a80d0'), 1);
      antennas(c, f, pair(0.5, 1, 0.09, 0.03), dye('#2a94a4', '#1a5a88'), {
        colour: dye('#7a6ad0')[0],
      });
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
    hair: (c, f, dye) => veil(c, f, dye('#b83a38', '#e8743a', '#f8c878')),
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
    hair: (c, f, dye) => {
      antennas(c, f, pair(0.62, 0.98, 0.13, 0.05), dye('#4aa0d4', '#2a5fae'), {
        colour: dye('#8a7ae0')[0],
      });
      ears(c, 'dog', dye('#4aa0d4', '#1f5aa4', '#a86a9c'), 1);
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
    hair: (c, f, dye) => pineapple(c, f, dye('#2a3c9c', '#8a62d0', '#b8a8f0')),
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
    hair: (c, f, dye) => roots(c, f, dye('#7a2620', '#e8a04a')),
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
    hair: (c, f, dye) => {
      const [a, b] = pair(0.95, 0.86, 0.1, 0.055);
      antennas(c, f, [a, { az: 0, el: 1.2, high: 0.15, out: 0 }, b], dye('#6a62cc', '#4a3ca4'), {
        colour: '#ffc266',
        lamp: true,
      });
      fins(c, dye('#5a50b8', '#9a70c0', '#e0a0b0'));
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
    hair: (c, _f, dye) => ears(c, 'goblin', dye('#2f74c4', '#143a86', '#8a5a9c'), 2),
  },
  // The four who cook on the neon street (docs/specs/drive-street-food.md).
  /** Blue-green; one big eye, veils that flow back, blue to violet. */
  ladle: {
    nr: 56,
    face: {
      mood: 'laugh',
      skin: '#2f9cb4',
      deep: '#14506e',
      pale: '#a8e0e0',
      iris: '#ffb42a',
      skull: [0.09, 0.08],
      lone: true,
      eye: { up: 0.7, low: 0.64, pupil: 0.56 },
    },
    paw: 'curl',
    hair: (c, f) => veil(c, f, ['#1f6f9a', '#5a62c4', '#a99be6']),
  },
  /** Violet; long roots, a gold ring in each dog ear. */
  brine: {
    nr: 57,
    face: {
      mood: 'grin',
      skin: '#7a5cc8',
      deep: '#3a2a86',
      pale: '#cbbcf2',
      iris: '#ffc83a',
      skull: [0.092, 0.084],
      spots: 0.5,
    },
    paw: 'strong',
    hair: (c, f) => {
      roots(c, f, ['#3a2f9a', '#b08ae0'], 36);
      ears(c, 'dog', ['#7a5cc8', '#3a2a86', '#c080b0'], 1);
    },
  },
  /** Deep blue; three antennas and fins for ears. */
  whisk: {
    nr: 58,
    face: {
      mood: 'smile',
      skin: '#3a62d4',
      deep: '#1a2c84',
      pale: '#a4bcf4',
      iris: '#ffb42a',
      skull: [0.088, 0.078],
      scales: 0.7,
    },
    paw: 'webbed',
    fin: ['#2a4ab8', '#6a62cc', '#a99be6'],
    hair: (c, f) => {
      const [a, b] = pair(0.8, 0.95, 0.1, 0.045);
      antennas(c, f, [a, { az: 0, el: 1.2, high: 0.12, out: 0 }, b], ['#3a62d4', '#1a2c84'], {
        colour: '#9a80e0',
      });
      fins(c, ['#2a4ab8', '#6a62cc', '#a99be6']);
    },
  },
  /** Light violet-blue; leaves combed back, and long ears with two gold rings. */
  smoke: {
    nr: 59,
    face: {
      mood: 'smirk',
      skin: '#5a86c8',
      deep: '#2a3f7e',
      pale: '#bcd4f0',
      iris: '#ffc83a',
      skull: [0.092, 0.086],
      spots: 0.6,
    },
    paw: 'pads',
    hair: (c, f) => {
      quiff(c, f, ['#2a3f8e', '#5a86c8', '#b8c8f0']);
      ears(c, 'goblin', ['#5a86c8', '#2a3f7e', '#8a6ab0'], 2);
    },
  },
} as const satisfies Record<string, Look>;
export type AlienName = keyof typeof ALIENS;
export const ALIEN_NAMES = Object.keys(ALIENS) as AlienName[];

/** The skins to choose from, each first worn by one of them. */
export const SKINS = {
  deep: ALIENS.quiff.face,
  sea: ALIENS.finring.face,
  sky: ALIENS.twin.face,
  royal: ALIENS.pine.face,
  violet: ALIENS.trio.face,
  red: ALIENS.veil.face,
  brick: ALIENS.roots.face,
} as const satisfies Record<string, Pick<Face, 'skin' | 'deep' | 'pale'>>;
export type SkinName = keyof typeof SKINS;

const hueOf = (hex: string) => new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 });
/** How far a colour of its hair may lie from its skin once that is another: never as far as green. */
const APART = 36 / 360;

/** One of them, in its own skin or another's: what grows on it goes the same way round from the new
 * skin as it did from its own ("in the color of their flesh, not green"). */
function wearing(who: AlienName, skin?: SkinName): { look: Look; dye: Dye } {
  const look: Look = ALIENS[who];
  const other = skin && SKINS[skin];
  if (!other || other.skin === look.face.skin) return { look, dye: (...own) => own };
  const { skin: tint, deep, pale } = other;
  const [from, to] = [hueOf(look.face.skin).h, hueOf(tint).h];
  const dye: Dye = <T extends string[]>(...own: T) =>
    own.map((hex) => {
      const { h, s, l } = hueOf(hex);
      const off = ((h - from + 1.5) % 1) - 0.5;
      const hue = (to + THREE.MathUtils.clamp(off, -APART / 3, APART) + 1) % 1;
      return `#${new THREE.Color().setHSL(hue, s, l).getHexString()}`;
    }) as T;
  return {
    look: {
      ...look,
      face: { ...look.face, skin: tint, deep, pale },
      fin: look.fin && dye(...look.fin),
    },
    dye,
  };
}
/** The colours of one of them, in its own skin or another's. */
export const alienColours = (who: AlienName, skin?: SkinName) => wearing(who, skin).look.face;

const toneOf = ({ face: { skin, deep, pale, spots }, fin }: Look): Tone => ({
  skin,
  deep,
  pale,
  spots,
  fin,
});

/** A head with its neck: the eyes a little over 0, ahead +z, about 0.2 m high without its hair. */
export function alienHead(
  who: AlienName,
  fine = 1,
  shades?: Shades,
  skin?: SkinName,
): THREE.BufferGeometry {
  const { look, dye } = wearing(who, skin);
  const c = new Clay(fine);
  const skull = face(c, look.face);
  look.hair(c, skull, dye);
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
  skin?: SkinName,
) => {
  const { look } = wearing(who, skin);
  const tone = toneOf(look);
  return {
    forearm: alienForearm(look.paw, side, long, tone, fine, size),
    hand: alienHand(look.paw, side, hold, tone, fine, size),
  };
};
