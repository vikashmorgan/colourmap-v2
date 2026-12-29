/**
 * The riders of the bike races (docs/specs/drive-bike-racers.md): the bodies of who you can race as.
 * Their names, bikes and paint are in lib/art/racers.ts.
 */

import type * as THREE from 'three';
import { DUST_RIDERS_GANG } from '@/components/mothership/biker-cast';
import type { Dressed } from '@/components/mothership/cowboy';
import { type RobotChoice, rebelRobot } from '@/components/mothership/rebel-robot';
import { yourBody } from '@/components/mothership/your-robot';
import type { RacerId } from '@/lib/art/racers';
import { buzzard } from './buzzard';
import { lizardRacer } from './lizard-racer';
import { ram } from './ram';

type Build = (env: THREE.Texture | null, fine: boolean) => Dressed;

/** A robot from the pack, so much bigger than the others. */
const robot =
  (choice: RobotChoice, size = 1): Build =>
  (env, fine) => {
    const d = rebelRobot('plain', env, choice, fine);
    d.close?.();
    d.root.scale.multiplyScalar(size);
    return d;
  };

const BODIES: Record<RacerId, Build> = {
  you: yourBody,
  skink: lizardRacer,
  buzzard: robot(buzzard),
  ram: robot(ram, 1.1),
  // The one with the hound's head, as the gang has it.
  hound: robot(DUST_RIDERS_GANG[1].choice),
};

/** Whoever it is, ready for the saddle. */
export const racerBody = (id: RacerId, env: THREE.Texture | null, fine = true): Dressed =>
  BODIES[id](env, fine);
