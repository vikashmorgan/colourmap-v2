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

import { asItCame, type Feel, feelOf, type Tune } from './bike-tune';
import type { BikeId } from './bikes';
import { pushOut } from './mars-city';
import { CLIFF_GAP } from './mars-towns';
import { bowled, DECK_HALF, deckAt, deckOff, deckRise, deckUnder, type OnDeck } from './race-decks';
import { RALLY_TRACK, type RaceTrack, type RivalId } from './race-track';
import {
  CROUCH_TIME,
  type Flow,
  fadeFlow,
  fadeSling,
  flowPace,
  HARD,
  hillPace,
  holdUp,
  hopOf,
  keepUp,
  newFlow,
  offWall,
  REAL_JUMP,
  swungOff,
  TUMBLE_TIME,
  type TumbleKind,
  thrown,
} from './ride-flow';
import { AIR_STEER, type Handling, leanTo, SHIP_HANDLING, swingTo } from './ship-feel';
import {
  type BattleEvent,
  type Craft,
  MARS_GROUND,
  type Pad,
  type RallyNews,
  type Vec3,
  wrapAngle,
} from './space';
import { MOUTH } from './space-canyon-land';
import { RALLY_GATES } from './space-rally-land';

export type RacerId = 'you' | RivalId;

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
  // The main racers (docs/specs/drive-bike-racers.md) ride machines of their own: the fast one, the
  // heavy one, two who are quick in the bends, and two who shove.
  nine: {
    name: 'Number Nine',
    pace: 131,
    flame: 158,
    turn: 1.2,
    wet: 0.9,
    weight: 0.9,
    radius: 2.6,
    ride: 2.4,
  },
  hask: {
    name: 'Captain Hask',
    pace: 127,
    flame: 146,
    turn: 1.1,
    wet: 0.9,
    weight: 2,
    radius: 2.8,
    ride: 2.4,
  },
  comrade: {
    name: 'The Comrade',
    pace: 130,
    flame: 153,
    turn: 1.35,
    wet: 0.9,
    weight: 0.8,
    radius: 2.4,
    ride: 2.4,
  },
  hound: {
    name: 'Hound',
    pace: 129,
    flame: 150,
    turn: 1.25,
    wet: 0.9,
    weight: 1.6,
    radius: 2.6,
    ride: 2.4,
  },
  velvet: {
    name: 'Velvet',
    pace: 129,
    flame: 150,
    turn: 1.45,
    wet: 0.9,
    weight: 0.8,
    radius: 2.4,
    ride: 2.4,
  },
  fathom: {
    name: 'Fathom',
    pace: 126,
    flame: 148,
    turn: 1.05,
    wet: 0.95,
    weight: 2.6,
    radius: 2.8,
    ride: 2.4,
  },
};
export const RIVALS = RALLY_TRACK.rivals;

/** The count before the flag drops, in seconds. */
export const GRID_TIME = 3;
/** Seconds a full tank of flame burns, seconds to fill it again, and what a gate gives back. */
export const FLAME_BURNS = 3.2;
export const FLAME_FILLS = 11;
export const GATE_FLAME = 0.12;
/** Seconds the magma beside the track takes to fill the tank while you skim it. */
export const HOT_FILLS = 1.6;
/** And how long riding a pipe takes to. */
export const GRIND_FILLS = 4;
/** Steer harder than this and you go off a pipe's side. */
const STEERS_OFF = 0.75;
/** In a round trough your own weight turns you back down its wall (m/s²), and how soon the swinging
 * from side to side dies down (1/s). */
const SWING = { pull: 105, calm: 0.45 };
/** How sharp a bend is (radians a metre) where its outer wall begins to count, and counts in full; how
 * much a round trough's walls count anywhere; and how much of a bend a trough steers for you: the rest
 * carries you up its outer wall. */
const BEND = { from: 0.0012, full: 0.0028, trough: 0.45, steers: 0.55 };
/** A swing off a wall that pays this much (m/s, before the track's own pace) is told, and counts for
 * your flow. */
const SWUNG = 7;
/** Seconds off a lip in which letting go of the crouch still throws you up. */
const LATE_HOP = 0.25;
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
/** Under the smelter that hangs in the passage, you are on your way to the Canyon Race. */
export const CANYON_LOW = 190;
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
  /** The pipe or high road it rides on now, or null. */
  deck: string | null;
  /** Crouch, tumbles and flow (ride-flow.ts): only yours ever changes. */
  flow: Flow;
}

/** `pit`: all of it holds still while you stand at your team's station after lap one
 * (docs/specs/drive-race-pit.md), and until the count after it is over. */
export type RallyPhase = 'grid' | 'race' | 'pit' | 'done';

export interface Rally {
  track: RaceTrack;
  /** How what you ride turns; the others have their own way. */
  handling: Handling;
  phase: RallyPhase;
  /** Seconds left of the count. */
  count: number;
  /** Race seconds since the flag. */
  time: number;
  racers: Racer[];
  /** What happened this step, for the notes and the sounds. */
  events: BattleEvent[];
  /** Your team waits for you after lap one; and what they changed on your bike. */
  stops: boolean;
  tune: Tune;
  /** You are done at the station, and the count runs. */
  leaving: boolean;
  /** Far off the way (said once, until you are back). */
  lost: boolean;
  /** You have been told what the magma does. */
  skimmed: boolean;
  /** Where you last got away from, and the seconds you have pushed since without getting far. */
  held: { at: Vec3; for: number };
}

/** Everything solid on each track, once. */
const solidsOf = (() => {
  const made = new Map<RaceTrack, ReturnType<RaceTrack['solids']>>();
  return (track: RaceTrack) => {
    const all = made.get(track) ?? track.solids(MARS_GROUND);
    made.set(track, all);
    return all;
  };
})();

const floorAt = (track: RaceTrack, x: number, z: number) => MARS_GROUND + track.floor(x, z);
/** Where a racer rests: the cars roll on the sand and wade the lake, your ship floats over both. */
const restAt = (track: RaceTrack, id: RacerId, x: number, z: number) => {
  const water =
    RACERS[id].ride > 0 && track.water(x, z) > 0 ? MARS_GROUND + track.level : -Infinity;
  return Math.max(floorAt(track, x, z), water) + RACERS[id].ride;
};
const say = (what: RallyNews, text: string | null = null): BattleEvent => ({
  type: 'rally',
  what,
  text,
});

/** Everybody lined up behind the start. `as` is who you are: that one does not race against itself;
 * `handling` is how what you ride turns; `stops`: a team of yours waits after lap one. */
export function newRally(
  track: RaceTrack = RALLY_TRACK,
  as = '',
  handling: Handling = SHIP_HANDLING,
  stops = false,
): Rally {
  const start = track.gates[0];
  // One more than fits waits, for when you race as one of the others.
  const [second, third, first, ...more] = track.rivals
    .filter((id) => id !== as)
    .slice(0, track.lanes.length - 1);
  const grid = [first, second, third, 'you' as const, ...more].map((id, i) => ({ id, i }));
  // You come last of all, whoever stands beside you.
  const order = [...grid.filter((g) => g.id && g.id !== 'you'), grid[3]];
  const racers = order.map(({ id, i }): Racer => {
    const [back, right] = track.grid[i];
    const s = start.s - back;
    const c = track.at(s);
    const x = c.x - Math.cos(c.yaw) * right;
    const z = c.z + Math.sin(c.yaw) * right;
    return {
      id,
      pos: [x, restAt(track, id, x, z), z],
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
      lane: track.lanes[i],
      done: null,
      deck: null,
      flow: newFlow(),
    };
  });
  return {
    track,
    handling,
    phase: 'grid',
    count: GRID_TIME,
    time: 0,
    racers,
    events: [say('count', '3')],
    stops,
    tune: asItCame(),
    leaving: false,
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
export function crosses(
  i: number,
  a: Vec3,
  b: Vec3,
  half?: number,
  track: RaceTrack = RALLY_TRACK,
): boolean {
  const g = track.gates[i];
  const f: [number, number] = [Math.sin(g.yaw), Math.cos(g.yaw)];
  const side = (p: Vec3) => (p[0] - g.x) * f[0] + (p[2] - g.z) * f[1];
  const [u, v] = [side(a), side(b)];
  if (u >= 0 || v < 0) return false;
  const t = u / (u - v);
  const x = a[0] + (b[0] - a[0]) * t - g.x;
  const z = a[2] + (b[2] - a[2]) * t - g.z;
  return Math.abs(x * f[1] - z * f[0]) <= (half ?? g.half);
}

/** Whether you just flew low through the start in the middle of the fight. */
export function entersRally(before: Vec3, now: Vec3): boolean {
  return now[1] < floorAt(RALLY_TRACK, now[0], now[2]) + ENTER_LOW && crosses(0, before, now);
}

/** Whether you just flew in through the passage in the cliff city's wall, low enough to mean it. */
export function entersCanyon(before: Vec3, now: Vec3): boolean {
  return (
    before[0] > MOUTH.x &&
    now[0] <= MOUTH.x &&
    Math.abs(now[2] - MOUTH.z) < CLIFF_GAP.half &&
    now[1] < MARS_GROUND + CANYON_LOW
  );
}

/** Metres of track from the gate before one to it. */
function gapTo(t: RaceTrack, gate: number): number {
  const before = t.gates[(gate + RALLY_GATES - 1) % RALLY_GATES].s;
  return (((t.gates[gate].s - before) % t.length) + t.length) % t.length;
}

/** Metres of race behind a racer: the gates it has passed, and the way since the last. */
function wayOf(t: RaceTrack, c: Racer): number {
  const gap = gapTo(t, c.next);
  const to = t.on(c.pos[0], c.pos[2]).s;
  const ahead = (((t.gates[c.next].s - to) % t.length) + t.length) % t.length;
  // Past a gate it missed, it has gained nothing.
  const since = c.passed === 0 ? -Math.min(ahead, gap) : gap - Math.min(ahead, gap);
  const past = Math.max(0, c.passed - 1);
  const [last, first] = [t.gates[past % RALLY_GATES].s, t.gates[0].s];
  const lap = (((last - first) % t.length) + t.length) % t.length;
  return Math.floor(past / RALLY_GATES) * t.length + lap + since;
}

/** The deck of the track a racer is on, or comes down onto. */
const deckOf = (track: RaceTrack, x: number, y: number, z: number, on: boolean): OnDeck | null =>
  track.decks ? deckUnder(track, track.decks, x, y - MARS_GROUND, z, on ? 3.5 : 1.6) : null;

/** Your jumps, tumbles and pipes, before you are moved: how the pad changes how you fly. */
function ride(r: Rally, c: Racer, pad: Pad, dt: number) {
  const f = c.flow;
  fadeFlow(f, dt);
  if (f.tumble) {
    // Down before it is through, it comes upright quickly.
    f.tumble.u += (dt / TUMBLE_TIME) * (c.air ? 1 : 2.5);
    if (f.tumble.u >= 1) f.tumble = null;
  }
  if (c.air) {
    f.aloft += dt;
    // Let go a moment after the lip still counts; later it is only standing up again.
    if (f.crouch > 0 && pad.climb <= 0.6) {
      if (f.aloft < LATE_HOP) hop(r, c);
      else f.crouch = 0;
    }
    return;
  }
  // Crouch while you hold it, and up when you let go.
  if (pad.climb > 0.6) f.crouch = Math.min(1, f.crouch + dt / CROUCH_TIME);
  else if (f.crouch > 0) hop(r, c);
  const deck = r.track.decks?.find((d) => d.id === c.deck);
  if (c.deck && deck && deck.kind !== 'road') {
    const was = f.grind;
    f.grind += dt;
    c.tank = Math.min(1, c.tank + dt / GRIND_FILLS);
    if (was < 0.5 && f.grind >= 0.5) {
      keepUp(f);
      r.events.push(say('grind', deck.kind === 'pipe' ? 'Riding the pipe' : 'Through the wreck'));
    }
  } else f.grind = 0;
}
function hop(r: Rally, c: Racer) {
  // On a ramp it adds to what the ramp gives.
  c.vy = Math.max(0, c.vy) + hopOf(c.flow.crouch) * feelOf(r.tune).hop;
  c.flow.crouch = 0;
  c.air = true;
  c.pos = [c.pos[0], c.pos[1] + 0.1, c.pos[2]];
  r.events.push(say('hop'));
}
/** A wall met hard: up off the ground and over, your flow gone. It never holds you there. */
function throwOver(r: Rally, c: Racer, kind: TumbleKind) {
  const f = c.flow;
  f.tumble = { kind, u: 0 };
  f.crouch = 0;
  f.chain = 0;
  f.sling = 0;
  // Just high enough to come down upright again.
  c.vy = ((r.track.pull ?? RALLY_G) * TUMBLE_TIME) / 2;
  c.air = true;
  c.pos = [c.pos[0], c.pos[1] + 0.1, c.pos[2]];
  r.events.push(say('flip', 'Into the rock'));
}
/** Down again: a long jump carries your speed on, but not out of a tumble. */
function touchDown(c: Racer) {
  const f = c.flow;
  if (!f.tumble && f.aloft > REAL_JUMP) {
    keepUp(f);
    c.speed += 6;
  }
  f.aloft = 0;
}

/** Out of one half of the ship you fly at the other: a light hand on your nose, as long as you do not
 * steer yourself. */
function toNextHull(track: RaceTrack, c: Racer, dt: number) {
  const { s, off } = track.on(c.pos[0], c.pos[2]);
  const d = track.decks?.find((q) => q.kind === 'ship' && s > q.from - 80 && s < q.from + 12);
  if (!d || Math.abs(off - deckOff(d, d.from)) > 34) return;
  const to = track.at(d.from + 55);
  const mid = deckOff(d, d.from + 55);
  const x = to.x + Math.cos(to.yaw) * mid - c.pos[0];
  const z = to.z - Math.sin(to.yaw) * mid - c.pos[2];
  const by = wrapAngle(Math.atan2(x, z) - c.heading) * Math.min(1, dt * 2.4);
  c.heading = wrapAngle(c.heading + by);
  c.yaw = wrapAngle(c.yaw + by);
}

const ramp = (a: number, b: number, v: number) => {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
/** The wall you ride on at a place: how high up it you are (m), how much a drop off it counts, how
 * round the ground is, and how much of a banked bend it is. */
export function wallAt(
  track: RaceTrack,
  x: number,
  z: number,
  deck: OnDeck | null,
): { high: number; worth: number; round: number; bank: number } {
  const { s, off } = track.on(x, z);
  if (deck && deck.deck.kind !== 'ship') return { high: 0, worth: 0, round: 0, bank: 0 };
  const bend = wrapAngle(track.at(s + 30).yaw - track.at(s - 30).yaw) / 60;
  const away = deck ? deck.away : off;
  // Turning toward + throws you to -.
  const outer = away * bend < 0 ? ramp(BEND.from, BEND.full, Math.abs(bend)) : 0;
  const mid = track.at(s);
  const high = deck
    ? deckRise(deck.deck, s, away)
    : Math.max(0, track.floor(x, z) - track.floor(mid.x, mid.z));
  const round = deck ? bowled(deck.deck, s) : (track.trough?.(s) ?? 0);
  return { high, worth: Math.max(BEND.trough * round, outer), round, bank: outer * (1 - round) };
}

/** The rivals ride as they came. */
const PLAIN_FEEL: Feel = feelOf(asItCame());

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
  const { track } = r;
  const you = c.id === 'you';
  const feel = you ? feelOf(r.tune) : PLAIN_FEEL;
  const pace = track.pace ?? 1;
  const floorAt = (x: number, z: number) => MARS_GROUND + track.floor(x, z);
  c.flame = flame && !brake && c.tank > 0;
  c.tank = c.flame
    ? Math.max(0, c.tank - dt / (FLAME_BURNS * feel.burns))
    : Math.min(1, c.tank + dt / FLAME_FILLS);
  const h = you ? r.handling : SHIP_HANDLING;
  // What you ride, and on top of it what your team changed.
  const [tight, quick] = [t.turn * h.turn * feel.turn, h.quick * feel.quick];
  if (you) {
    // The Drive game's feel: the turn swings in and out, and a jump bends with it.
    const want = turn * tight * (c.air ? AIR_STEER : brake ? 1.35 : 1);
    c.swing = swingTo(c.swing, want, c.air, dt, quick);
    c.yaw = wrapAngle(c.yaw - c.swing * dt);
    if (c.air) c.heading = wrapAngle(c.heading - c.swing * AIR_STEER * dt);
  }
  // A rival has less hold on the air than you: its nose turns a little, and the way it goes less.
  else {
    c.yaw = wrapAngle(c.yaw - turn * t.turn * (c.air ? 0.35 : brake ? 1.35 : 1) * dt);
    if (c.air) c.heading = wrapAngle(c.heading - turn * t.turn * 0.25 * dt);
  }
  if (you && c.air && Math.abs(turn) < 0.3) toNextHull(track, c, dt);
  const slide = wrapAngle(c.yaw - c.heading);
  if (!c.air)
    c.heading = wrapAngle(c.heading + slide * Math.min(1, dt * (brake ? 1.9 : 3.4) * h.grip));
  // The flame pushes harder than the engine pulls; a slide scrubs speed off.
  const hill = you ? hillPace(Math.atan2(c.vy, Math.max(30, c.speed))) * flowPace(c.flow) : 1;
  const want =
    (brake ? 45 : (c.flame ? t.flame * feel.flame : t.pace) * feel.pace) *
      pace *
      k *
      hill *
      (c.wet && !c.air ? t.wet : 1) +
    (you && !brake ? c.flow.sling : 0);
  if (!c.air)
    c.speed += (want - c.speed) * Math.min(1, dt * (c.speed > want ? 0.9 : 1.1 * feel.start));
  if (!c.air) c.speed *= 1 - Math.min(0.5, Math.abs(slide) * 0.35 * h.scrub) * dt;

  const before: Vec3 = [...c.pos];
  let x = c.pos[0] + Math.sin(c.heading) * c.speed * dt;
  let z = c.pos[2] + Math.cos(c.heading) * c.speed * dt;

  // Rock and domes push you out; the faster you met them, the more it costs.
  const meet = (tx: number, tz: number, nx: number, nz: number, costs: number) => {
    x = tx;
    z = tz;
    // Turned along the rock's face, so you scrape past instead of sticking to it.
    const into = -(Math.sin(c.heading) * nx + Math.cos(c.heading) * nz);
    if (into <= 0) return;
    const along = Math.atan2(
      Math.sin(c.heading) + nx * into * 1.15,
      Math.cos(c.heading) + nz * into * 1.15,
    );
    c.heading = along;
    c.yaw = wrapAngle(c.yaw + wrapAngle(along - c.yaw) * 0.6);
    if (you && costs > 0 && into * c.speed > 12)
      r.events.push({ type: 'bump', pos: [x, c.pos[1], z] });
    if (you && costs > 0 && into * c.speed > HARD * pace && !c.flow.tumble) {
      // The rock lies to the left when it pushes you to the right.
      const side = -(nx * Math.cos(c.heading) - nz * Math.sin(c.heading));
      throwOver(r, c, thrown(into, side));
    }
    c.speed *= 1 - costs * feel.rock * Math.min(1, into);
  };
  for (const s of solidsOf(track)) {
    const out = pushOut(s, [x, c.pos[1] + 1, z], t.radius);
    if (!out) continue;
    const nx = out[0] - x;
    const nz = out[2] - z;
    const l = Math.hypot(nx, nz) || 1;
    meet(out[0], out[2], nx / l, nz / l, 0.6);
  }
  const wall = track.hold?.(x, z, t.radius, c.pos[1] - MARS_GROUND);
  if (wall) meet(wall.x, wall.z, wall.nx, wall.nz, wall.soft ? 0 : 0.45);

  // Up and down: on the sand it follows it, off a crest it flies. Only you ride the pipes and the
  // high roads: they hold you on unless you steer off.
  let y = c.pos[1];
  const deck = you ? deckOf(track, x, y - t.ride, z, c.deck !== null) : null;
  // Steering back to its middle (turn + is right, away + is left) never throws you off.
  const back = deck !== null && Math.abs(deck.away) > 1 && turn * deck.away > 0;
  const round = deck?.deck.kind === 'ship';
  if (deck && !round && !c.air && (back || Math.abs(turn) < STEERS_OFF)) {
    // How far off the part of it that holds you: all of a pipe, only the edges of a road.
    const free = deck.deck.kind === 'pipe' ? 0 : DECK_HALF[deck.deck.kind] * 0.4;
    const out = Math.sign(deck.away) * Math.max(0, Math.abs(deck.away) - free);
    const { yaw } = track.at(track.on(x, z).s);
    const pull = out * Math.min(1, dt * 9);
    x -= Math.cos(yaw) * pull;
    z += Math.sin(yaw) * pull;
    if (out !== 0) {
      const along = wrapAngle(yaw - c.heading) * Math.min(1, dt * 6);
      c.heading = wrapAngle(c.heading + along);
      c.yaw = wrapAngle(c.yaw + along);
    }
  }
  const floor = Math.max(
    restAt(track, c.id, x, z),
    deck ? MARS_GROUND + deck.top + t.ride : -Infinity,
  );
  // Over the top of a swing up a wall it stays on it; only a rise along the way itself is a jump.
  const clings = () => {
    if (!you) return false;
    const w = wallAt(track, x, z, null);
    if (w.round > 0.3) return true;
    if (w.bank < 0.3 || w.high < 2) return false;
    const { yaw } = track.at(track.on(x, z).s);
    const back = 6;
    const behind = floorAt(x - Math.sin(yaw) * back, z - Math.cos(yaw) * back);
    return ((floorAt(x, z) - behind) / back) * c.speed < 9;
  };
  // Over a deck's end or its side there is nothing under you at once.
  const off = c.deck !== null && !deck && y - floor > 1;
  c.deck = deck && (!c.air || y <= floor) ? deck.deck.id : null;
  if (c.air) {
    c.vy -= (track.pull ?? RALLY_G) * dt;
    y += c.vy * dt;
    if (y <= floor) {
      y = floor;
      if (you && c.vy < -9) r.events.push(say('land'));
      c.air = false;
      c.vy = 0;
      if (you) touchDown(c);
    }
  } else {
    // Over a long hill it holds the sand; only a crest that drops away quicker lets it fly.
    const fall = c.vy - (track.hug ?? RALLY_G) * dt;
    // A pipe or a high road holds you to its end, unless you jump off it.
    if (off || (!deck && y + fall * dt > floor + 0.05 && c.vy > 3 && !clings())) {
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
  c.wet = !c.air && track.water(x, z) > 0.04;
  if (c.id === 'you' && c.wet && !wasWet) r.events.push(say('splash'));
  c.pos = [x, y, z];

  // Off a wall and back inside: what you climbed you get back, and more.
  const wall1 = you && !c.air ? wallAt(track, x, z, deck) : null;
  if (you) fadeSling(c.flow, dt);
  if (wall1) {
    const { yaw } = track.at(track.on(x, z).s);
    const across = (x - before[0]) * Math.cos(yaw) - (z - before[2]) * Math.sin(yaw);
    c.speed += offWall(c.flow, wall1.high, brake ? 0 : wall1.worth, across, pace);
    const paid = swungOff(c.flow);
    if (paid > SWUNG * pace) {
      keepUp(c.flow);
      r.events.push(say('swing', `Off the wall +${Math.round(paid * 3.6)}`));
    }
  }

  // The nose lies along the slope (or the flight), the body leans into the turn.
  const ahead = 7;
  // On a deck its own top is the ground.
  const top = deck && c.deck ? deck.deck : null;
  const under = (px: number, pz: number) =>
    top ? MARS_GROUND + deckAt(track, top, px, pz) : floorAt(px, pz);
  const slope = c.air
    ? Math.atan2(c.vy, Math.max(30, c.speed)) * 0.8
    : Math.atan2(
        under(x + Math.sin(c.yaw) * ahead, z + Math.cos(c.yaw) * ahead) -
          under(x - Math.sin(c.yaw) * ahead, z - Math.cos(c.yaw) * ahead),
        ahead * 2,
      );
  c.pitch += (slope - c.pitch) * Math.min(1, dt * 7);
  if (you || t.ride > 0) {
    // In a jump it still leans with the stick; on the sand with the turn and the land's own slope.
    const side = 4;
    const [rx, rz] = [-Math.cos(c.yaw) * side, Math.sin(c.yaw) * side];
    const tip = -Math.atan2(under(x + rx, z + rz) - under(x - rx, z - rz), side * 2);
    let lean = 1;
    if (you && !c.air) {
      // The wall of a trough turns you back down: let go, and you swing from side to side.
      const { s } = track.on(x, z);
      const k = wall1?.round ?? 0;
      if (k > 0) {
        // The wall itself tilts you: the turn adds less there.
        lean = 1 - 0.6 * k;
        const down = -SWING.pull * pace ** 2 * Math.sin(tip) * Math.cos(tip);
        const home = wrapAngle(track.at(s).yaw - c.heading) * SWING.calm * pace;
        // It bends with the way, so a bend alone does not pin you to its outer wall.
        const bend = wrapAngle(track.at(s + c.speed * dt).yaw - track.at(s).yaw);
        const by = k * ((down / Math.max(60, c.speed) + home) * dt + BEND.steers * bend);
        c.heading = wrapAngle(c.heading + by);
        c.yaw = wrapAngle(c.yaw + by);
      } else if (wall1 && wall1.bank > 0 && turn === 0) {
        // The bank of an open bend turns you back too, softer.
        const by =
          ((-0.5 * SWING.pull * pace ** 2 * wall1.bank * Math.sin(tip) * Math.cos(tip)) /
            Math.max(60, c.speed)) *
          dt;
        c.heading = wrapAngle(c.heading + by);
        c.yaw = wrapAngle(c.yaw + by);
      }
    }
    const by = c.air || !you ? turn : (c.swing / tight) * lean;
    c.roll = leanTo(c.roll, by, c.air, dt, tip, quick);
  } else c.roll += (turn * -0.09 - c.roll) * Math.min(1, dt * 6);

  // The finish has to be driven through; the others forgive a wide line.
  const wide = c.next === 0 ? track.gates[0].half : GATE_WIDE;
  if (c.done === null && crosses(c.next, before, c.pos, wide, track))
    pass(r, c, crosses(c.next, before, c.pos, undefined, track));
  if (c.done === null) c.way = wayOf(track, c);
}

/** What you read as a lap begins. */
function lapSaid(r: Rally): BattleEvent {
  const lap = Math.ceil(yourRacer(r).passed / RALLY_GATES);
  return say('lap', lap === r.track.laps ? (r.track.last ?? 'Last lap') : `Lap ${lap}`);
}

function pass(r: Rally, c: Racer, clean: boolean) {
  const lapped = c.next === 0 && c.passed > 0;
  c.passed++;
  c.next = (c.next + 1) % RALLY_GATES;
  if (c.passed > 1 && clean) c.tank = Math.min(1, c.tank + GATE_FLAME);
  const you = c.id === 'you';
  const { laps } = r.track;
  if (c.passed > laps * RALLY_GATES) {
    c.done = r.time;
    c.way = laps * r.track.length;
    if (you) {
      r.phase = 'done';
      r.events.push(say('finish'));
    }
  } else if (you && lapped) {
    if (r.stops && c.passed === RALLY_GATES + 1) {
      r.phase = 'pit';
      r.events.push(say('pit'));
    } else r.events.push(lapSaid(r));
  } else if (you && c.passed > 1 && clean) {
    holdUp(c.flow);
    r.events.push(say('gate'));
  }
}

/** A rival drives its own line round the loop, and wanders a little across it. */
function steer(r: Rally, c: Racer, dt: number) {
  const you = yourRacer(r);
  const { track } = r;
  const { s } = track.on(c.pos[0], c.pos[2]);
  const look = 45 + c.speed * 0.55;
  const to = track.at(s + look);
  const free = c.lane + track.sway * Math.sin(s * 0.004 + c.lane);
  const lane = track.line?.(s + look, free) ?? free;
  const x = to.x - Math.cos(to.yaw) * lane - c.pos[0];
  const z = to.z + Math.sin(to.yaw) * lane - c.pos[2];
  const off = wrapAngle(Math.atan2(x, z) - c.yaw);
  const turn = Math.max(-1, Math.min(1, -off * 3));
  // Flame down the straights, once the tank is well filled, until it is nearly out.
  const straight = Math.abs(wrapAngle(track.at(s + 260).yaw - c.yaw)) < 0.22;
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
      const heavy = (c: Racer) =>
        RACERS[c.id].weight * (c.id === 'you' ? feelOf(r.tune).weight : 1);
      const wa = heavy(a);
      const wb = heavy(b);
      const push = (near - d) / d;
      const ka = (push * wb) / (wa + wb);
      const kb = (push * wa) / (wa + wb);
      a.pos = [a.pos[0] - dx * ka, a.pos[1], a.pos[2] - dz * ka];
      b.pos = [b.pos[0] + dx * kb, b.pos[1], b.pos[2] + dz * kb];
      // Shoved up a slope, never into it.
      for (const c of [a, b])
        c.pos[1] = Math.max(c.pos[1], restAt(r.track, c.id, c.pos[0], c.pos[2]));
      if ((a.id === 'you' || b.id === 'you') && near - d > 0.6)
        r.events.push({ type: 'bump', pos: [...a.pos] });
    }
  }
}

/** Still this near after this many seconds without braking, something holds you: you are helped. */
const HELD = { near: 24, after: 2.5 };

/** Lifts you back to the middle of the track, never past the gate you still have to take. */
function backOnTrack(r: Rally, c: Racer, why = 'Back on the track') {
  const t = r.track;
  const gap = gapTo(t, c.next);
  const from = t.gates[c.next].s - gap;
  const near = t.on(c.pos[0], c.pos[2]).s;
  const on = (((near - from) % t.length) + t.length) % t.length;
  const p = t.at(from + (on < gap - 40 ? on : 10));
  const lane = t.line?.(t.on(p.x, p.z).s, 0) ?? 0;
  const [x, z] = [p.x - Math.cos(p.yaw) * lane, p.z + Math.sin(p.yaw) * lane];
  c.pos = [x, restAt(t, c.id, x, z), z];
  c.yaw = p.yaw;
  c.heading = p.yaw;
  c.swing = 0;
  c.vy = 0;
  c.air = false;
  c.deck = null;
  c.flow = newFlow();
  c.way = wayOf(t, c);
  r.held = { at: [...c.pos], for: 0 };
  r.events.push(say('lost', why));
}

/** What your team changes on your bike while you stand there. */
export function tuneUp(r: Rally, tune: Tune) {
  if (r.phase === 'pit' && !r.leaving) r.tune = tune;
}
/** Done at the station: a count, and everybody rides on from where they were. */
export function leavePit(r: Rally) {
  if (r.phase !== 'pit' || r.leaving) return;
  r.leaving = true;
  r.count = GRID_TIME;
  // As with the grid's: the first number is there at once.
  r.events = [say('count', `${GRID_TIME}`)];
}

/** One step of the race. The pad flies the ship as always: turn, Boost is the flame, Fire brakes. */
export function stepRally(r: Rally, pad: Pad, dt: number, pace = 1) {
  r.events = [];
  const t = r.track;
  if (r.phase === 'pit' && !r.leaving) return;
  if (r.phase === 'grid' || r.phase === 'pit') {
    const was = Math.ceil(r.count);
    r.count -= dt;
    if (r.count <= 0) {
      const lap = r.phase === 'pit' ? lapSaid(r) : null;
      r.phase = 'race';
      r.leaving = false;
      r.events.push(lap ?? say('go', 'Go'));
    } else if (Math.ceil(r.count) !== was) r.events.push(say('count', `${Math.ceil(r.count)}`));
    return;
  }
  r.time += dt;
  for (const c of r.racers) {
    if (c.id !== 'you') steer(r, c, dt);
    // Home: your ship runs on down the way by itself.
    else if (c.done !== null) steer(r, c, dt);
    else {
      ride(r, c, pad, dt);
      drive(r, c, pad.turn, pad.boost, pad.fire && !c.air, pace, dt);
    }
  }
  shove(r);
  const you = yourRacer(r);
  const away = Math.hypot(you.pos[0] - r.held.at[0], you.pos[2] - r.held.at[2]);
  if (you.done !== null || pad.fire || away > HELD.near) r.held = { at: [...you.pos], for: 0 };
  else r.held.for += dt;
  if (r.held.for > HELD.after) backOnTrack(r, you);
  const at = t.on(you.pos[0], you.pos[2]);
  // Skimming the magma fills the tank.
  const wasHot = you.hot;
  const low = you.pos[1] - floorAt(t, you.pos[0], you.pos[2]) < HOT_LOW;
  you.hot = you.done === null && low && t.hotAt(at.s, at.off) < 0;
  if (you.hot) you.tank = Math.min(1, you.tank + dt / HOT_FILLS);
  if (you.hot && !wasHot) {
    r.events.push(say('hot', r.skimmed ? null : t.hot));
    r.skimmed = true;
  }
  const off = Math.abs(at.off);
  // On along the track without the gate: back before it, not lost.
  const past =
    ((((at.s - t.gates[you.next].s) % t.length) + t.length * 1.5) % t.length) - t.length / 2;
  if (you.done === null && you.passed > 0 && past > MISSED && past < MISSED * 3 && off < LOST)
    backOnTrack(r, you, `You missed a ${t.gate.toLowerCase()}`);
  if (!r.lost && off > LOST) {
    r.lost = true;
    r.events.push(say('lost', t.back));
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

/** What you can race on: your own ship, a hover bike (docs/specs/drive-bike.md), or the machine your
 * racer came with (docs/specs/drive-bike-racers.md). */
export type RallyRide = 'ship' | BikeId | 'own';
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
  /** Which race it is. */
  name: string;
  phase: RallyPhase;
  /** You are at your team's station, and what is changed on your bike. */
  pit: boolean;
  tune: Tune;
  /** Your place (1 is first), of how many. */
  place: number;
  of: number;
  lap: number;
  laps: number;
  time: number;
  tank: number;
  /** Good things done in a row (0 to 5). */
  flow: number;
  /** Kilometres an hour. */
  speed: number;
  /** The order of names, first to last. */
  order: string[];
}

export function rallyStatus(r: Rally): RallyStatus {
  const you = yourRacer(r);
  const order = standings(r);
  return {
    name: r.track.name,
    phase: r.phase,
    pit: r.phase === 'pit' && !r.leaving,
    tune: r.tune,
    place: order.indexOf('you') + 1,
    of: order.length,
    lap: Math.min(r.track.laps, Math.max(1, Math.ceil(you.passed / RALLY_GATES))),
    laps: r.track.laps,
    time: you.done ?? r.time,
    tank: you.tank,
    flow: you.flow.chain,
    // At the station you stand.
    speed: r.phase === 'pit' && !r.leaving ? 0 : Math.round(you.speed * 3.6),
    order: order.map((id) => RACERS[id].name),
  };
}

/** 83.4 as "1:23.4". */
export function raceClock(s: number): string {
  const tenths = Math.floor(s * 10 + 1e-6);
  const sec = Math.floor(tenths / 10) % 60;
  return `${Math.floor(tenths / 600)}:${String(sec).padStart(2, '0')}.${tenths % 10}`;
}
