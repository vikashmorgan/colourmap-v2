/**
 * Where you stand at your team after the race (docs/specs/drive-race-pit.md): your bike's place at your team's station
 * (space-race-stations.ts), and who stands there to talk to you, as places on Mars. Pure.
 */

import { MARS_GROUND } from './space';
import { groundOf, pitOf, type Spot, stationOf, type TeamId } from './space-race-stations';

/** A place to stand: on the floor, facing along `yaw`. */
export interface Stand {
  at: Spot;
  yaw: number;
}
export interface PitSpot {
  team: TeamId;
  /** From the station out to the way: no post stands in the middle there. */
  out: number;
  /** Things at a station are bigger than on the way, so your bike is too while it is there. */
  bike: Stand & { scale: number };
  /** Who speaks for the team, and how high the middle of the head is (m). */
  speaker: Stand & { head: number };
}

export function pitSpot(team: TeamId): PitSpot {
  const { bike, talker } = pitOf(team);
  const onMars = ([x, y, z]: Spot): Spot => [x, y + MARS_GROUND, z];
  return {
    team,
    out: groundOf(stationOf(team)).yaw - Math.PI / 2,
    bike: { ...bike, at: onMars(bike.at) },
    speaker: { at: onMars(talker.at), yaw: talker.yaw, head: talker.head },
  };
}
