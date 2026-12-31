/**
 * The neon street of the main city (docs/specs/drive-neon-street.md): one street at walking size, at
 * the foot of the great towers you fly between. Pure: where it lies, its houses and its signs.
 * z runs along the street, toward the Twist; x runs across it, the Setback tower on the +x side.
 */

import { GAS, type Gas, SIGNS, type SignName } from './neon-signs';

/** Where its middle lies in the city (lib/art/mars-city.ts): a street of its grid. */
export const NEON_STREET = { x: 1720, z: 40 };
/** Half its width between the fronts, its two ends, and the tower's foot. */
export const HALF_WAY = 9;
export const ENDS = [-112, 152] as const;
export const TOWER_FOOT = 35;
/** The court between two houses, at whose end the stairs go down to the cellar. */
export const COURT = { z0: -7, z1: 7 };

/**
 * `brick`: the old city, dark brick with arched windows and iron stairs. `copper`: tall panels and
 * fins. `drum`: a round front with bands of window. `sixties`: low, glass, under a roof like a wing.
 */
export type FrontKind = 'brick' | 'copper' | 'drum' | 'sixties';
export interface Front {
  /** -1 is the west side, 1 the tower's side. */
  side: -1 | 1;
  z0: number;
  z1: number;
  h: number;
  kind: FrontKind;
  /** Its wall, and its second colour. */
  tone: string;
  trim: string;
  /** The line of neon along its canopy. */
  line?: Gas;
  /** The mafia restaurant is on its ground floor (docs/specs/drive-mafia-restaurant.md). */
  restaurant?: boolean;
  /** Aliens cook on its ground floor, open to the street (docs/specs/drive-street-food.md). */
  food?: FoodKind;
}
/** Two restaurants and two delicatessens. */
export type FoodKind = 'kitchen' | 'diner' | 'jars' | 'smokehouse';
const BRICK = ['#5a2a1e', '#4a2620', '#6a3424', '#432a24'];
const COPPER = ['#8a5636', '#6e4630', '#9a6a48'];
const CREAM = '#cdb893';
const TEAL = '#4f7f76';
const WALNUT = '#5c3520';

const row = (
  side: -1 | 1,
  from: number,
  list: readonly [number, number, FrontKind, string, string, Gas?, ('restaurant' | FoodKind)?][],
): Front[] => {
  let z = from;
  return list.map(([w, h, kind, tone, trim, line, on]) => {
    const f: Front = { side, z0: z, z1: z + w, h, kind, tone, trim, line };
    if (on === 'restaurant') f.restaurant = true;
    else f.food = on;
    z += w;
    return f;
  });
};

export const FRONTS: readonly Front[] = [
  ...row(1, ENDS[0], [
    [30, 38, 'copper', COPPER[1], '#c08a58', 'ember'],
    [28, 25, 'brick', BRICK[1], WALNUT],
    [26, 10.5, 'sixties', CREAM, TEAL, 'ember'],
    [21, 30, 'brick', BRICK[0], TEAL, 'jade', 'jars'],
  ]),
  ...row(1, COURT.z1, [
    [20, 33, 'drum', WALNUT, CREAM, 'jade'],
    [27, 42, 'copper', COPPER[0], '#c99a66', 'rose'],
    [24, 11.5, 'sixties', TEAL, CREAM, 'jade'],
    [32, 27, 'brick', BRICK[2], WALNUT, undefined, 'restaurant'],
    [42, 44, 'copper', COPPER[2], '#c08a58', 'ember'],
  ]),
  ...row(-1, ENDS[0], [
    [28, 29, 'brick', BRICK[3], WALNUT],
    [24, 36, 'drum', '#6a4a34', CREAM, 'rose'],
    [26, 40, 'copper', COPPER[2], '#c99a66', 'amber'],
    [24, 27, 'brick', BRICK[2], '#b5472e', 'ember', 'kitchen'],
    [26, 12.5, 'sixties', '#b5472e', CREAM, 'amber', 'diner'],
    [26, 34, 'brick', BRICK[0], WALNUT, 'amber', 'smokehouse'],
    [24, 46, 'copper', COPPER[1], '#c08a58', 'ember'],
    [26, 24, 'brick', BRICK[1], WALNUT],
    [26, 37, 'drum', WALNUT, CREAM, 'rose'],
    [34, 42, 'copper', COPPER[0], '#c99a66', 'ember'],
  ]),
];

/** A sign: its middle (m, on this street), how large its drawing is made, and the way it faces
 * (`along` the street, or `across` it, off its own wall). */
export interface Hung {
  sign: SignName;
  at: readonly [number, number, number];
  size: number;
  faces: 'along' | 'across';
  /** The colour of the enamel board behind it, if it has one. */
  board?: string;
  power: number;
}
export const HUNG: readonly Hung[] = [
  { sign: 'saxophone', at: [4.6, 16.5, -7.6], size: 1.3, faces: 'along', power: 1.5 },
  { sign: 'record', at: [33.6, 9.6, -5.4], size: 0.5, faces: 'across', power: 0.7 },
  { sign: 'hand', at: [-4.9, 14, 18], size: 0.88, faces: 'along', power: 1.6 },
  { sign: 'crocodile', at: [0, 18.5, 50], size: 0.86, faces: 'along', power: 2 },
  { sign: 'oil', at: [5, 13.6, -50], size: 0.85, faces: 'along', board: TEAL, power: 1.1 },
  { sign: 'hatter', at: [-5, 12.4, -32], size: 0.85, faces: 'along', power: 1.2 },
  { sign: 'star', at: [-4.4, 18, -8.6], size: 1.05, faces: 'along', power: 1 },
  { sign: 'star', at: [5.4, 16, 55.5], size: 0.6, faces: 'along', power: 0.6 },
  { sign: 'hotel', at: [-4.2, 22, 84], size: 1.4, faces: 'along', power: 1.4 },
  // What there is to eat: smaller, and lower than the great ones.
  { sign: 'bowl', at: [-6.4, 9.8, -20], size: 0.48, faces: 'along', power: 0.8 },
  { sign: 'planet', at: [-5.4, 15.4, 3], size: 0.7, faces: 'along', power: 0.9 },
  { sign: 'jar', at: [6.6, 9.2, -19], size: 0.5, faces: 'along', power: 0.7 },
  { sign: 'moonfish', at: [-6.4, 9.6, 30], size: 0.5, faces: 'along', power: 0.8 },
];

/** A line of light that shines on the street: from, to, its colour and how strong it is. */
export interface Shine {
  a: readonly [number, number, number];
  b: readonly [number, number, number];
  colour: string;
  power: number;
  /** The sign it belongs to, by number in HUNG. */
  of?: number;
}
/** What each sign shines with: its commonest gas, down its middle. */
const MAIN: Record<SignName, Gas> = {
  saxophone: 'ember',
  record: 'ember',
  hand: 'rose',
  crocodile: 'jade',
  oil: 'ember',
  hatter: 'ember',
  star: 'amber',
  hotel: 'amber',
  bowl: 'ember',
  planet: 'amber',
  jar: 'jade',
  moonfish: 'amber',
};
export const SHINES: readonly Shine[] = [
  ...HUNG.map((h, of): Shine => {
    const [x, y, z] = h.at;
    const up = h.sign === 'crocodile' ? 0 : 3.4 * h.size;
    const wide = h.sign === 'crocodile' ? 6 : 0;
    // Before its board, so the board is lit.
    const off = h.board ? 1.6 : 0;
    return {
      a: [x - wide, y - up, z - off],
      b: [x + wide, y + up, z - off],
      colour: GAS[MAIN[h.sign]],
      power: h.power,
      of,
    };
  }),
  // Not those over a brick kitchen: its own lamps and its sign light the pavement there, and every line
  // here costs time at every point of the picture.
  ...FRONTS.filter((f) => f.line && f.z0 > -90 && f.z0 < 70 && !(f.food && f.kind === 'brick')).map(
    (f): Shine => ({
      a: [f.side * (HALF_WAY - 1.6), 5.9, f.z0 + 2],
      b: [f.side * (HALF_WAY - 1.6), 5.9, f.z1 - 2],
      colour: GAS[f.line as Gas],
      power: 0.42,
    }),
  ),
  // The arch at the end of the court, and the tubes over it.
  { a: [33.5, 3, 0], b: [33.5, 22, 0], colour: GAS.ember, power: 1.6 },
];
export const signOf = (h: Hung) => SIGNS[h.sign];
