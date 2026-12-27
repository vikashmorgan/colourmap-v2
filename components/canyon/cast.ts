/**
 * The people of the canyon race and the abandoned mine (docs/specs/drive-canyon-crew.md). Each is a bare
 * robot of components/mothership/rebels.ts with a head and things of its own, so it can do all that they
 * can: `buildRebel(c.kind, env, c.choice, fine)`, then walk, ride, aim, or something to do.
 */

import type { Part } from '@/components/mothership/rebel-cast';
import { cinder } from './miner';
import { halo } from './porter';
import { racer } from './racer';
import { semaphore } from './signaller';

export type CanyonName = 'cinder' | 'halo' | 'semaphore' | 'seven';

export const CANYON_CAST: Record<CanyonName, Part> = {
  cinder: { kind: 'robot-lone', choice: cinder, manner: { sway: 0.9, arms: 0.7, late: 2.2 } },
  halo: { kind: 'robot-plain', choice: halo, manner: { sway: 1.3, arms: 0.8, late: 5.1 } },
  semaphore: { kind: 'robot-plain', choice: semaphore, manner: { sway: 1, arms: 1, late: 8.3 } },
  seven: { kind: 'robot-plain', choice: racer, manner: { sway: 1.25, arms: 1.1, late: 11.6 } },
};
