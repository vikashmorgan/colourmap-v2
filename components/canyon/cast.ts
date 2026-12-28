/**
 * The people of the canyon race and the abandoned mine (docs/specs/drive-canyon-crew.md). Each is a bare
 * robot of components/mothership/rebels.ts with a head and things of its own, so it can do all that they
 * can: `buildRebel(c.kind, env, c.choice, fine)`, then walk, ride, aim, or something to do.
 */

import type { Part } from '@/components/mothership/rebel-cast';
import { cinder } from './miner';
import { MINERS } from './miners';
import { halo, ingot } from './porter';
import { racer } from './racer';
import { semaphore } from './signaller';

export type CanyonName =
  | 'cinder'
  | 'halo'
  | 'ingot'
  | 'semaphore'
  | 'seven'
  | 'bucket'
  | 'hardhat'
  | 'canary'
  | 'lamp'
  | 'candle'
  | 'box';

export const CANYON_CAST: Record<CanyonName, Part> = {
  cinder: { kind: 'robot-lone', choice: cinder, manner: { sway: 0.9, arms: 0.7, late: 2.2 } },
  halo: { kind: 'robot-plain', choice: halo, manner: { sway: 1.3, arms: 0.8, late: 5.1 } },
  ingot: { kind: 'robot-plain', choice: ingot, manner: { sway: 1.1, arms: 0.9, late: 6.4 } },
  semaphore: { kind: 'robot-plain', choice: semaphore, manner: { sway: 1, arms: 1, late: 8.3 } },
  seven: { kind: 'robot-plain', choice: racer, manner: { sway: 1.25, arms: 1.1, late: 11.6 } },
  bucket: {
    kind: 'robot-plain',
    choice: MINERS.bucket,
    manner: { sway: 0.8, arms: 0.7, late: 3.7 },
  },
  hardhat: {
    kind: 'robot-plain',
    choice: MINERS.hardhat,
    manner: { sway: 1.2, arms: 1, late: 9.2 },
  },
  canary: {
    kind: 'robot-plain',
    choice: MINERS.canary,
    manner: { sway: 1, arms: 0.8, late: 13.1 },
  },
  lamp: { kind: 'robot-plain', choice: MINERS.lamp, manner: { sway: 0.9, arms: 0.8, late: 4.6 } },
  candle: {
    kind: 'robot-plain',
    choice: MINERS.candle,
    manner: { sway: 1.1, arms: 0.7, late: 7.5 },
  },
  box: { kind: 'robot-plain', choice: MINERS.box, manner: { sway: 0.8, arms: 0.9, late: 10.3 } },
};
