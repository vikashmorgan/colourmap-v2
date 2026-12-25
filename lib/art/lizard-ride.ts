/**
 * Riding the robot lizard over the dunes of Mars (docs/specs/drive-lizard.md). Pure rules: no
 * three.js. You steer with one hand and shoot with the other, so the gun finds its own way to a crab
 * anywhere round you while the lizard keeps running where you point it. The crabs, the guns and
 * their numbers are the mothership's (space-crabs.ts); here they dig themselves out of the sand.
 */

import { PLAN, REST, spineAt, strideAt } from './lizard';
import {
  BACK_TIME,
  CRABS,
  type Crab,
  type CrabEvent,
  type CrabKind,
  GUNS,
  type GunBolt,
  type GunId,
  lineHits,
  otherGun,
  POP_TIME,
  SNAP_AT,
  SNAP_TIME,
  type Vec3,
  waveOf,
} from './space-crabs';

export type Vec2 = [number, number];

/** The ground you ride on. */
export interface Land {
  /** The sand's height at a place. */
  floor(x: number, z: number): number;
  /** Where something `r` wide really ends up: out of the rocks, and inside the open dunes. `y` is how
   * high it is, for what it may pass over. */
  hold(p: Vec2, r: number, y?: number): Vec2;
}

export const RUN = 26;
export const BACK_UP = 3.5;
const PICK_UP = 13;
const BRAKE = 20;
/** Radians a second it turns, at a walk and flat out. */
const TURN = { slow: 1.7, fast: 0.95 };
export const LEAP = 11.5;
/** Held down, Leap gathers this much more spring, in this many seconds. */
export const GATHER = { more: 0.75, time: 0.8 };
/** The ground may fall away this far in a step before the lizard is flying (m). */
const BRINK = 1.3;
export const FALL = 21;
export const WALK = 6.5;
const WALK_TURN = 2.6;
/** From the shoulders back to where you sit, and up from the sand to your gun. */
export const SEAT = { back: 1.55, gun: 4 };
/** How near its side you stand to climb on, and how slow it goes to let you off. */
export const REACH = 5.5;
export const HOP_OFF = 5;
/** It follows you when you walk further off than this, and stops this near. */
export const FOLLOW = { far: 16, near: 6 };

export const RANGE = 90;
/** Bolts fly faster out here, or a running lizard would catch them up. */
const BOLT = GUNS.machine.speed + RUN;
/** The gun hand reaches this far round from straight ahead, either way (radians). */
export const SWING = 2.2;
export const FIRST_WAIT = 7;
export const NEXT_WAIT = 14;
export const MAX_OUT = 6;
const DIG_GAP = 0.45;
/** How deep a crab starts under the sand, and how fast it comes up. */
export const DEEP = 2.8;
const DIG_SPEED = 6.5;
/** Out here crabs run faster than in the hangar. */
const HASTE = 1.7;
/** Left this far behind, a crab digs in again and comes up ahead. */
export const LOST = 130;
/** From this speed the lizard runs a small crab over. */
export const TRAMPLE = 10;

/** Up on its back legs it walks, and turns quicker than on four. */
export const UPRIGHT = { run: 10, turn: 2.4, time: 0.55 };
/** Its front claws, when it stands up: one swipe after the other, each landing `at` of the way in. */
export const CLAW = { time: 0.4, at: 0.45, reach: 6.2, wide: 1.25, damage: 3, kick: 13 };
/** What it spits while Fire is held: seconds between, on four feet and on two, and what a ball does
 * to every crab within `blast` metres of where it bursts. */
export const SPIT = {
  every: { four: 1.6, two: 0.7 },
  speed: 46,
  range: 80,
  blast: 4.2,
  damage: 5,
  kick: 11,
};
/** A kickflip: the lizard rolls once right round under you, in this long. */
export const FLIP = { time: 0.7, up: 8 };
/** From the end of its neck out to its mouth (m). */
const SNOUT = 1.5;

export interface FireBall extends GunBolt {
  /** Seconds since it left the mouth. */
  age: number;
}

export type RideEvent =
  | CrabEvent
  | { type: 'stand'; up: boolean }
  | { type: 'swipe'; side: 1 | -1; hit: boolean }
  | { type: 'spit'; id: number; from: Vec3 }
  | { type: 'burn'; pos: Vec3 }
  | { type: 'flip' }
  | { type: 'leap' }
  | { type: 'touch'; pos: Vec3; hard: number }
  | { type: 'dig'; pos: Vec3; kind: CrabKind }
  | { type: 'mount' }
  | { type: 'dismount' };

export interface RidePad {
  /** -1 left to 1 right, and -1 back to 1 forward. */
  x: number;
  y: number;
  fire: boolean;
}
export const STILL: RidePad = { x: 0, y: 0, fire: false };

export interface Ride {
  riding: boolean;
  /** The lizard: its shoulders over the sand, and the way it faces. */
  lizard: {
    pos: Vec2;
    y: number;
    vy: number;
    yaw: number;
    speed: number;
    /** Radians a second, + to its left. */
    turn: number;
    air: boolean;
    /** Leap is held: how much spring it has gathered, 0 to 1; null when it is not. */
    load: number | null;
    /** How fast the ground lifts it (m/s). */
    rise: number;
    /** Strides taken. */
    phase: number;
    /** Told to go on its back legs, and how far up it is, 0 to 1. */
    up: boolean;
    stand: number;
    /** Its claws: which paw swipes (+1 its left), and seconds into the swipe; null when they rest. */
    claw: { side: 1 | -1; t: number } | null;
    /** Seconds until it can spit again. */
    spit: number;
    /** How far through a kickflip it is, 0 to 1; null when it is not in one. */
    flip: number | null;
    /** It has done its flip in this leap. */
    flipped: boolean;
  };
  /** You, on foot. */
  you: { pos: Vec2; yaw: number; speed: number };
  gun: GunId;
  cool: number;
  /** Where the gun points: from the way you face (+ to the left), and down. */
  aim: { yaw: number; tilt: number };
  target: number | null;
  wave: number;
  /** Seconds until the next wave, or -1 while one is on. */
  wait: number;
  queue: CrabKind[];
  digIn: number;
  crabs: Crab[];
  bolts: GunBolt[];
  balls: FireBall[];
  nextId: number;
  popped: number;
  events: RideEvent[];
  rand: () => number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const toward = (v: number, to: number, by: number) => v + clamp(to - v, -by, by);
const ease = (v: number, to: number, k: number, dt: number) =>
  v + (to - v) * (1 - Math.exp(-k * dt));

export function newRide(land: Land, at: Vec2, yaw: number, rand: () => number = Math.random): Ride {
  return {
    riding: true,
    lizard: {
      pos: at,
      y: land.floor(...at),
      vy: 0,
      yaw,
      speed: 0,
      turn: 0,
      air: false,
      load: null,
      rise: 0,
      phase: 0,
      up: false,
      stand: 0,
      claw: null,
      spit: 0,
      flip: null,
      flipped: false,
    },
    you: { pos: at, yaw, speed: 0 },
    gun: 'ray',
    cool: 0,
    aim: { yaw: 0, tilt: 0 },
    target: null,
    wave: 0,
    wait: FIRST_WAIT,
    queue: [],
    digIn: 0,
    crabs: [],
    bolts: [],
    balls: [],
    nextId: 1,
    popped: 0,
    events: [],
    rand,
  };
}

/** Where you sit: over the lizard's back. */
export function seatOf(r: Ride): Vec2 {
  const { pos, yaw } = r.lizard;
  return [pos[0] - Math.sin(yaw) * SEAT.back, pos[1] - Math.cos(yaw) * SEAT.back];
}

/** Where you are, on its back or on foot, and the way you face. */
export const youAt = (r: Ride): { pos: Vec2; yaw: number } =>
  r.riding ? { pos: seatOf(r), yaw: r.lizard.yaw } : { pos: r.you.pos, yaw: r.you.yaw };

/** How far from where you are the crabs meet you: the lizard is a big thing to walk round. */
const girthOf = (r: Ride) => (r.riding ? 1.6 : 0);

export function muzzleOf(r: Ride, land: Land): Vec3 {
  const { pos, yaw } = youAt(r);
  const a = yaw + r.aim.yaw;
  const up = r.riding ? r.lizard.y + SEAT.gun : land.floor(...pos) + 2;
  // From the right shoulder, out along the gun.
  return [
    pos[0] - Math.cos(yaw) * 0.45 + Math.sin(a) * 1.8,
    up,
    pos[1] + Math.sin(yaw) * 0.45 + Math.cos(a) * 1.8,
  ];
}

/** What the action button would do now, or null. */
export function actionOf(r: Ride): 'on' | 'off' | null {
  if (r.riding) return !r.lizard.air && Math.abs(r.lizard.speed) < HOP_OFF ? 'off' : null;
  const [x, z] = seatOf(r);
  return Math.hypot(r.you.pos[0] - x, r.you.pos[1] - z) < REACH ? 'on' : null;
}

/** Climbs on or gets off. Returns whether anything happened. */
export function act(r: Ride, land: Land): boolean {
  const what = actionOf(r);
  if (!what) return false;
  if (what === 'on') {
    r.riding = true;
    r.lizard.speed = 0;
    r.lizard.load = null;
    r.events.push({ type: 'mount' });
    return true;
  }
  const [x, z] = seatOf(r);
  const { yaw } = r.lizard;
  // Down on its left side, as one gets off a horse.
  r.you = {
    pos: land.hold([x + Math.cos(yaw) * 3.2, z - Math.sin(yaw) * 3.2], 0.6),
    yaw,
    speed: 0,
  };
  r.lizard.speed = 0;
  r.lizard.load = null;
  r.lizard.up = false;
  r.lizard.claw = null;
  r.riding = false;
  r.aim = { yaw: 0, tilt: 0 };
  r.events.push({ type: 'dismount' });
  return true;
}

/** Leap is pressed: it squats and gathers itself for as long as you hold. */
export function gather(r: Ride): boolean {
  if (!r.riding || r.lizard.air) return false;
  r.lizard.load = 0;
  return true;
}

/** Leap is let go: up it springs, higher the longer it was held. */
export function leap(r: Ride): boolean {
  const { load } = r.lizard;
  r.lizard.load = null;
  if (!r.riding || r.lizard.air) return false;
  r.lizard.air = true;
  r.lizard.up = false;
  r.lizard.flipped = false;
  r.lizard.vy = LEAP * (1 + GATHER.more * (load ?? 0)) + clamp(r.lizard.rise, 0, 5);
  r.events.push({ type: 'leap' });
  return true;
}

/** Up on its back legs, or down on all four again. */
export function standUp(r: Ride): boolean {
  const l = r.lizard;
  if (!r.riding || l.air) return false;
  l.up = !l.up;
  l.load = null;
  r.events.push({ type: 'stand', up: l.up });
  return true;
}

/** In the air: the lizard rolls right round under you, like a skateboard. Once a leap. */
export function kickflip(r: Ride): boolean {
  const l = r.lizard;
  if (!r.riding || !l.air || l.flipped) return false;
  l.flip = 0;
  l.flipped = true;
  // Enough height to come round before it lands.
  l.vy = Math.max(l.vy, FLIP.up);
  r.events.push({ type: 'flip' });
  return true;
}

export function swapGun(r: Ride): GunId {
  r.gun = otherGun(r.gun);
  return r.gun;
}

export const crabsLeft = (r: Ride) =>
  r.queue.length + r.crabs.filter((c) => c.state !== 'pop').length;

/* ── The lizard and you ────────────────────────────────────── */

function run(r: Ride, land: Land, x: number, y: number, dt: number) {
  const l = r.lizard;
  l.stand = toward(l.stand, l.up ? 1 : 0, dt / UPRIGHT.time);
  if (l.flip !== null) {
    l.flip += dt / FLIP.time;
    if (l.flip >= 1) l.flip = null;
  }
  const want = y >= 0 ? y * (l.up ? UPRIGHT.run : RUN) : y * BACK_UP;
  // Off the ground it keeps the speed it leapt with.
  if (!l.air)
    l.speed = toward(l.speed, want, (Math.abs(want) < Math.abs(l.speed) ? BRAKE : PICK_UP) * dt);
  const pace = clamp(Math.abs(l.speed) / RUN, 0, 1);
  const four = TURN.slow + (TURN.fast - TURN.slow) * pace;
  const rate = four + (UPRIGHT.turn - four) * l.stand;
  l.turn = ease(l.turn, -x * rate * (l.air ? 0.35 : 1), 7, dt);
  l.yaw = wrap(l.yaw + l.turn * dt);
  if (l.load !== null) l.load = Math.min(1, l.load + dt / GATHER.time);
  // Its speed is along the slope, so a climb covers less ground, and is harder work.
  const was = land.floor(...l.pos);
  let go = l.speed;
  if (!l.air) {
    const way = Math.sign(l.speed) * 1.5;
    const next = land.floor(l.pos[0] + Math.sin(l.yaw) * way, l.pos[1] + Math.cos(l.yaw) * way);
    const slope = (next - was) / 1.5;
    // Straight down is a brink it runs off.
    const grade = slope < -2.5 ? 0 : slope;
    go *= (1 - 0.3 * clamp(grade, 0, 1)) / Math.hypot(1, grade);
  }
  const to: Vec2 = [l.pos[0] + Math.sin(l.yaw) * go * dt, l.pos[1] + Math.cos(l.yaw) * go * dt];
  const at = land.hold(to, 2, l.y);
  const lost = Math.hypot(at[0] - to[0], at[1] - to[1]);
  // Something is in the way: it loses what speed the bump took.
  if (lost > 1e-6 && dt > 0) l.speed *= Math.max(0, 1 - (lost / dt / RUN) * 0.5);
  l.pos = at;
  // Turning on the spot it still picks up its feet.
  const steps = Math.abs(l.speed) + Math.abs(l.turn) * 1.6;
  if (!l.air) l.phase += (Math.sign(l.speed || 1) * steps * dt) / strideAt(pace);
  const floor = land.floor(...l.pos);
  if (l.air) {
    l.vy -= FALL * dt;
    l.y += l.vy * dt;
    if (l.vy < 0 && l.y <= floor) {
      r.events.push({
        type: 'touch',
        pos: [l.pos[0], floor, l.pos[1]],
        hard: clamp(-l.vy / 14, 0.3, 1.4),
      });
      l.air = false;
      l.flip = null;
      l.vy = 0;
      l.y = floor;
    }
    return;
  }
  const lift = dt > 0 ? (floor - was) / dt : 0;
  // Over a brink, or fast over the top of a climb, it flies on.
  const crest = l.rise > 6 && lift < l.rise - 7 && l.speed > 12;
  if (floor < was - BRINK || crest) {
    l.air = true;
    l.flipped = false;
    l.vy = clamp(l.rise, -6, 9);
    l.load = null;
    l.rise = 0;
    return;
  }
  l.rise = ease(l.rise, lift, 9, dt);
  l.y = floor + (l.y - was) * Math.exp(-14 * dt);
}

/** On its own it comes after you, and waits at your side. */
function follow(r: Ride, land: Land, dt: number) {
  const l = r.lizard;
  const dx = r.you.pos[0] - l.pos[0];
  const dz = r.you.pos[1] - l.pos[1];
  const d = Math.hypot(dx, dz);
  const going = l.speed > 0.5;
  if (d > FOLLOW.far || (going && d > FOLLOW.near + 2)) {
    const off = wrap(Math.atan2(dx, dz) - l.yaw);
    const y = Math.abs(off) > 1.2 ? 0.12 : clamp((d - FOLLOW.near) / 40, 0.15, 0.7);
    run(r, land, clamp(-off * 2, -1, 1), y, dt);
  } else run(r, land, 0, 0, dt);
}

/* ── The gun ───────────────────────────────────────────────── */

const middle = (c: Crab): Vec3 => [c.pos[0], c.y + CRABS[c.kind].mid, c.pos[1]];

/** The crab the gun would shoot: near ones first, and those ahead before those behind. */
export function findTarget(r: Ride): Crab | null {
  const { pos, yaw } = youAt(r);
  let best: Crab | null = null;
  let score = Number.POSITIVE_INFINITY;
  for (const c of r.crabs) {
    if (c.state === 'pop') continue;
    const dx = c.pos[0] - pos[0];
    const dz = c.pos[1] - pos[1];
    const d = Math.hypot(dx, dz);
    const off = Math.abs(wrap(Math.atan2(dx, dz) - yaw));
    if (d > RANGE || off > SWING) continue;
    // It stays on the one it has unless another is clearly better.
    const s = d * (1 + off * 0.6) * (c.id === r.target ? 0.75 : 1);
    if (s < score) {
      best = c;
      score = s;
    }
  }
  return best;
}

const along = (p: Vec3, d: Vec3, t: number): Vec3 => [
  p[0] + d[0] * t,
  p[1] + d[1] * t,
  p[2] + d[2] * t,
];

/** How far a shot goes before it meets the sand. */
export function sandAt(land: Land, from: Vec3, dir: Vec3): number {
  const under = (t: number) => {
    const p = along(from, dir, t);
    return p[1] < land.floor(p[0], p[2]);
  };
  for (let t = 4; t <= RANGE; t += 4) {
    if (!under(t)) continue;
    let [lo, hi] = [t - 4, t];
    for (let i = 0; i < 6; i++) {
      const mid = (lo + hi) / 2;
      if (under(mid)) hi = mid;
      else lo = mid;
    }
    return hi;
  }
  return RANGE;
}

function hurt(
  r: Ride,
  c: Crab,
  dir: Vec3,
  at: Vec3,
  g: { damage: number; kick: number } = GUNS[r.gun],
) {
  c.hp -= g.damage;
  c.hurt = 1;
  const heavy = c.kind === 'brute' ? 0.25 : 1;
  c.push = [c.push[0] + dir[0] * g.kick * heavy, c.push[1] + dir[2] * g.kick * heavy];
  r.events.push({ type: 'hit', pos: at, gun: r.gun, id: c.id });
  if (c.hp <= 0) burst(c);
}

const burst = (c: Crab) => {
  c.state = 'pop';
  c.since = 0;
};

function aimGun(r: Ride, land: Land, target: Crab | null, dt: number) {
  let yaw = 0;
  let tilt = 0;
  if (target) {
    const you = youAt(r);
    const m = middle(target);
    yaw = wrap(Math.atan2(m[0] - you.pos[0], m[2] - you.pos[1]) - you.yaw);
    const from = muzzleOf(r, land);
    tilt = Math.atan2(from[1] - m[1], Math.max(1, Math.hypot(m[0] - from[0], m[2] - from[2])));
  }
  // Quick onto a crab; once it is gone the arm comes back at its own pace.
  const k = target ? 16 : 3;
  r.aim.yaw = ease(r.aim.yaw, clamp(yaw, -SWING, SWING), k, dt);
  r.aim.tilt = ease(r.aim.tilt, clamp(tilt, -0.7, 1), k, dt);
}

function shoot(r: Ride, land: Land, target: Crab | null) {
  const g = GUNS[r.gun];
  const from = muzzleOf(r, land);
  const a = youAt(r).yaw + r.aim.yaw;
  let dir: Vec3 = [Math.sin(a), 0, Math.cos(a)];
  if (target) {
    const m = middle(target);
    const d = Math.hypot(m[0] - from[0], m[1] - from[1], m[2] - from[2]) || 1;
    dir = [(m[0] - from[0]) / d, (m[1] - from[1]) / d, (m[2] - from[2]) / d];
  }
  if (g.spread > 0) {
    const s = (r.rand() - 0.5) * 2 * g.spread;
    dir = [dir[0] + dir[2] * s, dir[1] + (r.rand() - 0.5) * g.spread, dir[2] - dir[0] * s];
    const l = Math.hypot(...dir);
    dir = [dir[0] / l, dir[1] / l, dir[2] / l];
  }
  const len = sandAt(land, from, dir);
  r.events.push({ type: 'shot', gun: r.gun, from, to: along(from, dir, len) });
  if (g.speed > 0) {
    r.bolts.push({ id: r.nextId++, pos: from, dir, left: len });
    return;
  }
  for (const c of r.crabs) {
    if (c.state === 'pop') continue;
    const t = lineHits(from, dir, len, c);
    if (t !== null) hurt(r, c, dir, along(from, dir, t));
  }
  if (len < RANGE) r.events.push({ type: 'wall', pos: along(from, dir, len), gun: r.gun });
}

function flyBolts(r: Ride, dt: number) {
  r.bolts = r.bolts.filter((b) => {
    const step = Math.min(b.left, BOLT * dt);
    let first: { c: Crab; t: number } | null = null;
    for (const c of r.crabs) {
      if (c.state === 'pop') continue;
      const t = lineHits(b.pos, b.dir, step, c);
      if (t !== null && (!first || t < first.t)) first = { c, t };
    }
    if (first) {
      hurt(r, first.c, b.dir, along(b.pos, b.dir, first.t));
      return false;
    }
    b.pos = along(b.pos, b.dir, step);
    b.left -= step;
    if (b.left > 0) return true;
    r.events.push({ type: 'wall', pos: b.pos, gun: 'machine' });
    return false;
  });
}

/* ── Its claws and its fire ────────────────────────────────── */

/** Where its mouth is. */
export function mouthOf(r: Ride): Vec3 {
  const { pos, y, yaw, stand } = r.lizard;
  const [, up, z] = spineAt(PLAN.neck, { ...REST, stand });
  const ahead = z + SNOUT;
  return [pos[0] + Math.sin(yaw) * ahead, y + up, pos[1] + Math.cos(yaw) * ahead];
}

/** The crabs its claws can reach. */
const inReach = (r: Ride) =>
  r.crabs.filter((c) => {
    if (c.state === 'pop' || c.state === 'drop') return false;
    const dx = c.pos[0] - r.lizard.pos[0];
    const dz = c.pos[1] - r.lizard.pos[1];
    return (
      Math.hypot(dx, dz) < CLAW.reach + CRABS[c.kind].r &&
      Math.abs(wrap(Math.atan2(dx, dz) - r.lizard.yaw)) < CLAW.wide
    );
  });

/** Up on two legs it claws, left and right by turns, at any crab that comes near and all the while
 * Fire is held. */
function swipe(r: Ride, fire: boolean, dt: number) {
  const l = r.lizard;
  if (l.stand < 0.8) {
    l.claw = null;
    return;
  }
  if (!l.claw) {
    if (fire || inReach(r).length > 0) l.claw = { side: 1, t: 0 };
    return;
  }
  const { side, t } = l.claw;
  l.claw.t += dt;
  const at = CLAW.time * CLAW.at;
  if (t < at && l.claw.t >= at) {
    const near = inReach(r);
    // Forward, and across to the other side.
    const a = l.yaw - side * 0.5;
    const dir: Vec3 = [Math.sin(a), 0, Math.cos(a)];
    for (const c of near) hurt(r, c, dir, middle(c), CLAW);
    r.events.push({ type: 'swipe', side, hit: near.length > 0 });
  }
  if (l.claw.t >= CLAW.time)
    l.claw = fire || inReach(r).length > 0 ? { side: side > 0 ? -1 : 1, t: 0 } : null;
}

function spit(r: Ride, land: Land, target: Crab | null, fire: boolean, dt: number) {
  const l = r.lizard;
  l.spit = Math.max(0, l.spit - dt);
  if (!r.riding || !fire || l.spit > 0 || l.flip !== null) return;
  const from = mouthOf(r);
  let to: Vec3 = [Math.sin(l.yaw), 0, Math.cos(l.yaw)];
  if (target) {
    const m = middle(target);
    const d = Math.hypot(m[0] - from[0], m[1] - from[1], m[2] - from[2]) || 1;
    const off = wrap(Math.atan2(m[0] - from[0], m[2] - from[2]) - l.yaw);
    // Its neck turns only so far: what is behind it is yours to shoot.
    if (Math.abs(off) < 1.3)
      to = [(m[0] - from[0]) / d, (m[1] - from[1]) / d, (m[2] - from[2]) / d];
  }
  r.balls.push({
    id: r.nextId++,
    pos: from,
    dir: to,
    left: Math.min(SPIT.range, sandAt(land, from, to)),
    age: 0,
  });
  r.events.push({ type: 'spit', id: r.nextId - 1, from });
  l.spit = l.stand > 0.5 ? SPIT.every.two : SPIT.every.four;
}

function flyBalls(r: Ride, dt: number) {
  r.balls = r.balls.filter((b) => {
    b.age += dt;
    const step = Math.min(b.left, (SPIT.speed + Math.max(0, r.lizard.speed)) * dt);
    let hit = step;
    for (const c of r.crabs) {
      if (c.state === 'pop') continue;
      const t = lineHits(b.pos, b.dir, step, c);
      if (t !== null) hit = Math.min(hit, t);
    }
    b.pos = along(b.pos, b.dir, hit);
    b.left -= hit;
    if (hit === step && b.left > 0) return true;
    for (const c of r.crabs) {
      if (c.state === 'pop') continue;
      const m = middle(c);
      const d: Vec3 = [m[0] - b.pos[0], m[1] - b.pos[1], m[2] - b.pos[2]];
      const far = Math.hypot(...d);
      if (far > SPIT.blast + CRABS[c.kind].r) continue;
      const out: Vec3 = far > 0.3 ? [d[0] / far, 0, d[2] / far] : b.dir;
      hurt(r, c, out, m, SPIT);
    }
    r.events.push({ type: 'burn', pos: b.pos });
    return false;
  });
}

/* ── The crabs ─────────────────────────────────────────────── */

/** A place ahead of you for a crab to come up: further off the faster you go. */
function ahead(r: Ride, land: Land): Vec2 {
  const { pos, yaw } = youAt(r);
  const speed = r.riding ? Math.max(0, r.lizard.speed) : 0;
  const a = yaw + (r.rand() - 0.5) * 1.1;
  const d = 26 + speed * 1.5 + r.rand() * 22;
  return land.hold([pos[0] + Math.sin(a) * d, pos[1] + Math.cos(a) * d], 3);
}

function dig(r: Ride, land: Land, kind: CrabKind) {
  const at = ahead(r, land);
  const floor = land.floor(...at);
  const you = youAt(r).pos;
  r.crabs.push({
    id: r.nextId++,
    kind,
    pos: at,
    y: floor - DEEP * (kind === 'brute' ? 1.6 : 1),
    hp: CRABS[kind].hp,
    yaw: Math.atan2(you[0] - at[0], you[1] - at[1]),
    state: 'drop',
    since: 0,
    side: r.rand() < 0.5 ? -1 : 1,
    turnAt: 0.5 + r.rand(),
    push: [0, 0],
    hurt: 0,
  });
  r.events.push({ type: 'dig', pos: [at[0], floor, at[1]], kind });
}

function stepCrab(r: Ride, land: Land, c: Crab, dt: number) {
  const spec = CRABS[c.kind];
  c.since += dt;
  c.hurt = Math.max(0, c.hurt - dt * 6);
  if (c.state === 'pop') return;
  const floor = land.floor(...c.pos);
  if (c.state === 'drop') {
    c.y += DIG_SPEED * dt;
    if (c.y < floor) return;
    c.y = floor;
    c.state = 'run';
    c.since = 0;
    r.events.push({ type: 'land', pos: [c.pos[0], floor, c.pos[1]], kind: c.kind });
    return;
  }
  c.y = floor;
  const you = youAt(r).pos;
  const dx = you[0] - c.pos[0];
  const dz = you[1] - c.pos[1];
  const d = Math.hypot(dx, dz) || 1;
  const to: Vec2 = [dx / d, dz / d];
  const reach = spec.reach + girthOf(r);
  const low = !r.riding || r.lizard.y - floor < 1.6;
  if (
    r.riding &&
    c.kind === 'scuttler' &&
    low &&
    d < 2.6 + spec.r &&
    Math.abs(r.lizard.speed) > TRAMPLE
  ) {
    burst(c);
    return;
  }
  c.yaw += wrap(Math.atan2(dx, dz) - c.yaw) * Math.min(1, dt * 6);
  let go = 0;
  let side = 0;
  if (c.state === 'snap') {
    const was = c.since - dt;
    const shut = SNAP_TIME * SNAP_AT;
    if (was < shut && c.since >= shut && low && d < reach + 1) {
      // A snap only costs you ground: the lizard baulks, or you are shoved back.
      if (r.riding) r.lizard.speed *= 0.35;
      else
        r.you.pos = land.hold(
          [r.you.pos[0] + to[0] * spec.shove, r.you.pos[1] + to[1] * spec.shove],
          0.6,
        );
      r.events.push({ type: 'nip', kind: c.kind });
    }
    if (c.since >= SNAP_TIME) {
      c.state = 'back';
      c.since = 0;
    }
  } else if (c.state === 'back') {
    go = -0.6;
    side = c.side * 0.8;
    if (c.since >= BACK_TIME) {
      c.state = 'run';
      c.since = 0;
    }
  } else if (d < reach) {
    c.state = 'snap';
    c.since = 0;
  } else {
    c.turnAt -= dt;
    if (c.turnAt <= 0) {
      c.side = -c.side;
      c.turnAt = 0.7 + r.rand() * 1.1;
    }
    side = c.side * Math.min(0.8, d / 40);
    go = Math.sqrt(1 - side * side);
  }
  let ax = 0;
  let az = 0;
  for (const o of r.crabs) {
    if (o === c || o.state === 'pop' || o.state === 'drop') continue;
    const ox = c.pos[0] - o.pos[0];
    const oz = c.pos[1] - o.pos[1];
    const od = Math.hypot(ox, oz);
    const min = spec.r + CRABS[o.kind].r + 0.4;
    if (od < 0.01 || od >= min) continue;
    ax += (ox / od) * (min - od) * 4;
    az += (oz / od) * (min - od) * 4;
  }
  const speed = spec.speed * HASTE;
  c.pos = land.hold(
    [
      c.pos[0] + ((to[0] * go + to[1] * side) * speed + c.push[0] + ax) * dt,
      c.pos[1] + ((to[1] * go - to[0] * side) * speed + c.push[1] + az) * dt,
    ],
    1.4,
    c.y,
  );
  const fade = Math.exp(-6 * dt);
  c.push = [c.push[0] * fade, c.push[1] * fade];
}

/* ── One step ──────────────────────────────────────────────── */

/** One step of the ride. Leaps and getting on or off are their own calls, between steps. */
export function stepRide(r: Ride, land: Land, pad: RidePad, dt: number) {
  if (r.riding) run(r, land, pad.x, pad.y, dt);
  else {
    const you = r.you;
    you.yaw = wrap(you.yaw - pad.x * WALK_TURN * dt);
    you.speed = toward(you.speed, pad.y * (pad.y < 0 ? WALK * 0.5 : WALK), 30 * dt);
    you.pos = land.hold(
      [
        you.pos[0] + Math.sin(you.yaw) * you.speed * dt,
        you.pos[1] + Math.cos(you.yaw) * you.speed * dt,
      ],
      0.6,
    );
    follow(r, land, dt);
  }
  if (r.wait >= 0) {
    r.wait -= dt;
    if (r.wait < 0) {
      r.wave++;
      r.queue = waveOf(r.wave);
      r.digIn = 0;
      r.events.push({ type: 'wave', wave: r.wave, count: r.queue.length });
    }
  } else {
    r.digIn -= dt;
    if (r.queue.length > 0 && r.crabs.length < MAX_OUT && r.digIn <= 0) {
      dig(r, land, r.queue.shift() as CrabKind);
      r.digIn = DIG_GAP;
    }
  }
  const target = findTarget(r);
  r.target = target?.id ?? null;
  aimGun(r, land, target, dt);
  r.cool = Math.max(0, r.cool - dt);
  if (pad.fire && r.cool === 0) {
    shoot(r, land, target);
    r.cool = GUNS[r.gun].every;
  }
  flyBolts(r, dt);
  swipe(r, pad.fire, dt);
  spit(r, land, target, pad.fire, dt);
  flyBalls(r, dt);
  for (const c of r.crabs) stepCrab(r, land, c, dt);
  const you = youAt(r).pos;
  r.crabs = r.crabs.filter((c) => {
    if (c.state === 'pop') {
      if (c.since < POP_TIME) return true;
      r.popped++;
      r.events.push({ type: 'pop', pos: middle(c), kind: c.kind, id: c.id });
      return false;
    }
    if (Math.hypot(c.pos[0] - you[0], c.pos[1] - you[1]) < LOST) return true;
    r.queue.push(c.kind);
    return false;
  });
  if (r.wait < 0 && r.queue.length === 0 && r.crabs.length === 0) {
    r.wait = NEXT_WAIT;
    r.events.push({ type: 'clear', wave: r.wave });
  }
}

/** The events since the last call, handed over once. */
export function takeEvents(r: Ride): RideEvent[] {
  const out = r.events;
  r.events = [];
  return out;
}
