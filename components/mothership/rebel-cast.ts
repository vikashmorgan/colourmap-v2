/**
 * The bare robots who have a place in the game (docs/specs/drive-mothership.md, "The bare robots"):
 * who wears which head, chest, coat and crest. Change somebody's look here and it changes wherever
 * they stand. The Rebel town's spots are in lib/art/faction-towns.ts.
 */

import type { RobotChoice } from '@/components/mothership/rebel-robot';
import type { RobotKind } from '@/components/mothership/rebels';
import type { Tone } from '@/components/robots/kit';
import type { Manner } from '@/lib/art/carriage';
import type { RebelName } from '@/lib/art/faction-towns';

export interface Part {
  kind: RobotKind;
  choice: RobotChoice;
  /** Their own way of standing and walking (components/space/walker.ts). */
  manner: Partial<Manner>;
}

export const REBEL_CAST: Record<RebelName, Part> = {
  /** The only one with a red crest, and the great shield of a chest. */
  leader: {
    kind: 'robot-fin',
    choice: { line: false, body: 'shield', crest: 'brush', dye: 'red' },
    manner: { sway: 1.1, arms: 0.8, late: 0 },
  },
  /** The two captains: long coats over a chest of bands. */
  tallCaptain: {
    kind: 'robot-tall',
    choice: { line: false, body: 'bands' },
    manner: { sway: 1.3, arms: 1.1, late: 3.1 },
  },
  sandCaptain: {
    kind: 'robot-swept',
    choice: { line: false, body: 'bands', crest: 'brush', dye: 'sand' },
    manner: { sway: 0.9, arms: 0.9, late: 6.4 },
  },
  /** A pilot in sheepskin, whose crest is the brown of the jacket. */
  pilot: {
    kind: 'robot-plain',
    choice: { line: false, crest: 'brush', dye: 'brown' },
    manner: { sway: 1.2, arms: 1, late: 9.2 },
  },
  /** In trousers and pirate boots, with one long antenna. */
  scout: {
    kind: 'robot-lone',
    choice: { line: false },
    manner: { sway: 1.35, arms: 1.1, late: 12.7 },
  },
};

/** Faded ochre paint, with one more paint beside it. */
const ochre = (second: string): Tone => ({
  plate: '#a5772c',
  second,
  dark: '#33271f',
  trim: '#a9743f',
  pad: '#4a3527',
  light: '#ff5a12',
  painted: true,
});

/** The main guy in yellow paint: `hero` by default, `coat` as the second choice. */
export const YELLOW_ROBOTS: Record<'hero' | 'coat', Part> = {
  hero: {
    kind: 'robot-plain',
    choice: {
      head: {
        skull: 'block',
        face: 'lone',
        ears: 'dome',
        neck: 'bellows',
        tone: ochre('#4a3a2c'),
      },
      body: 'shield',
      discs: false,
      bare: true,
      hands: 'two paints',
      legs: 'thin',
      pads: 'paint',
      cables: 'neck',
    },
    manner: { sway: 1.1, arms: 1, late: 0 },
  },
  coat: {
    kind: 'robot-swept',
    choice: {
      head: {
        skull: 'crate',
        face: 'lines',
        ears: 'cushion',
        neck: 'bellows',
        tone: ochre('#b9aa88'),
      },
      crate: true,
      long: 0.84,
      hands: 'paint',
      legs: 'thin',
      pads: 'paint',
      cables: 'arm',
    },
    manner: { sway: 1.1, arms: 1, late: 0 },
  },
};
