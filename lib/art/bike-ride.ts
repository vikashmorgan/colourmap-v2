/**
 * Riding the hover bike over the dunes of Mars (docs/specs/drive-bike.md). Pure rules: no three.js.
 * It floats over the sand on a cushion that gives and lies along every slope: slower up, faster down.
 * It slides a little in the turns, flies off the crests, leaps, turns over in the air, and has a
 * boost. It is there to travel: it also knows the way to the towns.
 */

import { type BikeFeel, bikeOf } from './bikes';
import { TOWNS, type TownSide } from './faction-towns';
import type { Land, Vec2 } from './lizard-ride';

type Vec3 = [number, number, number];

/** Metres a second it backs up at, and how high it floats (m). How each bike goes is in bikes.ts. */
export const BACK_UP = 6;
export const FLOAT = 0.55;
/** How hard a boost pushes. */
const PUSH = 46;
const BRAKE = 46;
const COAST = 9;
const FALL = 17;
/** How hard it holds on to ground that drops away, and comes down over the top of a climb. A leap or
 * the boost only falls: that is how it flies far off a crest. */
const HOLD = 40;
const CREST = 28;
/** No slope throws it up faster than this (m/s). */
const THROW = 24;
/** What a slope does: how much of its pace it gives or takes, and how hard it pulls. */
const HILL = { up: 0.6, down: 0.95, pull: 12 };
const TURN = { slow: 1.9, fast: 1, air: 0.45 };
/** How soon it is in the turn you steer, and what a slide costs it in speed. */
const INTO = 6;
const SCRUB = 0.3;
/** The cushion: how stiff, and how soon it stops bouncing. */
const SPRING = 62;
const DAMP = 11;
/** The steepest rock it climbs (rise over run), and how fast it slides off a steeper one. */
export const STEEP = 1.05;
const SLIDE = 9;
const WIDE = 1.1;
/** This high over its cushion, it flies. */
const LOOSE = 0.7;
/** Half its length: the ground is felt here before and behind (m). */
export const REACH = 1.7;
/** A turn over in the air: how long it takes (s). */
export const TRICK = 0.7;
/** In the air this long (s), coming down is a landing: soft under `soft`, it gives your boost back. */
const FLOWN = 0.75;
const LANDING = { soft: 0.6, kick: 8, rough: 0.6 };
/** How near a town you must be to go in (m). */
export const NEAR_TOWN = 45;

export interface BikePad {
  /** -1 left to 1 right, and -1 back to 1 forward. */
  x: number;
  y: number;
}
export const STILL: BikePad = { x: 0, y: 0 };

export type TrickId = 'flip' | 'roll';
export type BikeEvent =
  | { type: 'boost' }
  | { type: 'leap' }
  | { type: 'trick'; id: TrickId }
  /** Down from a real flight: `clean` gave the boost back; `did` is what you turned on the way. */
  | { type: 'landing'; clean: boolean; secs: number; did: TrickId[] }
  | { type: 'touch'; pos: Vec3; hard: number }
  | { type: 'bump'; hard: number };

export interface Bike {
  feel: BikeFeel;
  pos: Vec2;
  /** How high its underside is, and how fast that changes (m, m/s). */
  y: number;
  vy: number;
  yaw: number;
  /** The way it really goes, which comes round after the nose. */
  heading: number;
  speed: number;
  /** Radians a second, + to the left. */
  turn: number;
  air: boolean;
  /** Seconds in the air, the turn it is in (`u` 0 to 1, `way` 1 left or -1 right), and those done. */
  flown: number;
  /** It leapt: that flight is a light one. */
  leapt: boolean;
  trick: { id: TrickId; way: number; u: number } | null;
  did: TrickId[];
  /** How steep the ground goes up ahead of it (rise over run). */
  grade: number;
  /** Seconds of boost left, and until it can go again. */
  boost: number;
  rest: number;
  events: BikeEvent[];
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const toward = (v: number, to: number, by: number) => v + clamp(to - v, -by, by);
const ease = (v: number, to: number, k: number, dt: number) =>
  v + (to - v) * (1 - Math.exp(-k * dt));

/** The ground its cushion feels, the highest of what lies under its nose, its middle and its tail;
 * and how steep that goes up ahead. */
function under(land: Land, [x, z]: Vec2, yaw: number): { y: number; grade: number } {
  const [s, c] = [Math.sin(yaw) * REACH, Math.cos(yaw) * REACH];
  const [front, back] = [land.floor(x + s, z + c), land.floor(x - s, z - c)];
  return {
    y: Math.max(land.floor(x, z), (front + back) / 2),
    grade: (front - back) / (2 * REACH),
  };
}
export const feel = (land: Land, at: Vec2, yaw: number): number => under(land, at, yaw).y;

/** How far the ground leans over sideways (radians, + where the left is higher). */
export function across(land: Land, [x, z]: Vec2, yaw: number): number {
  const [s, c] = [Math.sin(yaw) * WIDE, Math.cos(yaw) * WIDE];
  return Math.atan2(land.floor(x + c, z - s) - land.floor(x - c, z + s), 2 * WIDE);
}

export function newBike(
  land: Land,
  at: Vec2,
  yaw: number,
  how: BikeFeel = bikeOf('racer').feel,
): Bike {
  return {
    feel: how,
    pos: at,
    y: feel(land, at, yaw) + FLOAT,
    vy: 0,
    yaw,
    heading: yaw,
    speed: 0,
    turn: 0,
    air: false,
    flown: 0,
    leapt: false,
    trick: null,
    did: [],
    grade: 0,
    boost: 0,
    rest: 0,
    events: [],
  };
}

/* ── What you press ────────────────────────────────────────── */

export function fireBoost(b: Bike): boolean {
  if (b.boost > 0 || b.rest > 0) return false;
  b.boost = b.feel.boost.time;
  b.events.push({ type: 'boost' });
  return true;
}

export function leap(b: Bike): boolean {
  if (b.air) return false;
  b.air = true;
  b.leapt = true;
  // Off a rising slope it goes higher.
  b.vy = b.feel.leap + clamp(b.vy, 0, 9);
  b.events.push({ type: 'leap' });
  return true;
}

/** Turns it over in the air: backwards, or round to the side you steer to. */
export function turnOver(b: Bike, x: number): boolean {
  if (!b.air || b.trick) return false;
  const id = Math.abs(x) > 0.4 ? 'roll' : 'flip';
  b.trick = { id, way: x < 0 ? 1 : -1, u: 0 };
  b.events.push({ type: 'trick', id });
  return true;
}

/* ── The ride ──────────────────────────────────────────────── */

/** On rock too steep for it, it goes along the foot, and slides down off a face it lands on. */
function keepOff(land: Land, from: Vec2, to: Vec2, dt: number) {
  const gx = land.floor(to[0] + 0.7, to[1]) - land.floor(to[0] - 0.7, to[1]);
  const gz = land.floor(to[0], to[1] + 0.7) - land.floor(to[0], to[1] - 0.7);
  const steep = Math.hypot(gx, gz) / 1.4;
  if (steep <= STEEP) return;
  const [ux, uz] = [gx / (steep * 1.4), gz / (steep * 1.4)];
  const up = Math.max(0, (to[0] - from[0]) * ux + (to[1] - from[1]) * uz) + SLIDE * dt;
  to[0] -= ux * up;
  to[1] -= uz * up;
}

function drive(b: Bike, pad: BikePad, dt: number) {
  const x = clamp(pad.x, -1, 1);
  const y = clamp(pad.y, -1, 1);
  if (b.boost > 0) {
    b.boost = Math.max(0, b.boost - dt);
    if (b.boost === 0) b.rest = b.feel.boost.rest;
    // Pulling back while it burns stops it.
    if (y < -0.4) {
      b.boost = 0;
      b.rest = b.feel.boost.rest;
    }
  } else b.rest = Math.max(0, b.rest - dt);

  // On the ground a hill takes some of its pace, and gives more of it back on the way down.
  const climb = b.air ? 0 : Math.sin(Math.atan(b.grade));
  const hill = 1 - climb * (climb > 0 ? HILL.up : HILL.down);
  if (b.speed > 2) b.speed = Math.max(2, b.speed - HILL.pull * climb * dt);
  if (b.boost > 0) b.speed = toward(b.speed, b.feel.boost.speed * hill, PUSH * dt);
  else {
    const want = y >= 0 ? y * b.feel.cruise * hill : y * BACK_UP;
    const hard =
      y < -0.2 && b.speed > 0 ? BRAKE : Math.abs(want) < Math.abs(b.speed) ? COAST : b.feel.pickUp;
    b.speed = toward(b.speed, want, hard * (b.air ? 0.3 : 1) * dt);
  }
  const pace = clamp(Math.abs(b.speed) / b.feel.cruise, 0, 1);
  const rate = b.feel.turn * (b.air ? TURN.air : TURN.slow + (TURN.fast - TURN.slow) * pace);
  // Backing up it steers the other way; standing, its jets still turn it slowly on the spot.
  const way = b.speed < -0.5 ? -1 : 0.45 + 0.55 * clamp(Math.abs(b.speed) / 6, 0, 1);
  b.turn = ease(b.turn, -x * rate * way, INTO * b.feel.flick, dt);
  b.yaw = wrap(b.yaw + b.turn * dt);
  const slip = wrap(b.yaw - b.heading);
  b.heading = wrap(b.heading + slip * (1 - Math.exp(-(b.air ? 0.8 : b.feel.grip) * dt)));
  // What it slides away sideways costs it speed.
  if (!b.air) b.speed *= 1 - Math.min(0.5, Math.abs(slip)) * SCRUB * dt;
}

/** Gives back how fast it really went along its nose (m/s): held up by a rock, not at all. */
function move(b: Bike, land: Land, dt: number): number {
  const from = b.pos;
  const to: Vec2 = [
    from[0] + Math.sin(b.heading) * b.speed * dt,
    from[1] + Math.cos(b.heading) * b.speed * dt,
  ];
  const aim: Vec2 = [...to];
  // Over a rock's top it may pass.
  if (b.y - land.floor(...to) < 2) keepOff(land, from, to, dt);
  const at = land.hold(to, WIDE, b.y);
  const lost = Math.hypot(at[0] - aim[0], at[1] - aim[1]);
  if (lost > 1e-6 && dt > 0) {
    const before = Math.abs(b.speed);
    b.speed *= Math.max(0, 1 - (lost / dt / b.feel.cruise) * 0.5);
    const gone = before - Math.abs(b.speed);
    if (gone > 8) b.events.push({ type: 'bump', hard: clamp(gone / 40, 0.2, 1) });
  }
  b.pos = at;
  const went = (at[0] - from[0]) * Math.sin(b.yaw) + (at[1] - from[1]) * Math.cos(b.yaw);
  return went / Math.max(dt, 1e-3);
}

/** Down again. A soft landing gives the boost back and a push; one in the middle of a turn is rough. */
function comeDown(b: Bike, hard: number) {
  const half = b.trick !== null;
  const { flown, did } = b;
  b.air = false;
  b.flown = 0;
  b.leapt = false;
  b.trick = null;
  b.did = [];
  if (!half && did.length === 0 && flown < FLOWN) return;
  const clean = !half && (did.length > 0 || hard < LANDING.soft);
  if (clean) {
    b.rest = 0;
    b.speed = Math.min(b.speed + LANDING.kick, Math.max(b.speed, b.feel.boost.speed));
  } else if (half) b.speed *= LANDING.rough;
  b.events.push({ type: 'landing', clean, secs: flown, did });
}

function float(b: Bike, land: Land, went: number, dt: number) {
  const ground = under(land, b.pos, b.yaw);
  const rest = ground.y + FLOAT;
  b.grade = clamp(ground.grade, -1.5, 1.5);
  // How fast the ground itself rises or drops under it as it goes.
  const rise = clamp(b.grade * went, -THROW * 1.5, THROW);
  if (b.air) {
    b.flown += dt;
    if (b.trick) {
      b.trick.u += dt / TRICK;
      if (b.trick.u >= 1) {
        b.did.push(b.trick.id);
        b.trick = null;
      }
    }
    b.vy -= (b.leapt || b.boost > 0 ? FALL : CREST) * dt;
    b.y += b.vy * dt;
    if (b.y > rest || b.vy > rise + 6) return;
    // Coming down along a slope that drops too is soft.
    const hard = clamp((rise - b.vy) / 16, 0.1, 1.3);
    b.events.push({ type: 'touch', pos: [b.pos[0], rest - FLOAT, b.pos[1]], hard });
    comeDown(b, hard);
  }
  // The cushion goes with the ground, up and down. Over a crest it lets go, downhill it holds on.
  const pull = b.vy < 5 ? HOLD : b.boost > 0 ? FALL : CREST;
  const push = Math.max(-pull, (rest - b.y) * SPRING - (b.vy - rise) * DAMP);
  b.vy = Math.min(THROW, b.vy + push * dt);
  b.y += b.vy * dt;
  // It never touches the sand.
  const low = rest - FLOAT * 0.7;
  if (b.y < low) {
    b.vy = Math.max(b.vy, Math.min(rise, THROW));
    b.y = low;
  }
  if (b.y > rest + LOOSE) b.air = true;
}

/** A long frame is stepped in short ones, so the cushion stays calm on a slow phone. */
const STEP = 1 / 60;

export function stepBike(b: Bike, land: Land, pad: BikePad, dt: number) {
  const n = Math.max(1, Math.ceil(dt / STEP - 0.01));
  for (let i = 0; i < n; i++) {
    drive(b, pad, dt / n);
    const went = move(b, land, dt / n);
    float(b, land, went, dt / n);
  }
}

/** What happened since last asked. */
export function takeEvents(b: Bike): BikeEvent[] {
  const e = b.events;
  b.events = [];
  return e;
}

/** What the page says of a landing. */
export function landingLine({ clean, secs, did }: Extract<BikeEvent, { type: 'landing' }>): string {
  if (!clean) return 'Hard landing';
  const what = { flip: 'Backflip', roll: 'Barrel roll' };
  const turns =
    did.length === 0
      ? 'Clean landing'
      : did.length === 1
        ? what[did[0]]
        : `${did.length} turns in one flight`;
  return `${turns}, ${secs.toFixed(1)} s in the air. Boost is back`;
}

/* ── Where you can go ──────────────────────────────────────── */

export interface Stop {
  id: TownSide;
  name: string;
  href: string;
  at: Vec2;
}

/** The towns that stand in these dunes. The pirates' own is far to the south. */
export const STOPS: Stop[] = (['rebel', 'outpost'] as const).map((id) => {
  const { name, href, at } = TOWNS[id];
  return { id, name, href, at: [at.x, at.z] };
});

export interface Way {
  stop: Stop;
  /** Metres to it, and which way from your nose (radians, + to the left). */
  far: number;
  turn: number;
}

/** The way to each town, the nearest first. */
export const ways = (b: Pick<Bike, 'pos' | 'yaw'>): Way[] =>
  STOPS.map((stop) => {
    const [dx, dz] = [stop.at[0] - b.pos[0], stop.at[1] - b.pos[1]];
    return { stop, far: Math.hypot(dx, dz), turn: wrap(Math.atan2(dx, dz) - b.yaw) };
  }).sort((a, z) => a.far - z.far);
