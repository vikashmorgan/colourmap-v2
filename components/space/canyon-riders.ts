/**
 * The five you race through the canyon (docs/specs/drive-canyon-race.md): robots of our own on
 * their hover bikes. Number Seven is fast on a slim speeder, Marrow heavy on a bagger, Latch turns best on
 * a bike made of scrap; Skink and Ram are riders you can be yourself (docs/specs/drive-bike-racers.md). Rules: lib/art/space-rally.ts.
 */

import type * as THREE from 'three';
import { racer } from '@/components/canyon/racer';
import type { Dressed } from '@/components/mothership/cowboy';
import type { HeadKind } from '@/components/mothership/rebel-heads';
import { type RobotChoice, rebelRobot } from '@/components/mothership/rebel-robot';
import { racerBody } from '@/components/riders/cast';
import { type BikeCoat, type BikeId, OWN_COAT } from '@/lib/art/bikes';
import type { RivalId } from '@/lib/art/race-track';
import { RIDER_KINDS } from '@/lib/art/racers';
import type { Ridden } from './race-pack';
import { RallyBike } from './rally-bike';
import { LongShadow, Tracks } from './rally-fx';

export type RiderId = Extract<RivalId, 'seven' | 'marrow' | 'latch' | 'skink' | 'ram'>;

export const RIDER_IDS = ['seven', 'marrow', 'latch', 'skink', 'ram'] as const;

const robot = (head: HeadKind, look: RobotChoice) => (env: THREE.Texture | null, fine: boolean) =>
  rebelRobot(head, env, look, fine);

export const RIDERS: Record<
  RiderId,
  { bike: BikeId; coat: BikeCoat; body: (env: THREE.Texture | null, fine: boolean) => Dressed }
> = {
  seven: {
    bike: 'speeder',
    coat: { ...OWN_COAT, main: '#b08a5c', second: '#6a3420', finish: 'worn' },
    body: robot('plain', racer),
  },
  marrow: {
    bike: 'bagger',
    coat: { ...OWN_COAT, main: '#cbb998', second: '#3a2a20', finish: 'worn' },
    body: robot('tall', { body: 'shield' }),
  },
  latch: {
    bike: 'nomad',
    coat: { ...OWN_COAT, main: '#6d6a4c', second: '#4a3526', finish: 'worn' },
    body: robot('fin', { body: 'pistons', bare: true }),
  },
  skink: { ...RIDER_KINDS.skink.own, body: (env, fine) => racerBody('skink', env, fine) },
  ram: { ...RIDER_KINDS.ram.own, body: (env, fine) => racerBody('ram', env, fine) },
};

/** One of them on their bike. */
export function onBike(id: RiderId, env: THREE.Texture | null, fine: boolean): Ridden {
  const { bike, coat, body } = RIDERS[id];
  const view = new RallyBike(bike, env, fine, {
    rider: body(env, fine),
    coat,
  });
  view.group.userData.rider = id;
  const heavy = id === 'marrow' || id === 'ram';
  let yaw = Number.NaN;
  return {
    group: view.group,
    plume: view.plume,
    update(c, t, dt, heat) {
      view.rev = heat;
      // They steer by the way they turn: the body goes over with it.
      const turned =
        Number.isNaN(yaw) || dt <= 0
          ? 0
          : Math.atan2(Math.sin(c.yaw - yaw), Math.cos(c.yaw - yaw)) / dt;
      yaw = c.yaw;
      view.update(c, t, dt, Math.max(-1, Math.min(1, -turned * 2)), false);
    },
    // One wide furrow, as yours: nothing on it touches the sand.
    tracks: new Tracks(heavy ? 1.7 : 1.3, 0),
    shadow: new LongShadow(heavy ? 1.6 : 1.2, 4, 2.6),
    dust: { heavy: heavy ? 1.2 : 0.9, wide: 0.8, back: 2 },
  };
}
