/**
 * Dalí's walk over the dunes of Mars, and what he paints (docs/specs/drive-dali.md). He strolls round
 * a wide circle with his anteater. When you come near he does one thing after another: he paints an
 * egg that falls to the sand; he taps his pet with his sword, it grows, and he rides it round,
 * painting eggs into the sky; he paints a door that stays open while you are about. Pure: no
 * three.js.
 */

import {
  dropEgg,
  type Eggs,
  freeSand,
  freeSky,
  hangEgg,
  MIDDLE,
  SAND_SLOTS,
  SKY_SLOTS,
} from './dali-eggs';
import type { Post } from './lizard-land';
import type { Land, Vec2 } from './lizard-ride';

/** How much bigger than life he, his pet and his door are, so you know him from a lizard's back. */
export const SCALE = 1.6;
/** One step on the ground, before the scale (m), and the share of a cycle a foot is down. */
export const STRIDE = 0.62;
const DOWN = 0.6;
/** How far a whole cycle takes him (m). */
export const CYCLE = (STRIDE / DOWN) * SCALE;
/** Half the door's width and height, and how far off the sand it hangs, before the scale (m). */
export const DOOR = { half: 0.76, tall: 1.56, off: 0.14 };

/** The circle he walks: its middle, its radius (m) and his pace (m/s). */
export const ROUND = { at: MIDDLE, r: 16, pace: 1.5 };
/** On his great pet: how much it grows, the circle it goes round (m) and its pace (m/s). */
export const GREAT = { size: 3.3, r: 22, pace: 2.6 };
/** How near you come before he paints an egg or rides, and before he paints a door (far enough that a
 * lizard at a run can still stop for it), how far before the door goes, and how near to step in (m). */
export const NEAR = { see: 170, paint: 65, leave: 110, step: 28 };
/** Seconds to turn to his canvas, to paint a door, to fade it, how long it waits for you to come, and
 * until he begins the next thing. Then: to draw an egg and for it to become real; to tap his pet, for
 * it to grow, for a ride, between two eggs of it, and to come down again. */
export const TIME = {
  turn: 1.2,
  paint: 4.5,
  fade: 1.6,
  hold: 40,
  rest: 5,
  egg: 2.2,
  real: 2.2,
  tap: 1.5,
  grow: 2.4,
  ride: 44,
  gap: 2.6,
  down: 2.4,
};
/** Before you, in this order, again and again. */
export const ACTS = ['egg', 'ride', 'egg', 'door'] as const;
/** The egg he paints on foot: how far before him and how high (m). */
const EASEL = { ahead: 5.4, high: 3.5 };

const smooth = (a: number, b: number, x: number) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** Where a foot is through one cycle: on the ground for three fifths of it, going back. */
export function footAt(cycle: number): { y: number; z: number; tilt: number; heel: number } {
  const p = cycle - Math.floor(cycle);
  if (p < DOWN) {
    const off = Math.max(0, (p - 0.42) / (DOWN - 0.42)) ** 1.6;
    const tilt = p < 0.09 ? -0.3 * (1 - p / 0.09) : 0.55 * off;
    return { y: 0, z: STRIDE * (0.5 - p / DOWN), tilt, heel: off };
  }
  const u = (p - DOWN) / (1 - DOWN);
  return {
    y: 0.1 * Math.sin(Math.PI * u),
    z: STRIDE * (smooth(0, 1, u) - 0.5),
    tilt: 0.55 * (1 - smooth(0, 0.55, u)) - 0.3 * smooth(0.5, 1, u),
    heel: 1 - smooth(0, 0.6, u),
  };
}

export interface Door {
  pos: Vec2;
  /** The way its front faces. */
  yaw: number;
}

/** An egg while he paints it: its place among the slots, and where its middle is. */
export interface Work {
  sky: boolean;
  slot: number;
  pos: Vec2;
  high: number;
  half: number;
  /** The way its face is turned, to you. */
  yaw: number;
  since: number;
}

export interface Stroll {
  /** On foot: he walks; turns to his canvas and paints a door, that is open, and fades; or paints an
   * egg. With his pet: he taps it, it grows, he rides, and he comes down. */
  mode: 'walk' | 'turn' | 'paint' | 'open' | 'fade' | 'egg' | 'tap' | 'grow' | 'ride' | 'down';
  /** Seconds in this mode. */
  since: number;
  pos: Vec2;
  yaw: number;
  /** How much he is walking, 0 to 1, and how far he has walked (m). */
  walk: number;
  far: number;
  /** How far round his circle he is (radians). */
  round: number;
  /** Seconds until he may paint again. */
  rest: number;
  door: Door | null;
  /** What he does next, in ACTS. */
  act: number;
  /** The egg he is painting. */
  work: Work | null;
  /** How big his pet is (1 as ever), and how wide the circle is that they go round now (m). */
  size: number;
  r: number;
}
export type StrollEvent = 'paint' | 'open' | 'egg' | 'tap' | 'ride';

const onRound = (a: number, r = ROUND.r): Vec2 => [
  ROUND.at[0] + Math.sin(a) * r,
  ROUND.at[1] + Math.cos(a) * r,
];

export function newStroll(round = 0): Stroll {
  return {
    mode: 'walk',
    since: 0,
    pos: onRound(round),
    yaw: round + Math.PI / 2,
    walk: 1,
    far: 0,
    round,
    rest: 0,
    door: null,
    act: 0,
    work: null,
    size: 1,
    r: ROUND.r,
  };
}

const away = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const between = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** How far the door is drawn, and how far it stands open: each 0 to 1. */
export function doorOf(s: Stroll): { drawn: number; open: number } {
  if (s.mode === 'paint') return { drawn: s.since / TIME.paint, open: 0 };
  if (s.mode === 'open') return { drawn: 1, open: smooth(0, 0.9, s.since) };
  if (s.mode === 'fade') {
    const left = 1 - s.since / TIME.fade;
    return { drawn: left, open: left };
  }
  return { drawn: 0, open: 0 };
}

/** The point he is drawing, on the door: from -1 to 1 across and up. Up the side he stands
 * on, over the top and down the other. */
export function strokeAt(k: number): Vec2 {
  const { half, tall } = DOOR;
  const all = 4 * tall + 2 * half;
  const l = Math.max(0, Math.min(1, k)) * all;
  if (l < 2 * tall) return [-1, -1 + l / tall];
  if (l < 2 * tall + 2 * half) return [-1 + (l - 2 * tall) / half, 1];
  return [1, 1 - (l - 2 * tall - 2 * half) / tall];
}

/** Whether you, standing here, may step through. */
export const mayStep = (s: Stroll, you: Vec2) =>
  s.mode === 'open' && !!s.door && away(s.door.pos, you) < NEAR.step;

function go(s: Stroll, mode: Stroll['mode']) {
  s.mode = mode;
  s.since = 0;
}

/** He turns side on to you, his sword arm on your side, and the door will stand ahead of him, to
 * your right, its front to you. */
function setUp(s: Stroll, you: Vec2) {
  const facing = Math.atan2(you[0] - s.pos[0], you[1] - s.pos[1]);
  const yaw = facing + Math.PI / 2;
  const ahead = 2.55 * SCALE;
  s.door = {
    pos: [s.pos[0] + Math.sin(yaw) * ahead, s.pos[1] + Math.cos(yaw) * ahead],
    yaw: facing,
  };
  go(s, 'turn');
}

/** How far an egg is drawn, and how far it has become real: each 0 to 1. */
export const workOf = (w: Work): { drawn: number; real: number } => ({
  drawn: Math.min(1, w.since / TIME.egg),
  real: smooth(TIME.egg, TIME.egg + TIME.real, w.since),
});

/** How far up on his pet he is: 0 beside it, 1 in the saddle. */
export function upOf(s: Stroll): number {
  if (s.mode === 'ride') return 1;
  if (s.mode === 'grow') return smooth(0.35, 0.95, s.since / TIME.grow);
  if (s.mode === 'down') return 1 - smooth(0.05, 0.6, s.since / TIME.down);
  return 0;
}

/** His great pet, for you to bump into: two rounds, over its shoulders and its hips. */
export function petPosts(s: Stroll, floor: Land['floor']): Post[] {
  if (s.size < 1.5) return [];
  const m = SCALE * s.size;
  return [0.3, -0.3].map((d) => {
    const [x, z] = [s.pos[0] + Math.sin(s.yaw) * d * m, s.pos[1] + Math.cos(s.yaw) * d * m];
    return { x, z, r: 0.24 * m, top: floor(x, z) + 0.75 * m };
  });
}

/** He goes on round his circle, at this pace. */
function wander(s: Stroll, land: Land, pace: number, dt: number) {
  s.round += (pace / s.r) * s.walk * dt;
  const want = onRound(s.round, s.r);
  const [x, z] = land.hold(want, 0.6 * s.size, land.floor(...want));
  s.far += Math.hypot(x - s.pos[0], z - s.pos[1]);
  s.pos = [x, z];
  s.yaw += between(s.yaw, s.round + Math.PI / 2) * (1 - Math.exp(-4 * dt));
}

/** What he begins now, with you this near; what cannot be is passed over. */
function begin(s: Stroll, eggs: Eggs, you: Vec2, near: number): StrollEvent | null {
  if (near > NEAR.see) return null;
  for (let i = 0; i < ACTS.length; i++) {
    const act = ACTS[s.act];
    s.act = (s.act + 1) % ACTS.length;
    if (act === 'ride') {
      go(s, 'tap');
      return 'tap';
    }
    if (act === 'door' && near < NEAR.paint) {
      setUp(s, you);
      return 'paint';
    }
    const slot = act === 'egg' ? freeSand(eggs, s.round) : -1;
    if (slot < 0) continue;
    const { pos, half } = SAND_SLOTS[slot];
    const way = Math.atan2(pos[0] - s.pos[0], pos[1] - s.pos[1]);
    const at: Vec2 = [
      s.pos[0] + Math.sin(way) * EASEL.ahead,
      s.pos[1] + Math.cos(way) * EASEL.ahead,
    ];
    s.work = { sky: false, slot, pos: at, high: EASEL.high, half, yaw: facing(at, you), since: 0 };
    go(s, 'egg');
    return 'egg';
  }
  return null;
}
const facing = (from: Vec2, to: Vec2) => Math.atan2(to[0] - from[0], to[1] - from[1]);

/** Riding, he paints one egg into the sky after another. */
function skyWork(s: Stroll, eggs: Eggs, you: Vec2, dt: number) {
  const w = s.work;
  if (w) {
    w.since += dt;
    if (w.since < TIME.egg + TIME.real) return;
    hangEgg(eggs, w.slot);
    s.work = null;
    s.rest = TIME.gap;
    return;
  }
  // None is begun that he could not finish.
  if (s.rest > 0 || s.since > TIME.ride - TIME.egg - TIME.real) return;
  const slot = freeSky(eggs, s.round);
  if (slot < 0) return;
  const { pos, high, half } = SKY_SLOTS[slot];
  s.work = { sky: true, slot, pos, high, half, yaw: facing(pos, you), since: 0 };
}

/** One moment on. What it returns is worth telling. */
export function stepStroll(
  s: Stroll,
  eggs: Eggs,
  land: Land,
  you: Vec2,
  dt: number,
): StrollEvent | null {
  s.since += dt;
  s.rest = Math.max(0, s.rest - dt);
  const near = away(s.pos, you);
  const goes = s.mode === 'walk' || s.mode === 'ride';
  s.walk += ((goes ? 1 : 0) - s.walk) * (1 - Math.exp(-(s.mode === 'ride' ? 1.2 : 5) * dt));
  // The circle widens and narrows as slowly as he can walk it.
  const wide = s.mode === 'ride' ? GREAT.r : ROUND.r;
  if (goes) s.r += Math.max(-0.5 * dt, Math.min(0.5 * dt, wide - s.r));
  if (s.mode === 'walk') {
    wander(s, land, ROUND.pace, dt);
    return s.rest > 0 ? null : begin(s, eggs, you, near);
  }
  if (s.mode === 'ride') {
    wander(s, land, GREAT.pace, dt);
    skyWork(s, eggs, you, dt);
    if (s.since > TIME.ride) go(s, 'down');
    return null;
  }
  const canvas = s.work?.pos ?? s.door?.pos;
  if (canvas) s.yaw += between(s.yaw, facing(s.pos, canvas)) * (1 - Math.exp(-4 * dt));
  if (s.mode === 'egg' && s.work) {
    if (s.since > TIME.turn) s.work.since += dt;
    if (s.work.since < TIME.egg + TIME.real) return null;
    dropEgg(eggs, s.work.slot, { pos: s.work.pos, high: s.work.high });
    s.work = null;
    walkOn(s);
  } else if (s.mode === 'tap' && s.since > TIME.tap) go(s, 'grow');
  else if (s.mode === 'grow') {
    s.size = 1 + (GREAT.size - 1) * swell(s.since / TIME.grow);
    if (s.since < TIME.grow) return null;
    s.size = GREAT.size;
    s.rest = 1.5;
    go(s, 'ride');
    return 'ride';
  } else if (s.mode === 'down') {
    s.size = GREAT.size - (GREAT.size - 1) * smooth(0.3, 1, s.since / TIME.down);
    if (s.since > TIME.down) walkOn(s);
  } else if (s.mode === 'turn' && s.since > TIME.turn) go(s, 'paint');
  else if (s.mode === 'paint' && s.since > TIME.paint) {
    go(s, 'open');
    return 'open';
  } else if (s.mode === 'open') {
    const tired = s.since > TIME.hold && near > NEAR.step;
    if (near > NEAR.leave || tired) go(s, 'fade');
  } else if (s.mode === 'fade' && s.since > TIME.fade) {
    s.door = null;
    walkOn(s);
  }
  return null;
}
/** It grows past its size and settles back. */
const swell = (u: number) =>
  smooth(0, 0.75, u) * (1 + 0.12 * Math.sin(Math.PI * smooth(0.5, 1, u)));
function walkOn(s: Stroll) {
  s.rest = TIME.rest;
  go(s, 'walk');
}

/** You came back out: the door goes, and he walks on. */
export function closeDoor(s: Stroll) {
  if (s.door && s.mode !== 'fade') go(s, 'fade');
}
