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
import { captainRider } from './captain-rider';
import { lizardRacer } from './lizard-racer';
import { miner } from './miner';
import { moustache } from './moustache';
import { officer } from './officer';
import { palmsDown } from './palms';
import { pilot } from './pilot';
import { ram } from './ram';
import { velvet } from './velvet';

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

/** The one with the hound's head, as the gang has it; for the races also his moustache and his crest. */
const hound: Build = (env, fine) => {
  const d = robot(DUST_RIDERS_GANG[1].choice, 0.96)(env, fine);
  moustache(d.head, env, fine);
  return palmsDown(d);
};

const BODIES: Record<RacerId, Build> = {
  you: yourBody,
  comrade: officer,
  hask: captainRider,
  nine: pilot,
  fathom: miner,
  velvet,
  skink: lizardRacer,
  buzzard: robot(buzzard),
  ram: robot(ram, 1.1),
  hound,
};

/** Whoever it is, ready for the saddle. */
export const racerBody = (id: RacerId, env: THREE.Texture | null, fine = true): Dressed =>
  BODIES[id](env, fine);
