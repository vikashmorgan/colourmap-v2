/**
 * Riding the petit vélo over the dunes of Mars (docs/specs/drive-velo.md). Pure rules: no three.js.
 * You pedal, freewheel down the dunes, hop, fire the two bottle rockets, and ring the bell. The bell
 * is all he has against the space crabs, and it is enough: they go flying.
 */

import { crabYaw, goldGo } from './crab-gait';
import type { Land, Vec2 } from './lizard-ride';
import {
  BACK_TIME,
  CRABS,
  type Crab,
  type CrabKind,
  SNAP_AT,
  SNAP_TIME,
  waveOf,
} from './space-crabs';

type Vec3 = [number, number, number];

/** Metres a second he pedals on the flat, backs up, and can never pass without rockets. */
export const PEDAL = 17;
export const BACK_UP = 3;
export const FREEWHEEL = 30;
const PICK_UP = 8;
const BRAKE = 22;
/** How hard a slope pulls at him (m/s² straight down). */
const PULL = 13;
const TURN = { slow: 2.1, fast: 1.15, air: 0.5 };
export const HOP = 7.5;
const FALL = 17;
/** The steepest rock small wheels climb (its rise over its run), and how fast he slides off it. */
export const STEEP = 0.9;
const SLIDE = 7;
/** The ground may fall away this far in a step before he is flying (m). */
const BRINK = 0.5;
/** The bottle rockets: how fast, how hard, how long, and seconds until they are full again. */
export const ROCKETS = { speed: 42, push: 40, time: 2.6, rest: 3.5 };
/** The bell: how far it reaches, how fast its ring runs out, and seconds between two. */
export const BELL = { reach: 20, speed: 48, rest: 0.9 };
/** From this speed he takes his feet off the pedals and sticks his legs out. */
export const WHEE = 19;
/** Half the way between the wheels, and how wide he is to a rock. */
export const WHEELS = 0.56;
const WIDE = 0.7;

export const FIRST_WAIT = 6;
export const NEXT_WAIT = 10;
const MAX_OUT = 6;
const DIG_GAP = 0.5;
const DEEP = 2.8;
const DIG_SPEED = 6.5;
const HASTE = 1.5;
/** Left this far behind, a crab digs in again and comes up ahead. */
const LOST = 110;

export interface VeloPad {
  /** -1 left to 1 right, and -1 back to 1 forward. */
  x: number;
  y: number;
}
export const STILL: VeloPad = { x: 0, y: 0 };

export interface VeloCrab extends Crab {
  /** Sent flying by the bell: its speed (m/s); it bursts where it comes down. */
  fling: Vec3 | null;
}

export type VeloEvent =
  | { type: 'bell'; pos: Vec3 }
  | { type: 'hop' }
  | { type: 'rockets' }
  | { type: 'touch'; pos: Vec3; hard: number }
  | { type: 'wave'; wave: number; count: number }
  | { type: 'clear'; wave: number }
  | { type: 'dig'; pos: Vec3; kind: CrabKind }
  | { type: 'fling'; pos: Vec3; kind: CrabKind }
  | { type: 'pop'; pos: Vec3; kind: CrabKind }
  | { type: 'nip'; kind: CrabKind };

export interface Velo {
  pos: Vec2;
  y: number;
  vy: number;
  yaw: number;
  speed: number;
  /** Radians a second, + to his left. */
  turn: number;
  air: boolean;
  /** How fast the ground lifts him (m/s). */
  rise: number;
  /** How far the wheels have rolled (m), and how far round the pedals are (radians). */
  rolled: number;
  pedals: number;
  /** 0 feet on the pedals, 1 legs stuck out. */
  whee: number;
  /** Seconds of rocket left, and until they can go again. */
  rockets: number;
  rocketRest: number;
  bellRest: number;
  /** The bell's rings still running out: from where, and how long ago. */
  rings: { pos: Vec3; age: number }[];
  /** 1 as a crab nips him, wobbling away to 0. */
  wobble: number;
  crabs: VeloCrab[];
  queue: CrabKind[];
  digIn: number;
  wave: number;
  /** Seconds until the next wave, or -1 while one is on. */
  wait: number;
  /** Crabs rung away so far. */
  flown: number;
  nextId: number;
  events: VeloEvent[];
  rand: () => number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const toward = (v: number, to: number, by: number) => v + clamp(to - v, -by, by);
const ease = (v: number, to: number, k: number, dt: number) =>
  v + (to - v) * (1 - Math.exp(-k * dt));

export function newVelo(land: Land, at: Vec2, yaw: number, rand: () => number = Math.random): Velo {
  return {
    pos: at,
    y: land.floor(...at),
    vy: 0,
    yaw,
    speed: 0,
    turn: 0,
    air: false,
    rise: 0,
    rolled: 0,
    pedals: 0,
    whee: 0,
    rockets: 0,
    rocketRest: 0,
    bellRest: 0,
    rings: [],
    wobble: 0,
    crabs: [],
    queue: [],
    digIn: 0,
    wave: 0,
    wait: FIRST_WAIT,
    flown: 0,
    nextId: 1,
    events: [],
    rand,
  };
}

/* ── What you press ────────────────────────────────────────── */

export function ringBell(v: Velo): boolean {
  if (v.bellRest > 0) return false;
  v.bellRest = BELL.rest;
  const pos: Vec3 = [v.pos[0], v.y + 1, v.pos[1]];
  v.rings.push({ pos, age: 0 });
  v.events.push({ type: 'bell', pos });
  return true;
}

export function hop(v: Velo): boolean {
  if (v.air) return false;
  v.air = true;
  v.vy = HOP + clamp(v.rise, 0, 5);
  v.events.push({ type: 'hop' });
  return true;
}

export function fireRockets(v: Velo): boolean {
  if (v.rockets > 0 || v.rocketRest > 0) return false;
  v.rockets = ROCKETS.time;
  v.events.push({ type: 'rockets' });
  return true;
}

export const crabsLeft = (v: Velo) => v.queue.length + v.crabs.filter((c) => !c.fling).length;

/* ── The bicycle ───────────────────────────────────────────── */

/** On rock too steep to ride he goes along its foot, not up it, and slides down off it. */
function keepOff(land: Land, from: Vec2, to: Vec2, dt: number) {
  const gx = land.floor(to[0] + 0.5, to[1]) - land.floor(to[0] - 0.5, to[1]);
  const gz = land.floor(to[0], to[1] + 0.5) - land.floor(to[0], to[1] - 0.5);
  const steep = Math.hypot(gx, gz);
  if (steep <= STEEP) return;
  const [ux, uz] = [gx / steep, gz / steep];
  const up = Math.max(0, (to[0] - from[0]) * ux + (to[1] - from[1]) * uz) + SLIDE * dt;
  to[0] -= ux * up;
  to[1] -= uz * up;
}

function roll(v: Velo, land: Land, pad: VeloPad, dt: number) {
  const x = clamp(pad.x, -1, 1);
  const y = clamp(pad.y, -1, 1);
  v.wobble = Math.max(0, v.wobble - dt / 1.1);
  if (v.rockets > 0) {
    v.rockets = Math.max(0, v.rockets - dt);
    if (v.rockets === 0) v.rocketRest = ROCKETS.rest;
  } else v.rocketRest = Math.max(0, v.rocketRest - dt);

  const [s, c] = [Math.sin(v.yaw), Math.cos(v.yaw)];
  const was = land.floor(...v.pos);
  const slope =
    (land.floor(v.pos[0] + s, v.pos[1] + c) - land.floor(v.pos[0] - s, v.pos[1] - c)) / 2;
  if (v.rockets > 0) v.speed = toward(v.speed, ROCKETS.speed, ROCKETS.push * dt);
  else if (!v.air) {
    // Uphill his thin legs only manage so much.
    const want = y >= 0 ? y * PEDAL * (1 - clamp(slope, 0, 0.55)) : y * BACK_UP;
    const slowing = Math.abs(want) < Math.abs(v.speed) || want * v.speed < 0;
    // Let go and he rolls on; pull back and he brakes. Over his own pace he only freewheels.
    const hard = y < -0.2 && v.speed > 0 ? BRAKE : slowing ? 3 : PICK_UP;
    v.speed = toward(v.speed, want, hard * dt);
    // Resting with no foot on a pedal, he does not slide away.
    if (y !== 0 || Math.abs(v.speed) > 1) v.speed -= PULL * clamp(slope, -0.8, 0.55) * dt;
    v.speed = clamp(v.speed, -BACK_UP, Math.max(FREEWHEEL, v.speed - 14 * dt));
  }
  const pace = clamp(Math.abs(v.speed) / PEDAL, 0, 1);
  const rate = v.air ? TURN.air : TURN.slow + (TURN.fast - TURN.slow) * pace;
  // A bicycle has to roll to turn, and steers the other way backwards.
  const grip = v.air ? 1 : clamp(v.speed / 3, -1, 1);
  v.turn = ease(v.turn, -x * rate * grip, 8, dt);
  v.yaw = wrap(v.yaw + v.turn * dt);

  const go = v.air ? v.speed : v.speed / Math.hypot(1, clamp(slope, -1.5, 1.5));
  const to: Vec2 = [v.pos[0] + Math.sin(v.yaw) * go * dt, v.pos[1] + Math.cos(v.yaw) * go * dt];
  const aim: Vec2 = [...to];
  if (!v.air) keepOff(land, v.pos, to, dt);
  const at = land.hold(to, WIDE, v.y);
  const lost = Math.hypot(at[0] - aim[0], at[1] - aim[1]);
  if (lost > 1e-6 && dt > 0) v.speed *= Math.max(0, 1 - (lost / dt / PEDAL) * 0.6);
  v.pos = at;
  v.rolled += v.speed * dt;
  const fast = v.speed > WHEE || (v.air && v.speed > 8) || v.rockets > 0;
  v.whee = ease(v.whee, fast ? 1 : 0, 7, dt);
  // Small wheels, so his feet fly; they rest when he rolls faster than he can pedal.
  if (!fast && y > 0) v.pedals += (v.speed * 0.62 + 0.8 * y) * dt;
  else if (v.speed < 0) v.pedals += v.speed * 0.8 * dt;

  const floor = land.floor(...v.pos);
  if (v.air) {
    v.vy -= FALL * dt;
    v.y += v.vy * dt;
    if (v.y <= floor && v.vy < Math.max(0, (floor - was) / Math.max(dt, 1e-6))) {
      const hard = clamp((-v.vy + 2) / 14, 0.2, 1.3);
      v.events.push({ type: 'touch', pos: [v.pos[0], floor, v.pos[1]], hard });
      v.air = false;
      v.vy = 0;
      v.rise = 0;
      v.y = floor;
    }
    return;
  }
  const lift = dt > 0 ? (floor - was) / dt : 0;
  // Over a brink, or fast over the top of a dune, he flies on.
  const crest = v.rise > 2.5 && lift < v.rise - 3 && v.speed > 12;
  if (floor < was - BRINK || crest) {
    v.air = true;
    v.vy = clamp(v.rise * 1.15, -4, 12);
    v.rise = 0;
    return;
  }
  v.rise = ease(v.rise, lift, 9, dt);
  v.y = floor;
}

/* ── The crabs ─────────────────────────────────────────────── */

const middle = (c: VeloCrab): Vec3 => [c.pos[0], c.y + CRABS[c.kind].mid, c.pos[1]];

/** A place on the sand ahead of him for a crab to dig out of. */
function ahead(v: Velo, land: Land): Vec2 {
  const a = v.yaw + (v.rand() - 0.5) * 1.3;
  const d = 26 + v.rand() * 20 + Math.max(0, v.speed) * 0.8;
  return land.hold([v.pos[0] + Math.sin(a) * d, v.pos[1] + Math.cos(a) * d], 2);
}

function digUp(v: Velo, land: Land, kind: CrabKind) {
  const pos = ahead(v, land);
  const floor = land.floor(...pos);
  v.crabs.push({
    id: v.nextId++,
    kind,
    pos,
    y: floor - DEEP,
    hp: 1,
    yaw: Math.atan2(v.pos[0] - pos[0], v.pos[1] - pos[1]),
    state: 'drop',
    since: 0,
    side: v.rand() < 0.5 ? -1 : 1,
    turnAt: 0.5 + v.rand(),
    push: [0, 0],
    hurt: 0,
    fling: null,
  });
  v.events.push({ type: 'dig', pos: [pos[0], floor, pos[1]], kind });
}

function flingCrab(v: Velo, c: VeloCrab, from: Vec3) {
  const [dx, dz] = [c.pos[0] - from[0], c.pos[1] - from[2]];
  const d = Math.hypot(dx, dz) || 1;
  const heavy = c.kind === 'brute' ? 0.65 : 1;
  const out = (15 + v.rand() * 8) * heavy;
  c.fling = [(dx / d) * out, (13 + v.rand() * 6) * heavy, (dz / d) * out];
  c.state = 'run';
  c.since = 0;
  c.hurt = 1;
  v.flown++;
  v.events.push({ type: 'fling', pos: middle(c), kind: c.kind });
}

function stepCrab(v: Velo, land: Land, c: VeloCrab, dt: number) {
  const spec = CRABS[c.kind];
  c.since += dt;
  c.hurt = Math.max(0, c.hurt - dt * 3);
  if (c.state === 'pop') return;
  if (c.fling) {
    c.fling[1] -= FALL * dt;
    c.pos = [c.pos[0] + c.fling[0] * dt, c.pos[1] + c.fling[2] * dt];
    c.y += c.fling[1] * dt;
    if (c.fling[1] < 0 && c.y <= land.floor(...c.pos)) {
      c.state = 'pop';
      v.events.push({ type: 'pop', pos: middle(c), kind: c.kind });
    }
    return;
  }
  const floor = land.floor(...c.pos);
  if (c.state === 'drop') {
    c.y = Math.min(floor, c.y + DIG_SPEED * dt);
    if (c.y === floor) {
      c.state = 'run';
      c.since = 0;
    }
    return;
  }
  const [dx, dz] = [v.pos[0] - c.pos[0], v.pos[1] - c.pos[1]];
  const d = Math.hypot(dx, dz) || 1;
  if (d > LOST) {
    c.pos = ahead(v, land);
    c.y = land.floor(...c.pos) - DEEP;
    c.state = 'drop';
    return;
  }
  // The golden one goes side-on, as real crabs do.
  const gold = c.kind === 'golden';
  const face = Math.atan2(dx, dz);
  c.yaw += wrap((gold ? crabYaw(face, c.side, c.state) : face) - c.yaw) * Math.min(1, dt * 6);
  let on = 0;
  let side = 0;
  if (c.state === 'snap') {
    const at = SNAP_TIME * SNAP_AT;
    if (c.since - dt < at && c.since >= at && d < spec.reach + 1 && v.y < floor + 2.2) {
      v.wobble = 1;
      v.speed *= 0.35;
      v.rockets = Math.min(v.rockets, 0.01);
      v.events.push({ type: 'nip', kind: c.kind });
    }
    if (c.since >= SNAP_TIME) {
      c.state = 'back';
      c.since = 0;
    }
  } else if (c.state === 'back') {
    on = -0.6;
    side = c.side * 0.8;
    if (c.since >= BACK_TIME) {
      c.state = 'run';
      c.since = 0;
    }
  } else if (d < spec.reach) {
    c.state = 'snap';
    c.since = 0;
  } else {
    c.turnAt -= dt;
    if (c.turnAt <= 0 && !gold) {
      c.side = -c.side;
      c.turnAt = 0.7 + v.rand() * 1.1;
    }
    side = c.side * Math.min(0.8, d / 24);
    on = Math.sqrt(1 - side * side);
    if (gold) [on, side] = goldGo(c, d);
  }
  let [ax, az] = [0, 0];
  for (const o of v.crabs) {
    if (o === c || o.fling || o.state === 'drop') continue;
    const [ox, oz] = [c.pos[0] - o.pos[0], c.pos[1] - o.pos[1]];
    const od = Math.hypot(ox, oz);
    const min = spec.r + CRABS[o.kind].r + 0.4;
    if (od > 0.01 && od < min) {
      ax += (ox / od) * (min - od) * 4;
      az += (oz / od) * (min - od) * 4;
    }
  }
  const go = spec.speed * HASTE;
  c.pos = land.hold(
    [
      c.pos[0] + (((dx * on + dz * side) / d) * go + ax) * dt,
      c.pos[1] + (((dz * on - dx * side) / d) * go + az) * dt,
    ],
    1.2,
    c.y,
  );
  c.y = land.floor(...c.pos);
}

function waves(v: Velo, land: Land, dt: number) {
  if (v.wait >= 0) {
    v.wait -= dt;
    if (v.wait >= 0) return;
    v.wave++;
    v.queue = waveOf(v.wave);
    v.digIn = 0;
    v.events.push({ type: 'wave', wave: v.wave, count: v.queue.length });
    return;
  }
  v.digIn -= dt;
  if (v.queue.length > 0 && v.crabs.length < MAX_OUT && v.digIn <= 0) {
    digUp(v, land, v.queue.shift() as CrabKind);
    v.digIn = DIG_GAP;
  }
  if (v.queue.length === 0 && v.crabs.length === 0) {
    v.wait = NEXT_WAIT;
    v.events.push({ type: 'clear', wave: v.wave });
  }
}

export function stepVelo(v: Velo, land: Land, pad: VeloPad, dt: number) {
  roll(v, land, pad, dt);
  v.bellRest = Math.max(0, v.bellRest - dt);
  waves(v, land, dt);
  for (const r of v.rings) {
    r.age += dt;
    const out = Math.min(BELL.reach, r.age * BELL.speed);
    for (const c of v.crabs)
      if (!c.fling && Math.hypot(c.pos[0] - r.pos[0], c.pos[1] - r.pos[2]) <= out)
        flingCrab(v, c, r.pos);
  }
  v.rings = v.rings.filter((r) => r.age * BELL.speed < BELL.reach);
  for (const c of v.crabs) stepCrab(v, land, c, dt);
  v.crabs = v.crabs.filter((c) => c.state !== 'pop');
}

/** What happened since last asked. */
export function takeEvents(v: Velo): VeloEvent[] {
  const e = v.events;
  v.events = [];
  return e;
}
