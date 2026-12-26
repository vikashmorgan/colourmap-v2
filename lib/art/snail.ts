/**
 * The space snail on the sand of Mars (docs/specs/drive-snail.md): its shape's plan and how it moves.
 * Pure rules, no three.js. It crawls, slowly and unwillingly. The super boost pulls it into its shell,
 * and the shell rolls off over the dunes like a comet; then it comes out again and needs a moment.
 *
 * The same step moves a wild one and a ridden one: only the pad's owner differs.
 */

import { settle } from './foothold';
import type { V3 } from './lizard';
import type { Land, RidePad, Vec2 } from './lizard-ride';

export const SNAIL = {
  /** Metres a second: crawling, backing up, and rolling in its shell. */
  crawl: 14,
  back: 1.5,
  roll: 48,
  /** The speed it is kicked off with, and how hard it pulls from there. */
  kick: 24,
  pull: 38,
  /** Seconds to slide in, to roll, to come out again, and before it can go again. */
  in: 0.45,
  time: 3,
  out: 0.6,
  rest: 2.5,
  /** Slower than this, a rolling shell has stopped. */
  stall: 9,
  /** Half its width, for what it may not pass through. */
  r: 1.9,
  /** How near its shell you stand to climb on. */
  reach: 5.5,
} as const;
const PICK_UP = 9;
const BRAKE = 16;
/** Radians a second it turns, crawling and rolling. */
const TURN = { crawl: 1.1, roll: 0.95 };
const FALL = 21;
const BRINK = 1.3;

/* ── Its plan (m): foot at y 0, facing +z ──────────────────── */

/** The shell's middle, crawling; rolling it drops until the shell's own edge is on the sand. */
export const HUB: V3 = [0, 2.75, -0.5];
export const SHELL_R = 2.12;
/** Where the shell's mouth is, round from straight down toward the front. */
export const MOUTH = 0.42;
/** The coil: how much it grows in a turn, and its middle line and half height at the mouth. */
export const COIL = { grow: 2.35, r: 1.4, a: 0.68 } as const;
export const DOOR: V3 = [0, HUB[1] - COIL.r * Math.cos(MOUTH), HUB[2] + COIL.r * Math.sin(MOUTH)];
/** Between its eyes. */
export const EYES: V3 = [0, 4.95, 3.46];
/** The saddle over the shell's middle: resting on the shell, and clear of it as it rolls. */
export const SADDLE = { crawl: 1.72, roll: 2.5 } as const;

const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const toward = (v: number, to: number, by: number) => v + clamp(to - v, -by, by);
const ease = (v: number, to: number, k: number, dt: number) =>
  v + (to - v) * (1 - Math.exp(-k * dt));
export const smooth = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};

/** Out and crawling; sliding in; rolling; coming out. */
export type SnailMode = 'crawl' | 'in' | 'roll' | 'out';
export type SnailEvent =
  | { type: 'tuck' }
  | { type: 'roll' }
  | { type: 'touch'; pos: V3; hard: number }
  | { type: 'out' };

export interface Snail {
  pos: Vec2;
  y: number;
  vy: number;
  yaw: number;
  speed: number;
  /** Radians a second, + to its left. */
  turn: number;
  air: boolean;
  /** How fast the ground lifts it (m/s). */
  rise: number;
  mode: SnailMode;
  /** In its super boost: from sliding in until the shell stops rolling. */
  boosting: boolean;
  /** Seconds in this mode, and until it can boost again. */
  since: number;
  rest: number;
  /** 0 out, 1 all the way in its shell. */
  tuck: number;
  /** How far the shell has turned (radians); a whole number of turns when it is out. */
  spin: number;
  /** 0 to 1: how much of a comet it is. */
  heat: number;
  /** Which way it means to look (radians, + to its left); a wild one looks back at you. */
  look: number;
  events: SnailEvent[];
}

export const newSnail = (land: Land, at: Vec2, yaw: number): Snail => ({
  pos: at,
  y: land.floor(...at),
  vy: 0,
  yaw,
  speed: 0,
  turn: 0,
  air: false,
  rise: 0,
  mode: 'crawl',
  boosting: false,
  since: 0,
  rest: 0,
  tuck: 0,
  spin: 0,
  heat: 0,
  look: 0,
  events: [],
});

/** Whether the super boost would do anything now. */
export const canBoost = (s: Snail) => s.mode === 'crawl' && s.rest <= 0 && !s.air;

/** The super boost: into the shell, and off. */
export function boostSnail(s: Snail): boolean {
  if (!canBoost(s)) return false;
  become(s, 'in');
  s.events.push({ type: 'tuck' });
  return true;
}

/** Where the rider sits, in the world. */
export function snailSeat(s: Snail): V3 {
  const { up, saddle } = stanceOf(s.tuck);
  return [
    s.pos[0] + Math.sin(s.yaw) * HUB[2],
    s.y + up + saddle,
    s.pos[1] + Math.cos(s.yaw) * HUB[2],
  ];
}

/** How high the shell's middle is over the sand, and the saddle over that, so far in its shell. */
export const stanceOf = (tuck: number) => ({
  up: HUB[1] + (SHELL_R - HUB[1]) * smooth(0.1, 0.75, tuck),
  saddle: SADDLE.crawl + (SADDLE.roll - SADDLE.crawl) * smooth(0.35, 0.95, tuck),
});

function become(s: Snail, mode: SnailMode) {
  s.mode = mode;
  s.since = 0;
  s.boosting = mode === 'in' || mode === 'roll';
}

/** One step of a snail, whoever holds the pad. */
export function stepSnail(s: Snail, land: Land, pad: RidePad, dt: number) {
  s.since += dt;
  s.rest = Math.max(0, s.rest - dt);
  shift(s, pad, dt);
  const rolling = s.mode === 'roll';
  s.turn = ease(
    s.turn,
    -pad.x * (rolling ? TURN.roll : TURN.crawl) * (s.air ? 0.4 : 1) * (1 - 0.6 * middling(s.tuck)),
    rolling ? 5 : 4,
    dt,
  );
  s.yaw = wrap(s.yaw + s.turn * dt);
  travel(s, land, dt);
}

/** Half in and half out it can hardly steer. */
const middling = (tuck: number) => 1 - Math.abs(2 * tuck - 1);

/** What it is doing: its speed, how far in it is, and how its shell turns. */
function shift(s: Snail, pad: RidePad, dt: number) {
  const push = (to: number, k: number) => {
    if (!s.air) s.speed = toward(s.speed, to, k * dt);
  };
  switch (s.mode) {
    case 'crawl': {
      const want = pad.y >= 0 ? pad.y * SNAIL.crawl : pad.y * SNAIL.back;
      push(want, Math.abs(want) < Math.abs(s.speed) ? BRAKE : PICK_UP);
      s.tuck = 0;
      s.heat = 0;
      return;
    }
    case 'in':
      push(0, BRAKE);
      s.tuck = Math.min(1, s.since / SNAIL.in);
      if (s.tuck < 1) return;
      become(s, 'roll');
      s.speed = SNAIL.kick;
      s.events.push({ type: 'roll' });
      return;
    case 'roll':
      push(pad.y < -0.3 ? 0 : SNAIL.roll, pad.y < -0.3 ? BRAKE * 2.5 : SNAIL.pull);
      s.spin += (s.speed / SHELL_R) * dt;
      s.heat = ease(s.heat, smooth(10, 34, s.speed), 5, dt);
      if (s.air || (s.since < SNAIL.time && (s.speed > SNAIL.stall || s.since < 0.4))) return;
      become(s, 'out');
      s.rest = SNAIL.out + SNAIL.rest;
      s.events.push({ type: 'out' });
      return;
    case 'out': {
      push(SNAIL.crawl * 0.5, BRAKE * 3);
      s.heat = ease(s.heat, 0, 6, dt);
      // The shell rolls on until its mouth is down again; only then does the snail come out.
      const home = Math.ceil(s.spin / TAU - 1e-6) * TAU;
      s.spin = Math.min(home, s.spin + Math.max(5, s.speed / SHELL_R) * dt);
      if (s.spin < home - 1e-6) {
        s.since = 0;
        return;
      }
      s.spin = home;
      s.tuck = Math.max(0, 1 - s.since / SNAIL.out);
      if (s.tuck === 0) {
        s.spin = 0;
        become(s, 'crawl');
      }
    }
  }
}

/** Moves it over the sand, round the rocks, off the crests. */
function travel(s: Snail, land: Land, dt: number) {
  if (dt <= 0) return;
  const was = land.floor(...s.pos);
  let go = s.speed;
  if (!s.air) {
    const way = Math.sign(s.speed) * 1.5;
    const next = land.floor(s.pos[0] + Math.sin(s.yaw) * way, s.pos[1] + Math.cos(s.yaw) * way);
    const slope = (next - was) / 1.5;
    const grade = slope < -2.5 ? 0 : slope;
    // A snail sticks to any slope; a rolling shell pays for its climbs.
    go *= (1 - 0.3 * clamp(grade, 0, 1) * s.tuck) / Math.hypot(1, grade);
  }
  const to: Vec2 = [s.pos[0] + Math.sin(s.yaw) * go * dt, s.pos[1] + Math.cos(s.yaw) * go * dt];
  const at = settle(land, s.pos, to, SNAIL.r, dt, s.air ? s.y : 'climbs');
  const lost = Math.hypot(at[0] - to[0], at[1] - to[1]);
  if (lost > 1e-6) s.speed *= Math.max(0, 1 - (lost / dt / SNAIL.roll) * 0.6);
  s.pos = at;
  const floor = land.floor(...at);
  if (s.air) {
    s.vy -= FALL * dt;
    s.y += s.vy * dt;
    if (s.vy < 0 && s.y <= floor) {
      s.events.push({
        type: 'touch',
        pos: [at[0], floor, at[1]],
        hard: clamp(-s.vy / 14, 0.3, 1.4),
      });
      s.air = false;
      s.vy = 0;
      s.rise = 0;
      s.y = floor;
    }
    return;
  }
  const lift = (floor - was) / dt;
  const crest = s.mode === 'roll' && s.rise > 5 && lift < s.rise - 6;
  if (floor < was - BRINK || crest) {
    s.air = true;
    s.vy = clamp(s.rise, -6, 11);
    s.rise = 0;
    return;
  }
  s.rise = ease(s.rise, lift, 9, dt);
  s.y = floor + (s.y - was) * Math.exp(-14 * dt);
}

/** The events since the last call, handed over once. */
export function takeSnailEvents(s: Snail): SnailEvent[] {
  const out = s.events;
  s.events = [];
  return out;
}

/* ── Its soft body ─────────────────────────────────────────── */

export interface Flex {
  t: number;
  tuck: number;
  /** Which way it looks (radians, + to its left). */
  look: number;
  /** How its body curves in a turn (one over the turn's radius). */
  bend: number;
  /** The sand under it, over its own foot's plane, at `STATIONS` along it. */
  sand: number[];
}
export const STATIONS = [-4, -2, 0, 2] as const;

/** How far ahead the line is that its head turns on. */
export const NAPE = 3;

const sandUnder = (sand: number[], z: number) => {
  const u = clamp((z - STATIONS[0]) / 2, 0, 3);
  const i = Math.min(2, Math.floor(u));
  return sand[i] + (sand[i + 1] - sand[i]) * (u - i);
};

/**
 * Where a point of its body at rest is now. The body's shader does the very same sums (FLEX_GLSL in
 * components/ride/snail-skin.ts); this one is for what the eyes and the glasses hang on.
 */
export function flexed([x, y, z]: V3, f: Flex): V3 {
  const calm = 1 - f.tuck;
  const high = smooth(1.2, 4.6, y);
  // The neck twists, and the whole head turns with it.
  const a = f.look * smooth(1.4, 2.4, y) * smooth(0.5, 2, z) * calm;
  const [dx, dz] = [x, z - NAPE];
  let px = dx * Math.cos(a) + dz * Math.sin(a);
  let pz = NAPE + dz * Math.cos(a) - dx * Math.sin(a);
  let py = y + 0.06 * Math.sin(f.t * 1.5 + 0.4) * high * calm;
  pz += 0.05 * Math.sin(f.t * 1.5) * high * calm;
  const low = clamp(1 - y / 0.5, 0, 1);
  py += (sandUnder(f.sand, z) + 0.035 * Math.sin(z * 4 - f.t * 5) * low) * calm;
  px += 0.5 * f.bend * z * z * calm;
  const far = Math.min(1, Math.hypot(x - DOOR[0], y - DOOR[1], z - DOOR[2]) / 4.4);
  // It slides home: the farthest parts start first, and all arrive together.
  const k = 1 - smooth(0.18 * (1 - far), 1, f.tuck);
  const plump = 1 + 0.18 * Math.sin(Math.PI * f.tuck);
  return [
    px * Math.min(1, k * 1.3),
    DOOR[1] + (py - DOOR[1]) * k * plump,
    DOOR[2] + (pz - DOOR[2]) * k - 0.35 * f.tuck,
  ];
}
