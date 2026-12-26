/**
 * Who the pirates are (docs/specs/drive-pirates.md). Pure facts: no three.js. Where each stands in the
 * ball room of their mothership, and what it says when you talk to it. They talk little.
 */

export type PirateId = 'hask' | 'dray' | 'tamber' | 'skarn' | 'vesk' | 'grit';

export interface Pirate {
  id: PirateId;
  name: string;
  /** Where it stands in the ball room (x, z), and the way it faces (0 looks along +z). */
  at: [number, number];
  yaw: number;
  says: string;
}

export const PIRATES: Pirate[] = [
  {
    id: 'hask',
    name: 'Captain Hask',
    at: [-3.2, -21.5],
    yaw: 3.4,
    says: 'You are a machine, I am a machine. Only one of us still pretends.',
  },
  {
    id: 'dray',
    name: 'Dray',
    at: [-7.2, -23.5],
    yaw: 2.7,
    says: 'Hands stay where he can see them. Mine can stay in my pockets.',
  },
  {
    id: 'tamber',
    name: 'Tamber',
    at: [2.4, -20.5],
    yaw: 3.0,
    says: 'Every ship here was somebody’s wreck. Bring me yours when it falls.',
  },
  { id: 'skarn', name: 'Skarn', at: [-11, -27.5], yaw: 2.1, says: 'Cold up here. Good jacket.' },
  { id: 'vesk', name: 'Vesk', at: [6.6, -22.5], yaw: -2.75, says: 'Walk slow. I count steps.' },
  { id: 'grit', name: 'Grit', at: [10.5, -27], yaw: -2.0, says: 'Copper does not need a coat.' },
];
