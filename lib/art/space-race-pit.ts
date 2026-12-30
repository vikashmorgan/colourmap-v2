/**
 * Where you stop after lap one (docs/specs/drive-race-pit.md): your bike's place at your team's station
 * beside the grid of the Canyon Race, and who stands there to talk to you. Pure.
 */

import type { TeamId } from './race-teams';
import { CANYON_TRACK } from './race-track';
import { MARS_GROUND, wrapAngle } from './space';

/** A place to stand: on the ground, facing along `yaw`. */
export interface Stand {
  at: readonly [number, number, number];
  yaw: number;
}
export interface PitSpot {
  bike: Stand;
  /** Who speaks for the team, and how high the middle of the head is (m). */
  speaker: Stand & { head: number };
}

/** Metres before the line, and which side of the way (+ left). */
const PLACES: Record<TeamId, { back: number; side: 1 | -1 }> = {
  communist: { back: 22, side: 1 },
  miners: { back: 50, side: 1 },
  mafia: { back: 78, side: 1 },
  aliens: { back: 22, side: -1 },
  bikers: { back: 50, side: -1 },
  pirates: { back: 78, side: -1 },
};
/** The bike's place from the middle of the way, and whoever speaks beside its front (m). */
const OUT = 55;
const BESIDE = { ahead: 0.9, side: 2 };

/** The bike faces the way, and whoever speaks turns to its rider. */
export function pitSpot(team: TeamId): PitSpot {
  const { back, side } = PLACES[team];
  const c = CANYON_TRACK.at(CANYON_TRACK.gates[0].s - back);
  const ground = (x: number, z: number) => MARS_GROUND + CANYON_TRACK.floor(x, z);
  const x = c.x + Math.cos(c.yaw) * OUT * side;
  const z = c.z - Math.sin(c.yaw) * OUT * side;
  const yaw = c.yaw - (side * Math.PI) / 2;
  const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
  const px = x + fx * BESIDE.ahead + fz * BESIDE.side;
  const pz = z + fz * BESIDE.ahead - fx * BESIDE.side;
  // Half to you, half out to the way, so that the camera before you both sees the face.
  const toYou = Math.atan2(x - px, z - pz);
  return {
    bike: { at: [x, ground(x, z), z], yaw },
    speaker: {
      at: [px, ground(px, pz), pz],
      yaw: toYou + wrapAngle(yaw - toYou) / 2,
      head: 2.1,
    },
  };
}
