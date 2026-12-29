/**
 * The little ones on a road (docs/specs/drive-small-robots.md). Asked 2026-12-28: "They play with stuff
 * on the road. Gathering objects and run out when u approach." They carry what lies about to a heap,
 * throw some of it in the air on the way, kick the heap over once it is all there, and begin again.
 * Come near and each runs off the road, with whatever it is holding. Pure: no three.js.
 */

import { newPal, type Pal, stride, type Vec2 } from './small-follow';
import type { Gait } from './small-gaits';

/** A place on a road, in the world, and which way the road runs there (0 is +z). */
export interface RoadSpot {
  at: Vec2;
  yaw: number;
  /** Where they run, on a wide road: all to this side (1 is its left), that far from `at` (m). */
  flee?: { side: 1 | -1; off: number };
}
export const THINGS = ['wheel', 'can', 'cog', 'pipe', 'ball'] as const;

export interface Thing {
  kind: (typeof THINGS)[number];
  pos: Vec2;
  /** How high it is over where it rests (m), and how fast it goes. */
  up: number;
  vel: [number, number, number];
  spin: number;
  /** Who has it. */
  by: number | null;
  heaped: boolean;
}
export interface Kid {
  pal: Pal;
  gait: Gait;
  does: 'look' | 'fetch' | 'pick' | 'toss' | 'carry' | 'flee' | 'hide';
  /** What it is after, or has. */
  thing: number | null;
  /** Seconds left of what it does, where that has an end. */
  left: number;
  to: Vec2;
}
export interface Play {
  spot: RoadSpot;
  kids: Kid[];
  things: Thing[];
}
/** Whoever is on the road. */
export interface Comer {
  pos: readonly [number, number];
  speed: number;
}

/**
 * Metres, seconds. They run from nearer than `near`, and from as far as you come in `warn` seconds; they
 * come back once you have been farther than that for `calm` seconds. They run `run`, and faster from
 * somebody fast, up to `most`.
 */
export const PLAY = {
  near: 11,
  warn: 2.4,
  run: 7,
  most: 13,
  off: 12,
  calm: 3,
  wide: 3.4,
  long: 6,
  toss: 0.85,
};
const FALL = 6;

/** From across and along the road into the world. */
const onRoad = ({ at, yaw }: RoadSpot, across: number, along: number): Vec2 => [
  at[0] + Math.cos(yaw) * across + Math.sin(yaw) * along,
  at[1] - Math.sin(yaw) * across + Math.cos(yaw) * along,
];
const across = ({ at, yaw }: RoadSpot, p: Vec2) =>
  (p[0] - at[0]) * Math.cos(yaw) - (p[1] - at[1]) * Math.sin(yaw);
const far = (a: readonly [number, number], b: readonly [number, number]) =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);

export function newPlay(spot: RoadSpot, gaits: readonly Gait[], rand: () => number): Play {
  const about = () => onRoad(spot, (rand() * 2 - 1) * PLAY.wide, (rand() * 2 - 1) * PLAY.long);
  return {
    spot,
    kids: gaits.map((gait, i) => {
      const at = about();
      return {
        pal: newPal(at, rand() * 6, i * 2.3),
        gait,
        does: 'look',
        thing: null,
        left: i * 0.6,
        to: at,
      };
    }),
    things: THINGS.map((kind) => ({
      kind,
      pos: about(),
      up: 0,
      vel: [0, 0, 0],
      spin: rand() * 6,
      by: null,
      heaped: false,
    })),
  };
}

/** Whether they run from somebody there. */
export const scared = (spot: RoadSpot, you: Comer) =>
  far(spot.at, you.pos) < PLAY.near + Math.abs(you.speed) * PLAY.warn;

/** The heap flies apart. */
function kickOver(play: Play, rand: () => number) {
  for (const t of play.things) {
    if (!t.heaped) continue;
    const a = rand() * Math.PI * 2;
    const v = 1.6 + rand() * 2.2;
    t.heaped = false;
    t.vel = [Math.sin(a) * v, 2.4 + rand() * 1.4, Math.cos(a) * v];
  }
}

function fly(t: Thing, dt: number) {
  if (t.up <= 0 && t.vel[1] <= 0) return;
  t.pos = [t.pos[0] + t.vel[0] * dt, t.pos[1] + t.vel[2] * dt];
  t.vel[1] -= FALL * dt;
  t.up = Math.max(0, t.up + t.vel[1] * dt);
  t.spin += 5 * dt;
  if (t.up === 0) t.vel = [0, 0, 0];
}

/** What it does next, when it has nothing to do. */
function choose(play: Play, k: Kid, i: number, rand: () => number) {
  const free = play.things
    .map((t, n) => ({ t, n }))
    .filter(
      ({ t, n }) =>
        !t.heaped &&
        t.by === null &&
        t.up === 0 &&
        !play.kids.some((o) => o !== k && o.thing === n),
    )
    .sort((a, b) => far(a.t.pos, k.pal.pos) - far(b.t.pos, k.pal.pos));
  if (free.length) {
    k.does = 'fetch';
    k.thing = free[0].n;
    return;
  }
  k.does = 'look';
  k.left = 0.8 + rand();
  // All of it is there: the first one kicks it over.
  if (i === 0 && play.things.every((t) => t.heaped)) kickOver(play, rand);
}

export function stepPlay(
  play: Play,
  you: Comer,
  dt: number,
  rand: () => number = Math.random,
  hold?: (p: Vec2) => Vec2,
) {
  const { spot, kids, things } = play;
  const run = scared(spot, you);
  const pace = Math.min(PLAY.most, PLAY.run + Math.abs(you.speed) * 0.15);
  for (const t of things) if (t.by === null) fly(t, dt);
  kids.forEach((k, i) => {
    const { pal, gait } = k;
    pal.t += dt;
    const thing = k.thing === null ? null : things[k.thing];
    if (run && k.does !== 'flee' && k.does !== 'hide') {
      // Off its own side of the road; from the middle, away from you. What it only went for, it leaves.
      const x = across(spot, pal.pos);
      const mine = Math.sign(Math.abs(x) > 0.5 ? x : -across(spot, [...you.pos]) || i - 0.5);
      const { side, off } = spot.flee ?? { side: mine, off: PLAY.off };
      const on =
        (pal.pos[0] - spot.at[0]) * Math.sin(spot.yaw) +
        (pal.pos[1] - spot.at[1]) * Math.cos(spot.yaw);
      k.to = onRoad(spot, side * (off + i * 1.4), on + (i - 1) * 2);
      k.does = 'flee';
      if (thing && thing.by !== i) k.thing = null;
      if (thing) thing.up = 0;
    }
    let [to, speed, face]: [Vec2, number, number | undefined] = [pal.pos, 0, undefined];
    const there = (at: Vec2, near: number) => far(at, pal.pos) < near;
    k.left -= dt;
    switch (k.does) {
      case 'look':
        if (k.left <= 0) choose(play, k, i, rand);
        break;
      case 'fetch':
        if (!thing || thing.by !== null) k.does = 'look';
        else if (there(thing.pos, 0.42)) {
          k.does = 'pick';
          k.left = 0.6;
        } else [to, speed] = [thing.pos, gait.pace * 1.7];
        break;
      case 'pick':
        if (k.left > 0 || !thing) break;
        thing.by = i;
        k.does = rand() < 0.6 ? 'toss' : 'carry';
        k.left = PLAY.toss * (2 + Math.floor(rand() * 3));
        break;
      case 'toss': {
        if (!thing) break;
        // Up and into its hands again.
        const u = (Math.max(0, k.left) / PLAY.toss) % 1;
        thing.up = 4 * 0.55 * u * (1 - u);
        thing.spin += 7 * dt;
        if (k.left > 0) break;
        thing.up = 0;
        k.does = 'carry';
        break;
      }
      case 'carry':
        if (there(spot.at, 0.75)) {
          if (thing) {
            thing.by = null;
            thing.heaped = true;
            // Round the middle, one beside the other.
            const n = things.filter((t) => t.heaped).length;
            thing.pos = [
              spot.at[0] + Math.sin(n * 2.4) * 0.24,
              spot.at[1] + Math.cos(n * 2.4) * 0.24,
            ];
          }
          k.thing = null;
          k.does = 'look';
          k.left = 0.4 + rand() * 0.8;
        } else [to, speed] = [spot.at, gait.pace * 1.3];
        break;
      case 'flee':
        if (there(k.to, 0.8) || pal.stuck > 0.6) {
          k.does = 'hide';
          k.left = PLAY.calm;
        } else [to, speed] = [k.to, pace];
        break;
      case 'hide':
        // It watches you go by.
        face = Math.atan2(you.pos[0] - pal.pos[0], you.pos[1] - pal.pos[1]);
        if (run) k.left = PLAY.calm;
        else if (k.left <= 0) k.does = k.thing === null ? 'look' : 'carry';
        break;
    }
    stride(pal, gait, to, speed, dt, hold, face);
    if (thing?.by === i) thing.pos = [...pal.pos];
  });
}
