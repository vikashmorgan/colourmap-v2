/**
 * The three you race through the canyon (docs/specs/drive-canyon-race.md): robots of our own on
 * their hover bikes. Number Seven is fast on a slim speeder, Marrow heavy on a bagger, Latch turns best on
 * a bike made of scrap. Rules: lib/art/space-rally.ts.
 */

import type * as THREE from 'three';
import { racer } from '@/components/canyon/racer';
import type { HeadKind } from '@/components/mothership/rebel-heads';
import { type RobotChoice, rebelRobot } from '@/components/mothership/rebel-robot';
import { type BikeCoat, type BikeId, OWN_COAT } from '@/lib/art/bikes';
import type { RivalId } from '@/lib/art/race-track';
import type { Ridden } from './race-pack';
import { RallyBike } from './rally-bike';
import { LongShadow, Tracks } from './rally-fx';

export type RiderId = Extract<RivalId, 'seven' | 'marrow' | 'latch'>;

export const RIDERS: Record<
  RiderId,
  { bike: BikeId; coat: BikeCoat; head: HeadKind; look: RobotChoice }
> = {
  seven: {
    bike: 'speeder',
    coat: { ...OWN_COAT, main: '#b08a5c', second: '#6a3420', finish: 'worn' },
    head: 'plain',
    look: racer,
  },
  marrow: {
    bike: 'bagger',
    coat: { ...OWN_COAT, main: '#cbb998', second: '#3a2a20', finish: 'worn' },
    head: 'tall',
    look: { body: 'shield' },
  },
  latch: {
    bike: 'nomad',
    coat: { ...OWN_COAT, main: '#6d6a4c', second: '#4a3526', finish: 'worn' },
    head: 'fin',
    look: { body: 'pistons', bare: true },
  },
};

/** One of them on their bike. */
export function onBike(id: RiderId, env: THREE.Texture | null, fine: boolean): Ridden {
  const { bike, coat, head, look } = RIDERS[id];
  const view = new RallyBike(bike, env, fine, coat, rebelRobot(head, env, look, fine));
  view.group.userData.rider = id;
  const heavy = id === 'marrow';
  let yaw = Number.NaN;
  return {
    group: view.group,
    update(c, t, dt) {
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
