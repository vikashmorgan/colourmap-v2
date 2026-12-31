/**
 * What stands along the canyon to be seen and what crosses it on foot (docs/specs/drive-canyon-race.md,
 * "Sights along the way" and "Travellers"). Asked 2026-12-28 with ten pictures and "Go all": tall red
 * pillars with crooked scaffolds and a windmill, a mine's headframe half buried in a dune with rails, an
 * old rocket at the end of a street, a cracked double dome; a camp in a wreck; a broken dome of glass where
 * the mine throws you out; and travellers with packs who stop and turn as you pass. Where each is; pure.
 * The looks: components/space/canyon-sights.ts, canyon-glass.ts and canyon-walkers.ts.
 */

import {
  besideCanyon,
  CAVE,
  canyonAt,
  canyonEdge,
  canyonHalf,
  canyonProfile,
  type Mood,
  type Side,
  SPLITS,
  type Watcher,
} from './space-canyon-land';

const TAU = Math.PI * 2;

/** The three pillars with scaffolds on them: which split, and from how high up to how high. */
export const SCAFFOLDS = SPLITS.filter((p) => p.from > 1700 && p.to < 1900).map((p, i) => ({
  s: (p.from + p.to) / 2,
  off: p.off,
  r: p.half + (p.to - p.from) / 2,
  high: p.high,
  /** Its lowest deck: high enough to ride under. */
  low: [27, 31, 28][i],
}));
/** The windmill, on the tallest. */
export const MILL = { on: 1, r: 13 };

/** On the open side by the start: a round house of two cracked domes, and the headframe. */
export const DOUBLE_DOME = { s: 7542, side: 1 as Side, out: 27, r: 23 };
export const HEADFRAME = { s: 7702, side: 1 as Side, out: 20, high: 58 };
/** The rocket where the first yards of the town end. */
export const ROCKET = { s: 1297, side: 1 as Side, out: 17, high: 74, r: 6.4 };

/** The camp in the wreck, in the graveyard of ships. */
export const WRECK_CAMP = { s: 3785, side: 1 as Side, out: 6, r: 14, long: 46 };
/** Its people, round the fires. */
export const CAMPERS: Watcher[] = (
  [
    [-15, -3, 'wave'],
    [-9, -8, 'lean'],
    [-3, -5, 'cheer'],
    [6, -9, 'lean'],
    [12, -4, 'wave'],
    [19, -7, 'lean'],
  ] as [number, number, Mood][]
).map(([ahead, out, mood], i) => {
  const s = WRECK_CAMP.s + ahead;
  const off = canyonEdge(s) + WRECK_CAMP.out + out;
  const [x, z] = besideCanyon(s, off);
  return {
    at: [x, canyonProfile(s, off), z],
    yaw: canyonAt(s).yaw - Math.PI / 2 + 0.6 * Math.sin(i * 2.1),
    mood,
    armed: false,
    look: (i * 0.377 + 0.2) % 1,
    beat: (i * 0.618) % 1,
  };
});

/** The dome of glass over the gap: its middle, how wide, and the hole you fly out through, to each side
 * of straight ahead (radians) and how high it goes (radians up from level). */
export const GLASS = { s: CAVE.to + 34, up: -9, r: 88, hole: { side: 0.62, up: 0.74 } };
/** Whether a place on the glass (round from straight ahead, up from level) is broken out; `rough` is
 * -1 to 1, how the edge runs there. */
export const glassGone = (round: number, up: number, rough = 0) => {
  const a = Math.abs(Math.atan2(Math.sin(round), Math.cos(round)));
  return (a / GLASS.hole.side) ** 2 + (up / GLASS.hole.up) ** 2 < (1 + 0.3 * rough) ** 2;
};
/** Where it would stand in the mine's own mouth, behind. */
export const glassBehind = (round: number) => Math.cos(round) < -0.36;

/** People crossing the sand with packs: along which stretch, on which side, how many. */
export interface Party {
  from: number;
  to: number;
  side: Side;
  many: number;
}
export const PARTIES: Party[] = [
  { from: 330, to: 385, side: -1, many: 3 },
  { from: 1012, to: 1072, side: 1, many: 4 },
  { from: 1665, to: 1735, side: -1, many: 3 },
  { from: 2950, to: 3035, side: 1, many: 5 },
  { from: 3560, to: 3630, side: 1, many: 4 },
  { from: 3845, to: 3910, side: -1, many: 2 },
  { from: 7430, to: 7510, side: 1, many: 4 },
];
/** Metres a second on foot, from one of them to the next, and how near you make them stop. */
export const STROLL = { pace: 1.9, apart: 4.2, near: 165 };

/** Where one of a party is after walking `t` seconds: they go to the end of their stretch and back. */
export function walkerAt(p: Party, i: number, t: number) {
  const long = p.to - p.from;
  const gone = (t * STROLL.pace + (p.many - i) * STROLL.apart) % (long * 2);
  const back = gone > long;
  const s = p.from + (back ? long * 2 - gone : gone);
  const off = p.side * (canyonHalf(s) * 0.68 + 3 * Math.sin(s * 0.06 + i * 2.2) + (i % 2) * 1.8);
  const [x, z] = besideCanyon(s, off);
  const { yaw } = canyonAt(s);
  return {
    x,
    y: canyonProfile(s, off),
    z,
    s,
    off,
    yaw: (back ? yaw + Math.PI : yaw) % TAU,
  };
}

/** How hard the dust storm blows for somebody `way` metres into a race of so many laps: nothing until the
 * last one; there it rises over the first stretch and stays. */
export function galeAt(way: number, lap: number, laps = 2): number {
  const u = Math.max(0, Math.min(1, (way - lap * (laps - 1) - 40) / 900));
  return u * u * (3 - 2 * u);
}

/** Where the little robots play on the way (docs/specs/drive-small-robots.md): off the racing line, clear
 * of the fires, the low pipes and the people on foot. They run up the scree on their own side. */
export const CANYON_PLAY = (
  [
    [600, 1],
    [1340, -1],
    [2310, 1],
    [7380, -1],
  ] as const
).map(([s, side]) => ({
  s,
  at: besideCanyon(s, side * 20),
  yaw: canyonAt(s).yaw,
  flee: { side, off: canyonEdge(s) + 3 - 20 },
}));
