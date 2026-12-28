/**
 * The Mars Rally (docs/specs/drive-space.md, "Round 25: the Mars Rally"). Asked 2026-12-24: "I
 * like the large race ground with diff cars", "it should be part of the 3d map. But race able in
 * spaceship drive mode".
 *
 * Your own ship drops to the sand and drives: it holds itself just over the ground, slides in the
 * turns, flies off the dunes and burns a tank of flame for a boost. Three cars race you twice
 * round the plain, each with its own weight and speed. The fight above waits while you race. Pure
 * rules; the ground is space-rally-land.ts, the picture components/space/rally.ts.
 */

import type { BikeId } from './bikes';
import { pushOut } from './mars-city';
import { AIR_STEER, leanTo, swingTo } from './ship-feel';
import {
  type BattleEvent,
  type Craft,
  MARS_GROUND,
  type Pad,
  type RallyNews,
  type Vec3,
  wrapAngle,
} from './space';
import { rallyCrystalSolids } from './space-rally-crystals';
import {
  COURSE_LENGTH,
  campSolids,
  courseAt,
  GATES,
  hotAt,
  LAKE,
  lakeAt,
  nearCourse,
  onCourse,
  RALLY_GATES,
  rallyFloor,
  rallySolids,
} from './space-rally-land';
import { worksSolids } from './space-rally-works';

export type RacerId = 'you' | 'rust' | 'ox' | 'needle';

export interface CarTraits {
  name: string;
  /** Metres a second on open sand, and with the flame lit. */
  pace: number;
  flame: number;
  /** How fast it turns (radians a second), and how much of its speed water and shoves leave it. */
  turn: number;
  wet: number;
  weight: number;
  radius: number;
  /** How high it rides over the sand. */
  ride: number;
}

/** Four ways to cross a desert: yours floats, the muscle car is even, the truck never minds what
 * is under it or beside it, the low one is fastest and hates the lake. */
export const RACERS: Record<RacerId, CarTraits> = {
  you: {
    name: 'You',
    pace: 118,
    flame: 182,
    turn: 1.15,
    wet: 0.97,
    weight: 1,
    radius: 4,
    ride: 2.4,
  },
  rust: {
    name: 'Rust',
    pace: 130,
    flame: 158,
    turn: 1,
    wet: 0.82,
    weight: 1.2,
    radius: 4,
    ride: 0,
  },
  ox: {
    name: 'The Ox',
    pace: 129,
    flame: 136,
    turn: 0.85,
    wet: 0.98,
    weight: 4,
    radius: 5.5,
    ride: 0,
  },
  needle: {
    name: 'Needle',
    pace: 135,
    flame: 160,
    turn: 1.1,
    wet: 0.7,
    weight: 0.8,
    radius: 3.6,
    ride: 0,
  },
};
export const RIVALS: Exclude<RacerId, 'you'>[] = ['rust', 'ox', 'needle'];

export const LAPS = 2;
/** The count before the flag drops, in seconds. */
export const GRID_TIME = 3;
/** Seconds a full tank of flame burns, seconds to fill it again, and what a gate gives back. */
export const FLAME_BURNS = 3.2;
export const FLAME_FILLS = 11;
export const GATE_FLAME = 0.12;
/** Seconds the magma beside the track takes to fill the tank while you skim it. */
export const HOT_FILLS = 1.6;
/** How low over it (m) that is: a small hop does not break it. */
const HOT_LOW = 6;
/** Past a gate but outside it, up to this far from its middle, still counts: it only gives nothing
 * back. */
export const GATE_WIDE = 260;
/** This far past the gate you still have to take, you are put back before it. */
export const MISSED = 160;
/** Mars pulls gently, so a jump hangs. */
export const RALLY_G = 24;
/** Fly this low through the start in the middle of the fight and the race is on. */
export const ENTER_LOW = 80;
/** Metres off the loop before you are told to turn back. */
export const LOST = 330;

export interface Racer {
  id: RacerId;
  pos: Vec3;
  yaw: number;
  /** The way it is really moving: it lags the nose in a turn, which is the slide. */
  heading: number;
  pitch: number;
  roll: number;
  /** Your ship's turn rate now (right is +): it swings in and out as in the Drive game. */
  swing: number;
  speed: number;
  vy: number;
  air: boolean;
  /** In the lake now. */
  wet: boolean;
  /** Over the magma now. */
  hot: boolean;
  /** 0..1 of flame left, and whether it burns now. */
  tank: number;
  flame: boolean;
  /** The gate it must pass next (0 is the start), and how many it has passed in all. */
  next: number;
  passed: number;
  /** Metres of race behind it, for the order. */
  way: number;
  /** A rival's own line: metres to the side of the loop. */
  lane: number;
  /** When it finished (race seconds), or null. */
  done: number | null;
}

export type RallyPhase = 'grid' | 'race' | 'done';

export interface Rally {
  phase: RallyPhase;
  /** Seconds left of the count. */
  count: number;
  /** Race seconds since the flag. */
  time: number;
  racers: Racer[];
  /** What happened this step, for the notes and the sounds. */
  events: BattleEvent[];
  /** Far off the way (said once, until you are back). */
  lost: boolean;
  /** You have been told what the magma does. */
  skimmed: boolean;
  /** Where you last got away from, and the seconds you have pushed since without getting far. */
  held: { at: Vec3; for: number };
}

/** Everything solid on the plain, once. */
const SOLIDS = [
  ...rallySolids(MARS_GROUND),
  ...campSolids(MARS_GROUND),
  ...worksSolids(MARS_GROUND),
  ...rallyCrystalSolids(MARS_GROUND),
];

const floorAt = (x: number, z: number) => MARS_GROUND + rallyFloor(x, z);
/** Where a racer rests: the cars roll on the sand and wade the lake, your ship floats over both. */
const restAt = (id: RacerId, x: number, z: number) => {
  const water = id === 'you' && lakeAt(x, z) > 0 ? MARS_GROUND + LAKE.level : -Infinity;
  return Math.max(floorAt(x, z), water) + RACERS[id].ride;
};
const say = (what: RallyNews, text: string | null = null): BattleEvent => ({
  type: 'rally',
  what,
  text,
});

/** The four lined up behind the start, you on the outside. */
export function newRally(): Rally {
  const start = GATES[0];
  const ids: RacerId[] = ['needle', 'rust', 'ox', 'you'];
  const racers = ids.map((id, i): Racer => {
    const s = start.s - 26 - i * 13;
    const c = courseAt(s);
    const lane = [-24, 10, -8, 26][i];
    const x = c.x - Math.cos(c.yaw) * lane;
    const z = c.z + Math.sin(c.yaw) * lane;
    return {
      id,
      pos: [x, restAt(id, x, z), z],
      yaw: c.yaw,
      heading: c.yaw,
      pitch: 0,
      roll: 0,
      swing: 0,
      speed: 0,
      vy: 0,
      air: false,
      wet: false,
      hot: false,
      tank: 1,
      flame: false,
      next: 0,
      passed: 0,
      way: s - start.s,
      lane,
      done: null,
    };
  });
  return {
    phase: 'grid',
    count: GRID_TIME,
    time: 0,
    racers,
    events: [say('count', '3')],
    lost: false,
    skimmed: false,
    held: { at: [0, 0, 0], for: 0 },
  };
}

export const yourRacer = (r: Rally): Racer => r.racers.find((c) => c.id === 'you') as Racer;

/** The order now: those home by their time, the rest by how far they have come. */
export function standings(r: Rally): RacerId[] {
  return [...r.racers]
    .sort((a, b) => {
      if (a.done !== null || b.done !== null)
        return (a.done ?? Number.POSITIVE_INFINITY) - (b.done ?? Number.POSITIVE_INFINITY);
      return b.way - a.way;
    })
    .map((c) => c.id);
}

/** Whether the way from a to b crosses gate i going the right way: between its feet, unless told how
 * far from its middle still counts. */
export function crosses(i: number, a: Vec3, b: Vec3, half = GATES[i].half): boolean {
  const g = GATES[i];
  const f: [number, number] = [Math.sin(g.yaw), Math.cos(g.yaw)];
  const side = (p: Vec3) => (p[0] - g.x) * f[0] + (p[2] - g.z) * f[1];
  const [u, v] = [side(a), side(b)];
  if (u >= 0 || v < 0) return false;
  const t = u / (u - v);
  const x = a[0] + (b[0] - a[0]) * t - g.x;
  const z = a[2] + (b[2] - a[2]) * t - g.z;
  return Math.abs(x * f[1] - z * f[0]) <= half;
}

/** Whether you just flew low through the start in the middle of the fight. */
export function entersRally(before: Vec3, now: Vec3): boolean {
  return now[1] < floorAt(now[0], now[2]) + ENTER_LOW && crosses(0, before, now);
}

/** Metres of race behind a racer: the gates it has passed, and the way since the last. */
function wayOf(c: Racer): number {
  const gap = COURSE_LENGTH / RALLY_GATES;
  const to = nearCourse(c.pos[0], c.pos[2]).s;
  const ahead = (((GATES[c.next].s - to) % COURSE_LENGTH) + COURSE_LENGTH) % COURSE_LENGTH;
  // Past a gate it missed, it has gained nothing.
  const since = c.passed === 0 ? -Math.min(ahead, gap) : gap - Math.min(ahead, gap);
  return Math.max(0, c.passed - 1) * gap + since;
}

/** Moves one racer: turn (right is +), whether the flame is asked for, and the brake. */
function drive(
  r: Rally,
  c: Racer,
  turn: number,
  flame: boolean,
  brake: boolean,
  k: number,
  dt: number,
) {
  const t = RACERS[c.id];
  c.flame = flame && !brake && c.tank > 0;
  c.tank = c.flame
    ? Math.max(0, c.tank - dt / FLAME_BURNS)
    : Math.min(1, c.tank + dt / FLAME_FILLS);
  const you = c.id === 'you';
  if (you) {
    // The Drive game's feel: the turn swings in and out, and a jump bends with it.
    const want = turn * t.turn * (c.air ? AIR_STEER : brake ? 1.35 : 1);
    c.swing = swingTo(c.swing, want, c.air, dt);
    c.yaw = wrapAngle(c.yaw - c.swing * dt);
    if (c.air) c.heading = wrapAngle(c.heading - c.swing * AIR_STEER * dt);
  }
  // A car has no grip in the air: the nose turns a little, the way it goes does not.
  else c.yaw = wrapAngle(c.yaw - turn * t.turn * (c.air ? 0.35 : brake ? 1.35 : 1) * dt);
  const slide = wrapAngle(c.yaw - c.heading);
  if (!c.air) c.heading = wrapAngle(c.heading + slide * Math.min(1, dt * (brake ? 1.9 : 3.4)));
  // The flame pushes harder than the engine pulls; a slide scrubs speed off.
  const want = (brake ? 45 : c.flame ? t.flame : t.pace) * k * (c.wet && !c.air ? t.wet : 1);
  if (!c.air) c.speed += (want - c.speed) * Math.min(1, dt * (c.speed > want ? 0.9 : 1.1));
  if (!c.air) c.speed *= 1 - Math.min(0.5, Math.abs(slide) * 0.35) * dt;

  const before: Vec3 = [...c.pos];
  let x = c.pos[0] + Math.sin(c.heading) * c.speed * dt;
  let z = c.pos[2] + Math.cos(c.heading) * c.speed * dt;

  // Rock and domes push you out; the faster you met them, the more it costs.
  for (const s of SOLIDS) {
    const out = pushOut(s, [x, c.pos[1] + 1, z], t.radius);
    if (!out) continue;
    const nx = out[0] - x;
    const nz = out[2] - z;
    const l = Math.hypot(nx, nz) || 1;
    x = out[0];
    z = out[2];
    // Turned along the rock's face, so you scrape past instead of sticking to it.
    const into = -(Math.sin(c.heading) * nx + Math.cos(c.heading) * nz) / l;
    if (into > 0) {
      const along = Math.atan2(
        Math.sin(c.heading) + (nx / l) * into * 1.15,
        Math.cos(c.heading) + (nz / l) * into * 1.15,
      );
      c.heading = along;
      c.yaw = wrapAngle(c.yaw + wrapAngle(along - c.yaw) * 0.6);
      if (c.id === 'you' && into * c.speed > 12)
        r.events.push({ type: 'bump', pos: [x, c.pos[1], z] });
      c.speed *= 1 - 0.6 * Math.min(1, into);
    }
  }

  // Up and down: on the sand it follows it, off a crest it flies.
  const floor = restAt(c.id, x, z);
  let y = c.pos[1];
  if (c.air) {
    c.vy -= RALLY_G * dt;
    y += c.vy * dt;
    if (y <= floor) {
      y = floor;
      if (c.id === 'you' && c.vy < -9) r.events.push(say('land'));
      c.air = false;
      c.vy = 0;
    }
  } else {
    const fall = c.vy - RALLY_G * dt;
    if (y + fall * dt > floor + 0.05 && c.vy > 3) {
      c.air = true;
      c.vy = fall;
      y += fall * dt;
    } else {
      // The climb it leaves a crest with, evened over a few steps.
      c.vy +=
        (Math.max(-30, Math.min(30, (floor - y) / Math.max(dt, 1e-3))) - c.vy) *
        Math.min(1, dt * 14);
      y = floor;
    }
  }
  const wasWet = c.wet;
  c.wet = !c.air && lakeAt(x, z) > 0.04;
  if (c.id === 'you' && c.wet && !wasWet) r.events.push(say('splash'));
  c.pos = [x, y, z];

  // The nose lies along the slope (or the flight), the body leans into the turn.
  const ahead = 7;
  const slope = c.air
    ? Math.atan2(c.vy, Math.max(30, c.speed)) * 0.8
    : Math.atan2(
        floorAt(x + Math.sin(c.yaw) * ahead, z + Math.cos(c.yaw) * ahead) -
          floorAt(x - Math.sin(c.yaw) * ahead, z - Math.cos(c.yaw) * ahead),
        ahead * 2,
      );
  c.pitch += (slope - c.pitch) * Math.min(1, dt * 7);
  if (you) {
    // In a jump it still leans with the stick; on the sand with the turn and the land's own slope.
    const side = 4;
    const [rx, rz] = [-Math.cos(c.yaw) * side, Math.sin(c.yaw) * side];
    const tip = -Math.atan2(floorAt(x + rx, z + rz) - floorAt(x - rx, z - rz), side * 2);
    c.roll = leanTo(c.roll, c.air ? turn : c.swing / t.turn, c.air, dt, tip);
  } else c.roll += (turn * -0.09 - c.roll) * Math.min(1, dt * 6);

  // The finish has to be driven through; the others forgive a wide line.
  const wide = c.next === 0 ? GATES[0].half : GATE_WIDE;
  if (c.done === null && crosses(c.next, before, c.pos, wide))
    pass(r, c, crosses(c.next, before, c.pos));
  if (c.done === null) c.way = wayOf(c);
}

function pass(r: Rally, c: Racer, clean: boolean) {
  const lapped = c.next === 0 && c.passed > 0;
  c.passed++;
  c.next = (c.next + 1) % RALLY_GATES;
  if (c.passed > 1 && clean) c.tank = Math.min(1, c.tank + GATE_FLAME);
  const you = c.id === 'you';
  if (c.passed > LAPS * RALLY_GATES) {
    c.done = r.time;
    c.way = LAPS * COURSE_LENGTH;
    if (you) {
      r.phase = 'done';
      r.events.push(say('finish'));
    }
  } else if (you && lapped) r.events.push(say('lap', LAPS === 2 ? 'Last lap' : 'Next lap'));
  else if (you && c.passed > 1 && clean) r.events.push(say('gate'));
}

/** A rival drives its own line round the loop, and wanders a little across it. */
function steer(r: Rally, c: Racer, dt: number) {
  const you = yourRacer(r);
  const { s } = nearCourse(c.pos[0], c.pos[2]);
  const look = 45 + c.speed * 0.55;
  const to = courseAt(s + look);
  const lane = c.lane + 16 * Math.sin(s * 0.004 + c.lane);
  const x = to.x - Math.cos(to.yaw) * lane - c.pos[0];
  const z = to.z + Math.sin(to.yaw) * lane - c.pos[2];
  const off = wrapAngle(Math.atan2(x, z) - c.yaw);
  const turn = Math.max(-1, Math.min(1, -off * 3));
  // Flame down the straights, once the tank is well filled, until it is nearly out.
  const straight = Math.abs(wrapAngle(courseAt(s + 260).yaw - c.yaw)) < 0.22;
  const flame = straight && c.done === null && (c.flame ? c.tank > 0.05 : c.tank > 0.75);
  // They ease off a little when far ahead of you and push when far behind, never by much.
  const gap = Math.max(-1, Math.min(1, (you.way - c.way) / 700));
  drive(r, c, turn, flame, false, 1 + 0.07 * gap, dt);
}

/** Cars that touch shove each other aside, the light one further. */
function shove(r: Rally) {
  for (let i = 0; i < r.racers.length; i++) {
    for (let j = i + 1; j < r.racers.length; j++) {
      const a = r.racers[i];
      const b = r.racers[j];
      const dx = b.pos[0] - a.pos[0];
      const dz = b.pos[2] - a.pos[2];
      const d = Math.hypot(dx, dz);
      const near = RACERS[a.id].radius + RACERS[b.id].radius;
      if (d >= near || d < 1e-3 || Math.abs(a.pos[1] - b.pos[1]) > 6) continue;
      const wa = RACERS[a.id].weight;
      const wb = RACERS[b.id].weight;
      const push = (near - d) / d;
      const ka = (push * wb) / (wa + wb);
      const kb = (push * wa) / (wa + wb);
      a.pos = [a.pos[0] - dx * ka, a.pos[1], a.pos[2] - dz * ka];
      b.pos = [b.pos[0] + dx * kb, b.pos[1], b.pos[2] + dz * kb];
      if ((a.id === 'you' || b.id === 'you') && near - d > 0.6)
        r.events.push({ type: 'bump', pos: [...a.pos] });
    }
  }
}

/** Still this near after this many seconds without braking, something holds you: you are helped. */
const HELD = { near: 24, after: 2.5 };

/** Lifts you back to the middle of the track, never past the gate you still have to take. */
function backOnTrack(r: Rally, c: Racer, why = 'Back on the track') {
  const gap = COURSE_LENGTH / RALLY_GATES;
  const from = GATES[c.next].s - gap;
  const near = nearCourse(c.pos[0], c.pos[2]).s;
  const on = (((near - from) % COURSE_LENGTH) + COURSE_LENGTH) % COURSE_LENGTH;
  const p = courseAt(from + (on < gap - 40 ? on : 10));
  c.pos = [p.x, restAt(c.id, p.x, p.z), p.z];
  c.yaw = p.yaw;
  c.heading = p.yaw;
  c.swing = 0;
  c.vy = 0;
  c.air = false;
  c.way = wayOf(c);
  r.held = { at: [...c.pos], for: 0 };
  r.events.push(say('lost', why));
}

/** One step of the race. The pad flies the ship as always: turn, Boost is the flame, Fire brakes. */
export function stepRally(r: Rally, pad: Pad, dt: number, pace = 1) {
  r.events = [];
  if (r.phase === 'grid') {
    const was = Math.ceil(r.count);
    r.count -= dt;
    if (r.count <= 0) {
      r.phase = 'race';
      r.events.push(say('go', 'Go'));
    } else if (Math.ceil(r.count) !== was) r.events.push(say('count', `${Math.ceil(r.count)}`));
    return;
  }
  r.time += dt;
  for (const c of r.racers) {
    if (c.id !== 'you') steer(r, c, dt);
    // Home: your ship runs on down the way by itself.
    else if (c.done !== null) steer(r, c, dt);
    else drive(r, c, pad.turn, pad.boost, pad.fire, pace, dt);
  }
  shove(r);
  const you = yourRacer(r);
  const away = Math.hypot(you.pos[0] - r.held.at[0], you.pos[2] - r.held.at[2]);
  if (you.done !== null || pad.fire || away > HELD.near) r.held = { at: [...you.pos], for: 0 };
  else r.held.for += dt;
  if (r.held.for > HELD.after) backOnTrack(r, you);
  const at = onCourse(you.pos[0], you.pos[2]);
  // Skimming the magma fills the tank.
  const wasHot = you.hot;
  const low = you.pos[1] - floorAt(you.pos[0], you.pos[2]) < HOT_LOW;
  you.hot = you.done === null && low && hotAt(at.s, at.off) < 0;
  if (you.hot) you.tank = Math.min(1, you.tank + dt / HOT_FILLS);
  if (you.hot && !wasHot) {
    r.events.push(say('hot', r.skimmed ? null : 'Magma fills your flame'));
    r.skimmed = true;
  }
  const off = Math.abs(at.off);
  // On along the track without the gate: back before it, not lost.
  const past =
    ((((at.s - GATES[you.next].s) % COURSE_LENGTH) + COURSE_LENGTH * 1.5) % COURSE_LENGTH) -
    COURSE_LENGTH / 2;
  if (you.done === null && you.passed > 0 && past > MISSED && past < MISSED * 3 && off < LOST)
    backOnTrack(r, you, 'You missed a gate');
  if (!r.lost && off > LOST) {
    r.lost = true;
    r.events.push(say('lost', 'Turn back to the flags'));
  } else if (r.lost && off < LOST * 0.7) r.lost = false;
}

/** Puts your ship where your racer is, so the camera, the trails and the fires follow it. */
export function shipFollows(ship: Craft, c: Racer) {
  ship.pos = [...c.pos];
  ship.yaw = c.yaw;
  ship.pitch = c.pitch;
  ship.roll = c.roll;
  ship.speed = c.speed;
}

/** What you can race on: your own ship, or a hover bike (docs/specs/drive-bike.md). */
export type RallyRide = 'ship' | BikeId;
/** The choice at the start; a bike is then chosen in its garage. */
export const RALLY_RIDES = [
  {
    id: 'ship' as const,
    name: 'Your spaceship',
    line: 'The ship you fly, in your own paint.',
    picture: '/fights/space-combat.webp',
  },
  {
    id: 'bike' as const,
    name: 'A hover bike',
    line: 'Nine to choose from, in the paint you like.',
    picture: '/space-robots/bikes/chopper.webp',
  },
];

export interface RallyStatus {
  phase: RallyPhase;
  /** Your place (1 is first), of how many. */
  place: number;
  of: number;
  lap: number;
  laps: number;
  time: number;
  tank: number;
  /** Kilometres an hour. */
  speed: number;
  /** The order of names, first to last. */
  order: string[];
}

export function rallyStatus(r: Rally): RallyStatus {
  const you = yourRacer(r);
  const order = standings(r);
  return {
    phase: r.phase,
    place: order.indexOf('you') + 1,
    of: order.length,
    lap: Math.min(LAPS, Math.max(1, Math.ceil(you.passed / RALLY_GATES))),
    laps: LAPS,
    time: you.done ?? r.time,
    tank: you.tank,
    speed: Math.round(you.speed * 3.6),
    order: order.map((id) => RACERS[id].name),
  };
}

/** 83.4 as "1:23.4". */
export function raceClock(s: number): string {
  const tenths = Math.floor(s * 10 + 1e-6);
  const sec = Math.floor(tenths / 10) % 60;
  return `${Math.floor(tenths / 600)}:${String(sec).padStart(2, '0')}.${tenths % 10}`;
}
