/**
 * Miners who took up arms (docs/specs/drive-army-coats.md). Asked 2026-12-29: "show me how it mixes with
 * the miners … you get the miners, then the communist sort of generals, armies". Between the ragged
 * miners and the soldiers there was nobody: these have a miner's head and pick, a soldier's coat and
 * boots, and a red scarf, the one thing all of them wear, from the mine to the generals.
 */

import type { Fitted, RobotChoice } from '@/components/mothership/rebel-robot';
import { wound } from './cloth';
import { MINE, type MineHead, mineHead } from './mine-heads';
import { type Carry, carryPick } from './pickaxe';

const RED = { base: '#7c231b', worn: '#b0584a', deep: '#33100c' };

/** A red cloth round the neck, over whatever else is worn there. */
export const redScarf = (b: Fitted, seed: number, wide = 0) =>
  wound(
    b.chest,
    b.mats,
    [
      [0.655, 0.112 + wide, 0.036, 0.03],
      [0.61, 0.15 + wide, 0.042, 0.06],
    ],
    RED,
    seed,
  );

/** The same robot with the scarf on. */
export const comrade = (choice: RobotChoice, seed = 3): RobotChoice => ({
  ...choice,
  extra: (b) => {
    const moves = choice.extra?.(b);
    redScarf(b, seed, 0.008);
    return (t, w) => moves?.(t, w);
  },
});

const recruit = (head: MineHead, carry: Carry, more: RobotChoice): RobotChoice => ({
  own: { tone: MINE, head: (env, fine) => mineHead(head, env, fine) },
  extra: (b) => carryPick(b, 1, carry),
  hands: 'paint',
  look: { metal: '#3f342c', second: '#5e4a26' },
  cut: 'army',
  cloth: 'khaki',
  discs: false,
  ...more,
});

export const MILITIA = {
  /** The first to go up: a padded jacket over his motor, all he owns on his back. */
  digger: comrade(
    recruit('hardhat', 'stick', { army: { kind: 'padded' }, torso: 'motor', pack: 'miners' }),
    7,
  ),
  /** He lights the way for the others. */
  lantern: comrade(
    recruit('lamp', 'shoulder', { army: { kind: 'field', rolled: true }, pack: 'miners' }),
    12,
  ),
  /** The guard at the mine's gate, in a sheepskin older than he is. */
  guard: recruit('bucket', 'stick', {
    army: { kind: 'sheepskin' },
    torso: 'drum',
    pack: 'rucksack',
  }),
} satisfies Record<string, RobotChoice>;
