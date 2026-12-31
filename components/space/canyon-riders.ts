/**
 * The ones you race through the canyon (docs/specs/drive-canyon-race.md): the main racers of the game on
 * their own machines, whom you can also be yourself (docs/specs/drive-bike-racers.md). Rules: lib/art/space-rally.ts.
 */

import type * as THREE from 'three';
import { CANYON_TRACK, type RivalId } from '@/lib/art/race-track';
import { RACER_IDS, type RacerId, rideOf } from '@/lib/art/racers';
import type { Ridden } from './race-pack';
import { RallyBike } from './rally-bike';
import { LongShadow, Tracks } from './rally-fx';

export type RiderId = Extract<RivalId, RacerId>;

export const RIDER_IDS = CANYON_TRACK.rivals.filter((id): id is RiderId =>
  RACER_IDS.some((r) => r === id),
);
const HEAVY = new Set<RiderId>(['hask', 'fathom', 'nine']);

/** One of them on their bike. */
export function onBike(id: RiderId, env: THREE.Texture | null, fine: boolean): Ridden {
  const view = new RallyBike(rideOf(id), env, fine, id, false);
  view.group.userData.rider = id;
  const heavy = HEAVY.has(id);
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
