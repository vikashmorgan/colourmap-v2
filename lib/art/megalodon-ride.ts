/**
 * The rules of the megalodon ride (docs/specs/drive-megalodon.md): how the golden shark swims
 * through open space with you on its back, what its laser eyes burn, what it swallows in a lunge,
 * and how the pirates circle it. Pure: no three.js.
 */

import type { Cue, Ear } from './space-sound';
import { panOf } from './space-sound';

export type V3 = [number, number, number];

/** Metres a second: idling, swimming, and lunging. */
export const DRIFT = 26;
export const DASH = 95;
/** How long a lunge lasts, and the rest after it (s). */
export const LUNGE = 1.1;
export const REST = 2.2;
/** How far the eyes burn (m), and how far from straight ahead they find a pirate (radians). */
export const REACH = 230;
export const SIGHT = 0.9;
/** You swim inside this ball; past it the shark comes round by itself. */
export const SEA = 760;
/** The biggest rock it can burn or break (radius, m). */
export const BREAKS = 13;
/** How far its mouth is from its middle, and how wide it bites. */
export const MOUTH = 8;
const BITE = 8;
/** Its own size against a rock. */
const GIRTH = 4;
const PIRATE_HP = 0.9;
const PIRATE_SPEED = 44;
const QUIET = 5;

export interface SharkPad {
  /** Right is +, up is +. */
  x: number;
  y: number;
  fire: boolean;
}
export const STILL: SharkPad = { x: 0, y: 0, fire: false };

export interface Shark {
  pos: V3;
  yaw: number;
  pitch: number;
  speed: number;
  /** How hard it is turning, right +, and climbing, up +; both ease in. */
  turn: number;
  climb: number;
  /** Seconds left of a lunge, and until the next can start. */
  lunge: number;
  rest: number;
}

export interface Pirate {
  id: number;
  pos: V3;
  vel: V3;
  hp: number;
  /** Where it is in its weave to and fro ahead of you, how far off it keeps, and how high. */
  angle: number;
  far: number;
  lift: number;
  /** Seconds to its next shot. */
  cool: number;
}

export interface SeaRock {
  pos: V3;
  r: number;
  shape: number;
  hp: number;
}

export interface Bolt {
  pos: V3;
  vel: V3;
  life: number;
}

export type SharkEvent =
  | { type: 'wave'; count: number }
  | { type: 'clear' }
  | { type: 'lunge' }
  | { type: 'burn'; pos: V3 }
  | { type: 'pop'; pos: V3 }
  | { type: 'eat'; pos: V3 }
  | { type: 'smash'; pos: V3; r: number }
  | { type: 'bump'; pos: V3 }
  | { type: 'shot'; pos: V3 }
  | { type: 'clang'; pos: V3 };

/** Where the eyes are looking, and whether that is on something. */
export interface Gaze {
  at: V3;
  on: boolean;
}

export interface SharkRide {
  shark: Shark;
  pirates: Pirate[];
  rocks: SeaRock[];
  bolts: Bolt[];
  gaze: Gaze;
  firing: boolean;
  wave: number;
  /** Seconds of quiet left before the next wave, or -1 in one. */
  wait: number;
  /** Pirates gone, burnt or swallowed. */
  taken: number;
  t: number;
  since: number;
  nextId: number;
  events: SharkEvent[];
  rand: () => number;
}

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: V3, b: V3): V3 => add(a, b, -1);
const len = (a: V3) => Math.hypot(...a);
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (k: number, dt: number) => 1 - Math.exp(-k * dt);

/** The way something faces. */
export const aheadOf = (yaw: number, pitch: number): V3 => [
  Math.sin(yaw) * Math.cos(pitch),
  Math.sin(pitch),
  Math.cos(yaw) * Math.cos(pitch),
];

export const mouthOf = (s: Shark): V3 => add(s.pos, aheadOf(s.yaw, s.pitch), MOUTH);

/** The rocks of the field: none where you start, big ones to swim round and small ones to break. */
export function seaRocks(rand: () => number, n = 110): SeaRock[] {
  const out: SeaRock[] = [];
  while (out.length < n) {
    const yaw = rand() * Math.PI * 2;
    const far = 90 + rand() * (SEA - 120);
    const pos: V3 = [Math.sin(yaw) * far, (rand() - 0.5) * 360, Math.cos(yaw) * far];
    const r = rand() < 0.3 ? 22 + rand() * 26 : 4 + rand() * (BREAKS - 5);
    // Never one inside another: there is always a way between.
    if (out.some((o) => len(sub(o.pos, pos)) < o.r + r + 16)) continue;
    out.push({ pos, r, shape: Math.floor(rand() * 4), hp: 0.35 + r * 0.05 });
  }
  return out;
}

export function newSharkRide(rand: () => number = Math.random): SharkRide {
  return {
    shark: {
      pos: [0, 0, 0],
      yaw: 0,
      pitch: 0,
      speed: DRIFT,
      turn: 0,
      climb: 0,
      lunge: 0,
      rest: 0,
    },
    pirates: [],
    rocks: seaRocks(rand),
    bolts: [],
    gaze: { at: [0, 0, REACH], on: false },
    firing: false,
    wave: 0,
    wait: QUIET,
    taken: 0,
    t: 0,
    since: 0,
    nextId: 1,
    events: [],
    rand,
  };
}

export function takeSharkEvents(r: SharkRide): SharkEvent[] {
  const out = r.events;
  r.events = [];
  return out;
}

/** Springs forward, mouth wide. False while it still rests from the last one. */
export function lunge(r: SharkRide): boolean {
  const s = r.shark;
  if (s.lunge > 0 || s.rest > 0) return false;
  s.lunge = LUNGE;
  r.events.push({ type: 'lunge' });
  return true;
}

function swim(r: SharkRide, pad: SharkPad, dt: number) {
  const s = r.shark;
  let [x, y] = [clamp(pad.x, -1, 1), clamp(pad.y, -1, 1)];
  const out = len(s.pos);
  if (out > SEA) {
    // Home is that way: the shark leans into it, harder the further out it is.
    const home = unit(sub([0, 0, 0], s.pos));
    const off = Math.atan2(home[0], home[2]) - s.yaw;
    const round = Math.atan2(Math.sin(off), Math.cos(off));
    const pull = clamp((out - SEA) / 60, 0, 1);
    x += (clamp(-round * 2, -1, 1) - x) * pull;
    y += (clamp((Math.asin(home[1]) - s.pitch) * 2, -1, 1) - y) * pull;
  }
  s.turn += (x - s.turn) * ease(3.2, dt);
  s.climb += (y - s.climb) * ease(3.2, dt);
  s.yaw -= s.turn * 1.05 * dt;
  s.pitch = clamp(s.pitch + s.climb * 0.8 * dt, -1.05, 1.05);
  // Let go, it levels out slowly, so you never lose which way is up.
  if (Math.abs(y) < 0.05) s.pitch -= s.pitch * ease(0.5, dt);
  if (s.lunge > 0) {
    s.lunge -= dt;
    if (s.lunge <= 0) {
      s.lunge = 0;
      s.rest = REST;
    }
  } else s.rest = Math.max(0, s.rest - dt);
  s.speed += ((s.lunge > 0 ? DASH : DRIFT) - s.speed) * ease(s.lunge > 0 ? 7 : 1.6, dt);
  s.pos = add(s.pos, aheadOf(s.yaw, s.pitch), s.speed * dt);
}

/** How far along a ray a ball is met, or null. */
export function meets(from: V3, way: V3, at: V3, r: number): number | null {
  const to = sub(at, from);
  const along = dot(to, way);
  if (along < 0) return null;
  const miss2 = dot(to, to) - along * along;
  return miss2 > r * r ? null : Math.max(0, along - Math.sqrt(r * r - miss2));
}

/** Turns the eyes on the nearest pirate in sight, else on a small rock just ahead, else forward. */
function look(r: SharkRide, dt: number) {
  const { shark: s, gaze } = r;
  const from = mouthOf(s);
  const ahead = aheadOf(s.yaw, s.pitch);
  const best = <T extends { pos: V3 }>(list: T[], sight: number): T | null => {
    let found: T | null = null;
    let near = REACH;
    for (const o of list) {
      const to = sub(o.pos, from);
      const d = len(to);
      if (d < near && dot(unit(to), ahead) > Math.cos(sight)) [found, near] = [o, d];
    }
    return found;
  };
  const pirate = best(r.pirates, SIGHT);
  const goal =
    pirate ??
    best(
      r.rocks.filter((o) => o.hp > 0 && o.r <= BREAKS),
      0.22,
    );
  const want = goal?.pos ?? add(from, ahead, REACH);
  // It sweeps from one thing to the next, and holds on to what it has found.
  const k = goal ? ease(14, dt) : ease(8, dt);
  gaze.at = add(gaze.at, sub(want, gaze.at), k);
  gaze.on = goal !== null && len(sub(goal.pos, gaze.at)) < 6;
}

function burn(r: SharkRide, dt: number) {
  const from = mouthOf(r.shark);
  const way = unit(sub(r.gaze.at, from));
  // The first thing in the way takes it, whatever the eyes were after.
  let far = Math.min(REACH, len(sub(r.gaze.at, from)) + 4);
  let what: Pirate | SeaRock | null = null;
  for (const p of r.pirates) {
    const d = meets(from, way, p.pos, 5);
    if (d !== null && d < far) [what, far] = [p, d];
  }
  for (const o of r.rocks) {
    const d = o.hp > 0 ? meets(from, way, o.pos, o.r * 0.9) : null;
    if (d !== null && d < far) [what, far] = [o, d];
  }
  if (!what) return;
  const at = add(from, way, far);
  r.gaze = { at, on: true };
  if (r.since >= 0.12) {
    r.since = 0;
    r.events.push({ type: 'burn', pos: at });
  }
  if ('r' in what) {
    if (what.r > BREAKS) return;
    what.hp -= dt;
    if (what.hp <= 0) r.events.push({ type: 'smash', pos: what.pos, r: what.r });
  } else {
    what.hp -= dt;
    if (what.hp <= 0) r.events.push({ type: 'pop', pos: what.pos });
  }
}

/** What its mouth and its flanks meet. */
function touch(r: SharkRide) {
  const s = r.shark;
  const mouth = mouthOf(s);
  if (s.lunge > 0)
    for (const p of r.pirates)
      if (p.hp > 0 && len(sub(p.pos, mouth)) < BITE + 4) {
        p.hp = 0;
        r.events.push({ type: 'eat', pos: p.pos });
      }
  for (const o of r.rocks) {
    if (o.hp <= 0) continue;
    const nose = len(sub(o.pos, mouth)) < o.r + GIRTH;
    if (nose && s.lunge > 0 && o.r <= BREAKS) {
      o.hp = 0;
      r.events.push({ type: 'smash', pos: o.pos, r: o.r });
      continue;
    }
    for (const at of [mouth, s.pos]) {
      const off = sub(at, o.pos);
      const deep = o.r + GIRTH - len(off);
      if (deep <= 0) continue;
      // It slides off along the stone.
      s.pos = add(s.pos, unit(off), deep);
      if (s.speed > DRIFT * 0.8) r.events.push({ type: 'bump', pos: o.pos });
      s.speed = Math.min(s.speed, DRIFT * 0.6);
      s.lunge = 0;
    }
  }
}

function sail(r: SharkRide, dt: number) {
  const s = r.shark;
  for (const p of r.pirates) {
    // They weave across your way, so they are nearly always in sight.
    p.angle += (0.36 + 0.08 * (p.id % 3)) * dt;
    const side = s.yaw + 0.95 * Math.sin(p.angle);
    const goal: V3 = [
      s.pos[0] + Math.sin(side) * p.far,
      s.pos[1] + p.lift + 14 * Math.sin(r.t * 0.7 + p.id),
      s.pos[2] + Math.cos(side) * p.far,
    ];
    let want = add([0, 0, 0], unit(sub(goal, p.pos)), PIRATE_SPEED);
    // Rocks and each other: they turn away.
    for (const o of r.rocks) {
      const off = sub(p.pos, o.pos);
      const gap = len(off) - o.r;
      if (o.hp > 0 && gap < 22) want = add(want, unit(off), (22 - gap) * 4);
    }
    for (const q of r.pirates) {
      const off = sub(p.pos, q.pos);
      if (q !== p && len(off) < 20) want = add(want, unit(off), 24);
    }
    p.vel = add(p.vel, sub(want, p.vel), ease(1.6, dt));
    p.pos = add(p.pos, p.vel, dt);
    p.cool -= dt;
    const to = sub(s.pos, p.pos);
    if (p.cool <= 0 && len(to) < 190) {
      p.cool = 2.4 + r.rand() * 2.4;
      // They aim at where you will be.
      const lead = add(to, aheadOf(s.yaw, s.pitch), (s.speed * len(to)) / 120);
      r.bolts.push({ pos: p.pos, vel: add([0, 0, 0], unit(lead), 120), life: 2.4 });
      r.events.push({ type: 'shot', pos: p.pos });
    }
  }
}

function fly(r: SharkRide, dt: number) {
  const s = r.shark;
  for (const b of r.bolts) {
    b.pos = add(b.pos, b.vel, dt);
    b.life -= dt;
    if (len(sub(b.pos, s.pos)) < GIRTH + 1) {
      // Gold does not mind: it rings, and that is all.
      b.life = 0;
      r.events.push({ type: 'clang', pos: b.pos });
    }
  }
  r.bolts = r.bolts.filter((b) => b.life > 0);
}

function tide(r: SharkRide, dt: number) {
  if (r.wait >= 0) {
    r.wait -= dt;
    if (r.wait >= 0) return;
    r.wait = -1;
    r.wave++;
    const n = Math.min(8, 2 + r.wave);
    // They come in from ahead, spread wide.
    for (let i = 0; i < n; i++) {
      const angle = r.shark.yaw + ((i + 0.5) / n - 0.5) * 2;
      const far = 65 + r.rand() * 50;
      const lift = (r.rand() - 0.5) * 60;
      const out: V3 = [Math.sin(angle) * 330, lift, Math.cos(angle) * 330];
      r.pirates.push({
        id: r.nextId++,
        pos: add(r.shark.pos, out),
        vel: [0, 0, 0],
        hp: PIRATE_HP,
        angle: (i / n) * Math.PI * 2,
        far,
        lift,
        cool: 3 + r.rand() * 3,
      });
    }
    r.events.push({ type: 'wave', count: n });
  } else if (r.pirates.length === 0) {
    r.wait = QUIET;
    r.events.push({ type: 'clear' });
  }
}

export function stepSharkRide(r: SharkRide, pad: SharkPad, dt: number) {
  r.t += dt;
  r.since += dt;
  swim(r, pad, dt);
  sail(r, dt);
  look(r, dt);
  r.firing = pad.fire;
  if (pad.fire) burn(r, dt);
  touch(r);
  fly(r, dt);
  const left = r.pirates.filter((p) => p.hp > 0);
  r.taken += r.pirates.length - left.length;
  r.pirates = left;
  tide(r, dt);
}

/** What the ride sounds like, in the space game's own sounds. */
export function sharkCue(e: SharkEvent, ear: Ear): Cue | null {
  const own = (kind: Cue['kind'], gain: number, pitch: number): Cue => ({
    kind,
    gain,
    pan: 0,
    pitch,
  });
  const at = (kind: Cue['kind'], pos: V3, gain: number, pitch: number): Cue => ({
    kind,
    gain: gain / (1 + (len(sub(pos, ear.pos)) / 160) ** 2),
    pan: panOf(ear, pos),
    pitch,
  });
  switch (e.type) {
    case 'wave':
      return own('jam', 0.3, 1);
    case 'clear':
      return own('chime', 0.4, 1);
    case 'lunge':
      return own('sonic', 0.5, 0.7);
    case 'burn':
      return own('echo', 0.22, 0.8);
    case 'pop':
      return at('boom', e.pos, 0.9, 1);
    case 'eat':
      return own('bigBoom', 0.6, 1.2);
    case 'smash':
      return at('boom', e.pos, 0.7, 0.7);
    case 'bump':
      return own('bump', 0.6, 0.6);
    case 'shot':
      return at('laserFoe', e.pos, 0.35, 1);
    case 'clang':
      return own('hitYou', 0.4, 1.3);
  }
}
