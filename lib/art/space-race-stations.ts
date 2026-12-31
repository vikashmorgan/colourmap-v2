/**
 * The stations of the racing teams beside the grid (docs/specs/drive-race-stations.md). Asked 2026-12-30:
 * "they will all have their own station … their own quarters, their own tent or something, each with its
 * own atmosphere. On the left and right side on the gradin." Three on each side, behind the fans. Pure:
 * where each one is, where its bike stands and who talks to you; drawn by components/space/stations.
 */

import { besideCanyon, CANYON_START, canyonAt, canyonProfile } from './space-canyon-land';

export const TEAM_IDS = ['communist', 'miners', 'mafia', 'aliens', 'bikers', 'pirates'] as const;
export type TeamId = (typeof TEAM_IDS)[number];

export interface Station {
  id: TeamId;
  /** Metres from the start line along the way, and which side: 1 left, -1 right. */
  along: number;
  side: 1 | -1;
}
export const STATIONS: readonly Station[] = [
  { id: 'communist', along: -27, side: 1 },
  { id: 'miners', along: -52, side: 1 },
  { id: 'mafia', along: -77, side: 1 },
  { id: 'aliens', along: -27, side: -1 },
  { id: 'bikers', along: -52, side: -1 },
  { id: 'pirates', along: -77, side: -1 },
];

/** From the middle of the way to the middle of a station; a station is this deep and this wide (m). */
export const PLOT = { off: 62, deep: 20, wide: 22 };
/** Its floor over the ground, and the ramp down from the middle of its front. */
export const DECK = { up: 1.2, ramp: 7, broad: 8 };
/** People there are 3.1 m tall, robots are built 2.1 m: they and their bikes are this much bigger. */
export const BIG = 3.1 / 2.1;

/** The bikes a little less, or they would hide everybody. */
export const BIKE_BIG = 1.25;

/** Places in a station: x away from the way (its front is at -10), y over the ground, z along it. */
export type Spot = [x: number, y: number, z: number];
/** Where the bike floats, its nose toward the way. */
export const BIKE: { at: Spot; yaw: number } = { at: [-4.6, DECK.up, 0], yaw: -Math.PI / 2 - 0.75 };
/** Who talks to you stands here, looking at the bike; free floor for a camera is on its other side. */
export const TALKER: { at: Spot; yaw: number } = { at: [-6.2, DECK.up, 1.9], yaw: 2.45 };
/** The heads of those who talk are here over their feet (m). */
export const TALKER_HEAD = 2.75;

/**
 * A round stage under a team's bike and its crew: how wide each of its steps is, from the floor up, and how
 * high one is (m). Asked 2026-12-31 for the aliens, in place of their biggest carpet: "make it a purple
 * circle futuristic with black base and purple neons around 3 stairs levels".
 */
export const STAGES: Partial<Record<TeamId, { wide: readonly number[]; step: number }>> = {
  aliens: { wide: [5.3, 4.75, 4.2], step: 0.24 },
};
/** How far over the floor of its station somebody at this place stands (m). */
export function liftAt(id: TeamId, x: number, z: number): number {
  const stage = STAGES[id];
  if (!stage) return 0;
  const far = Math.hypot(x - BIKE.at[0], z - BIKE.at[2]);
  return stage.step * stage.wide.filter((r) => far < r).length;
}
const lifted = (id: TeamId, [x, y, z]: Spot): Spot => [x, y + liftAt(id, x, z), z];

export const TALKERS: Record<TeamId, string> = {
  communist: 'The Professor',
  miners: 'Lamp',
  mafia: 'The Boss',
  aliens: 'Frond',
  bikers: 'Iron Jaw',
  pirates: 'Bragg',
};

/** What is written over a station in the film before the race. */
export const TEAM_NAMES: Record<TeamId, string> = {
  communist: 'The Communists',
  miners: 'The Miners',
  mafia: 'The Robot Mafia',
  aliens: 'The Blue Aliens',
  bikers: 'The Dust Riders',
  pirates: 'The Pirates',
};

export const stationOf = (id: TeamId): Station => {
  const s = STATIONS.find((o) => o.id === id);
  if (!s) throw new Error(`No station for ${id}`);
  return s;
};

/** Where a station stands on the planet (heights over MARS_GROUND), and which way its x and z go. */
export function groundOf({ along, side }: Station): { at: Spot; yaw: number } {
  const s = CANYON_START + along;
  const [x, z] = besideCanyon(s, side * PLOT.off);
  return {
    at: [x, canyonProfile(s, side * PLOT.off), z],
    yaw: canyonAt(s).yaw + (side > 0 ? 0 : Math.PI),
  };
}

/** A place in a station, out on the planet. */
export function inStation(id: TeamId, [x, y, z]: Spot): Spot {
  const { at, yaw } = groundOf(stationOf(id));
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  return [at[0] + c * x + s * z, at[1] + y, at[2] - s * x + c * z];
}

/** The bike's place and who talks to you, out on the planet. */
export function pitOf(id: TeamId) {
  const { yaw } = groundOf(stationOf(id));
  return {
    bike: { at: inStation(id, lifted(id, BIKE.at)), yaw: yaw + BIKE.yaw, scale: BIKE_BIG },
    talker: {
      name: TALKERS[id],
      at: inStation(id, lifted(id, TALKER.at)),
      yaw: yaw + TALKER.yaw,
      head: TALKER_HEAD,
    },
  };
}

/** Told as the drone's shots are (space-race-opening.ts): metres along the way from the line, metres to
 * its left, metres over the way. */
export function fromLine(id: TeamId, [x, y, z]: Spot): Spot {
  const { along, side } = stationOf(id);
  const s = CANYON_START + along + side * z;
  const up = canyonProfile(CANYON_START + along, side * PLOT.off) - canyonProfile(s, 0);
  return [along + side * z, side * (PLOT.off + x), y + up];
}

/**
 * The Professor's round. Asked 2026-12-30: "definitely the Russian scientist, you know, taking notes around
 * his bike." From where he talks to you he goes along the bike to its nose, writes there, and comes back.
 */
export const ROUND = {
  /** Half its length along the bike and across it (m), and where on it he turns back (0 is the nose). */
  long: 3.7,
  wide: 2.5,
  from: Math.PI / 2,
  to: 0.3,
  /** Seconds: he sets off, is at the nose, sets off again, is back; then it all begins again. */
  times: [0.5, 4.3, 10, 13.8, 22],
};
export interface Walk {
  /** x and z in the station, and which way he faces. */
  at: [number, number];
  yaw: number;
  /** Metres gone so far, and 0 to 1 how much he is walking. */
  gone: number;
  pace: number;
}
/** Where he is, `t` seconds into his round; at 0 he stands where he talks to you. */
export function roundAt(t: number): Walk {
  const [a, b, c, d, end] = ROUND.times;
  const u = ((t % end) + end) % end;
  const go = (from: number, to: number) => Math.max(0, Math.min(1, (u - from) / (to - from)));
  const soft = (x: number) => x * x * (3 - 2 * x);
  const [out, home] = [go(a, b), go(c, d)];
  const place = (k: number): [number, number] => {
    const round = ROUND.from + (ROUND.to - ROUND.from) * k;
    const [along, over] = [Math.cos(round) * ROUND.long, Math.sin(round) * ROUND.wide];
    const [sin, cos] = [Math.sin(BIKE.yaw), Math.cos(BIKE.yaw)];
    return [BIKE.at[0] + sin * along + cos * over, BIKE.at[2] + cos * along - sin * over];
  };
  const k = soft(out) - soft(home);
  const at = place(k);
  const pace = Math.min(1, 5 * (out < 1 ? out * (1 - out) : home * (1 - home)));
  // He looks at the bike, and half the way he goes while he walks.
  const face = Math.atan2(BIKE.at[0] - at[0], BIKE.at[2] - at[1]);
  const [p, q] = [place(k - 0.01), place(k + 0.01)];
  const back = home > 0 && home < 1 ? -1 : 1;
  const way = Math.atan2((q[0] - p[0]) * back, (q[1] - p[1]) * back);
  const turn = Math.atan2(Math.sin(way - face), Math.cos(way - face));
  return { at, yaw: face + turn * 0.75 * pace, gone: (soft(out) + soft(home)) * 4.4, pace };
}
