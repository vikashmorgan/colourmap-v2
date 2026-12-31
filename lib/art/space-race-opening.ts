/**
 * The film before a race on Mars (docs/specs/drive-race-start.md): what a drone sees of the track, the
 * crowd and the riders before the count, and how it comes down behind you. Asked 2026-12-29: "a proper
 * restart for the bike races in Mars … something epic from a movie, and cool like views from above of the
 * whole scene. Before the race begins, you get like this drone views of the track and the ambience
 * around it." Places count from the start line: metres along the way, metres to its left, metres over
 * the way there. Pure; the scene moves its camera by it.
 */

import type { Part } from './race-finale';
import type { RaceTrack } from './race-track';
import { MARS_GROUND } from './space';
import { fromLine, type Spot, type TeamId } from './space-race-stations';

type Place = [along: number, left: number, up: number];
type Vec3 = [number, number, number];

export interface DroneKey {
  from: Place;
  to: Place;
  /** How wide the lens is (degrees, on a screen wider than tall). */
  lens: number;
}

export type Says = 'race' | 'riders' | TeamId;

export interface DroneShot {
  /** The film before a race, or a part of the one after it (race-finale.ts). */
  id: 'flight' | 'above' | 'crowd' | 'army' | 'riders' | 'down' | TeamId | Part;
  secs: number;
  /** Evenly spread over the shot. */
  keys: DroneKey[];
  /** What is written over it: the name of the race, who rides, or whose station it is. */
  says?: Says;
}

const key = (from: Place, to: Place, lens: number): DroneKey => ({ from, to, lens });

/** Four seconds in a team's station; places as in space-race-stations.ts. */
const inside = (id: TeamId, ...keys: [from: Spot, to: Spot, lens: number][]): DroneShot => ({
  id,
  secs: 4,
  says: id,
  keys: keys.map(([from, to, lens]) => key(fromLine(id, from), fromLine(id, to), lens)),
});

/** The first time: down the track, over the whole scene, through the fans, along the riders, and down. */
export const SHOTS: Record<RaceTrack['id'], DroneShot[]> = {
  canyon: [
    {
      id: 'flight',
      secs: 4.4,
      says: 'race',
      keys: [
        key([-640, -14, 74], [-420, 0, 36], 62),
        key([-520, 6, 52], [-300, 0, 24], 62),
        key([-385, 16, 40], [-150, 0, 14], 58),
        key([-250, 6, 34], [-40, 0, 8], 52),
      ],
    },
    {
      id: 'above',
      secs: 3.8,
      keys: [
        key([-128, 34, 92], [-22, 0, 0], 52),
        key([-84, 4, 98], [-16, 0, 0], 52),
        key([-30, -34, 82], [-14, 2, 0], 50),
      ],
    },
    // Through all six stations, left and right in turn; over the heads of the fans into the first.
    inside(
      'communist',
      [[-23, 6.6, -9], [-3, 5.2, 0], 52],
      [[-14.5, 4.6, -5.6], [-4, 3.8, 0.6], 48],
      [[-11.8, 3.7, -4.4], [-5.6, 3.3, 0.2], 42],
    ),
    inside(
      'aliens',
      [[-17, 5.4, -7], [-1, 4.6, 0.5], 52],
      [[-11.6, 4, -4.4], [-3, 3.6, 0.5], 50],
      [[-9.6, 3.6, -2], [-2.6, 3.4, 1.4], 48],
    ),
    inside(
      'miners',
      [[-17, 4, -2.2], [-2, 5, 0.4], 54],
      [[-11.8, 3, -1], [-3, 3.2, 0.6], 52],
      [[-9.4, 2.7, -0.4], [-2.6, 2.7, 1.2], 48],
    ),
    inside(
      'bikers',
      [[-17, 3.4, 5], [-2, 5.4, 0], 54],
      [[-11.6, 3.2, 3], [-3, 4, 0], 52],
      [[-9.2, 3.2, -1], [-3, 3.4, 0.6], 48],
    ),
    inside(
      'mafia',
      [[-17, 4.2, -2], [0, 4.2, 0.6], 52],
      [[-12, 3.8, -2.4], [-2, 3.6, 0.6], 48],
      [[-9.4, 3.6, -2.4], [-3.6, 3.5, 1.4], 44],
    ),
    inside(
      'pirates',
      [[-18, 3.4, 0.5], [0, 6, 0], 54],
      [[-12, 3.6, -1.4], [0, 4.4, 0], 50],
      [[-9, 3.8, -3], [1, 3.8, 0], 44],
    ),
    // The soldiers march up to the drone, halt and salute (space-race-drill.ts); then you see whom.
    {
      id: 'army',
      secs: 4.6,
      keys: [
        key([-18.5, 9, 2.5], [0, 0.5, 3.3], 32),
        key([-18, 5, 2.4], [-3, 0, 3.2], 32),
        key([-17.5, 1.5, 2.4], [-5, 0, 3], 33),
        key([-17.5, -4, 2.5], [-6, 0.3, 2.9], 33),
      ],
    },
    // Then all of them dance on their knees (knee-dance.ts), and turn once to show their stars.
    {
      id: 'knee',
      secs: 4,
      keys: [
        key([-16.5, 6.5, 2.3], [-4, 0.4, 1.9], 42),
        key([-17.5, 2, 2.8], [-4, 0, 1.9], 45),
        key([-19.5, -2, 4.6], [-3, 0, 1.9], 46),
      ],
    },
    {
      id: 'riders',
      secs: 3,
      says: 'riders',
      keys: [
        // Across their noses, then up over the pack and down on you, the last.
        key([-34, 8, 2.6], [-48, 2.5, 2.4], 46),
        key([-36.5, -1, 2.8], [-52, 0, 2.4], 46),
        key([-42, -2.5, 8.6], [-55, -2, 2.4], 46),
        key([-49, -2.5, 9.6], [-60, -3, 2.4], 44),
      ],
    },
    {
      id: 'down',
      secs: 3.8,
      keys: [
        key([-168, 20, 46], [-20, 0, 4], 56),
        key([-132, 2, 32], [0, 0, 4], 58),
        key([-96, -16, 13], [10, -14, 4], 60),
      ],
    },
  ],
  rally: [
    {
      id: 'flight',
      secs: 5,
      says: 'race',
      keys: [
        key([-760, -70, 120], [-420, 0, 40], 60),
        key([-590, -30, 84], [-280, 0, 26], 60),
        key([-420, 20, 58], [-130, 0, 16], 56),
        key([-260, 10, 40], [-20, 0, 12], 52),
      ],
    },
    {
      id: 'above',
      secs: 3.8,
      keys: [
        key([-150, 60, 120], [-20, 0, 0], 52),
        key([-104, 6, 128], [-14, 0, 0], 52),
        key([-46, -52, 108], [-12, 2, 0], 50),
      ],
    },
    {
      id: 'crowd',
      secs: 3.4,
      keys: [
        key([-96, 9, 8.5], [-58, 18, 3], 46),
        key([-68, 9.5, 7.5], [-34, 17, 3], 46),
        key([-38, 8, 7], [0, 18, 3], 46),
      ],
    },
    {
      id: 'riders',
      secs: 3.2,
      says: 'riders',
      keys: [
        key([-30, 10, 2.9], [-46, 3, 2.6], 48),
        key([-33, -2, 3.2], [-51, 0, 2.6], 48),
        key([-42, -5, 9.5], [-59, -2.5, 2.6], 48),
        key([-49.5, -3, 11], [-62, -3, 2.4], 46),
      ],
    },
    {
      id: 'down',
      secs: 3.8,
      keys: [
        key([-180, 24, 52], [-20, 0, 4], 56),
        key([-138, 4, 36], [0, 0, 4], 58),
        key([-98, -18, 15], [10, -16, 4], 60),
      ],
    },
  ],
};

/** Once you have seen it: only the scene from above, quicker, and down behind you. */
export const shotsFor = (track: RaceTrack['id'], seen: boolean): DroneShot[] =>
  seen
    ? SHOTS[track]
        .filter((s) => s.id === 'above' || s.id === 'down')
        .map((s) => ({ ...s, secs: s.secs * 0.7 }))
    : SHOTS[track];

export const lengthOf = (shots: DroneShot[]) => shots.reduce((n, s) => n + s.secs, 0);

/** The last stretch of the last shot (s): the drone becomes the view you race with. */
export const HANDOVER = 1.6;
/** The drone never comes nearer the ground than this (m). */
export const DRONE_CLEAR = 2.2;

/** A smooth line through the values, at `u` 0 to 1. */
function through(v: number[], u: number): number {
  const at = Math.max(0, Math.min(1, u)) * (v.length - 1);
  const i = Math.min(v.length - 2, Math.floor(at));
  const f = at - i;
  const [b, c] = [v[i], v[i + 1]];
  const a = v[i - 1] ?? 2 * b - c;
  const d = v[i + 2] ?? 2 * c - b;
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
}

/** A place told from the start line, in the world. Heights count from the middle of the way. */
export function onTrack(track: RaceTrack, [along, left, up]: Place): Vec3 {
  const c = track.at(track.gates[0].s + along);
  return [
    c.x + Math.cos(c.yaw) * left,
    MARS_GROUND + track.floor(c.x, c.z) + up,
    c.z - Math.sin(c.yaw) * left,
  ];
}

export interface DroneView {
  shot: DroneShot;
  /** Seconds into this shot. */
  into: number;
  eye: Vec3;
  look: Vec3;
  lens: number;
  /** 0 to 1: how far it has become the view you race with. */
  home: number;
}

/** What the drone sees `t` seconds in, or null once the film is over. */
export function droneAt(track: RaceTrack, shots: DroneShot[], t: number): DroneView | null {
  let into = t;
  let n = 0;
  while (n < shots.length && into >= shots[n].secs) into -= shots[n++].secs;
  const shot = shots[n];
  if (!shot) return null;
  const u = into / shot.secs;
  const line = (of: 'from' | 'to'): Vec3 => {
    const all = shot.keys.map((k) => onTrack(track, k[of]));
    return [0, 1, 2].map((i) =>
      through(
        all.map((p) => p[i]),
        u,
      ),
    ) as Vec3;
  };
  const eye = line('from');
  eye[1] = Math.max(eye[1], MARS_GROUND + track.floor(eye[0], eye[2]) + DRONE_CLEAR);
  const lens = through(
    shot.keys.map((k) => k.lens),
    u,
  );
  const k =
    n === shots.length - 1
      ? Math.max(0, 1 - (shot.secs - into) / Math.min(HANDOVER, shot.secs))
      : 0;
  return { shot, into, eye, look: line('to'), lens, home: k * k * (3 - 2 * k) };
}
