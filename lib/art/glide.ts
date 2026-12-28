/**
 * What flies low over Mars in free roam: the golden megalodon, the seahorse and your ship
 * (docs/specs/drive-free-roam.md). Pure rules: no three.js. Each keeps its own height over the
 * ground, sees a hill coming and is over it in time, goes round what stands in its way, and climbs
 * for as long as you hold Climb. Let go and it comes down to its height again.
 */

import type { Land, Vec2 } from './lizard-ride';

export type GliderId = 'megalodon' | 'seahorse' | 'ship';

export interface GlideFeel {
  /** Metres a second: going, and dashing. */
  cruise: number;
  dash: number;
  /** How soon it gets there (per second). */
  pull: number;
  /** Radians a second, slow and at speed. */
  turn: number;
  /** How high its middle is over the ground, and the room it needs round it (m). */
  float: number;
  wide: number;
}

export const GLIDERS: Record<GliderId, GlideFeel> = {
  megalodon: { cruise: 36, dash: 78, pull: 1.1, turn: 0.85, float: 6.5, wide: 4 },
  seahorse: { cruise: 24, dash: 46, pull: 1.8, turn: 1.4, float: 4.2, wide: 1.6 },
  ship: { cruise: 72, dash: 150, pull: 1.3, turn: 0.95, float: 7, wide: 4 },
};

/** How high over its own height it climbs, and how fast it goes up and comes down (m, m/s). */
export const CEILING = 170;
const CLIMB = 30;
const SINK = 20;
/** Seconds a dash lasts, and until the next. */
export const DASH = 2.6;
const REST = 2.4;
const BACK = 8;
/** It reads the ground this many seconds ahead. */
const AHEAD = 1.1;
/** Metres it reads at a time. */
const STRIDE = 12;
/** Never nearer the ground than this part of its height. */
const LEAST = 0.6;

export interface GlidePad {
  /** -1 left to 1 right, and -1 back to 1 forward. */
  x: number;
  y: number;
  climb: boolean;
}
export const STILL: GlidePad = { x: 0, y: 0, climb: false };

export type GlideEvent = { type: 'dash' } | { type: 'bump'; hard: number };

export interface Glider {
  feel: GlideFeel;
  pos: Vec2;
  /** How high its middle is, and how fast that changes. */
  y: number;
  vy: number;
  yaw: number;
  speed: number;
  /** Radians a second, + to the left. */
  turn: number;
  /** How far you have climbed over its own height. */
  up: number;
  dash: number;
  rest: number;
  events: GlideEvent[];
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (v: number, to: number, k: number, dt: number) =>
  v + (to - v) * (1 - Math.exp(-k * dt));

/** The highest ground from where it is to where it will soon be, and the lowest rock overhead. What
 * it cannot fly over (a canyon's wall) is no ground ahead: it will turn along that. */
export function groundAhead(land: Land, g: Glider): { floor: number; roof: number } {
  const y = g.y - g.feel.float * LEAST;
  // In short strides, each from where the last one ended, so none jumps over a wall.
  const far = g.speed * AHEAD;
  const n = Math.max(4, Math.ceil(Math.abs(far) / STRIDE));
  const [dx, dz] = [(Math.sin(g.yaw) * far) / n, (Math.cos(g.yaw) * far) / n];
  let at = g.pos;
  let floor = land.floor(...at);
  let roof = land.roof?.(...at) ?? Number.POSITIVE_INFINITY;
  for (let i = 0; i < n; i++) {
    at = land.hold([at[0] + dx, at[1] + dz], g.feel.wide, y);
    floor = Math.max(floor, land.floor(...at));
    roof = Math.min(roof, land.roof?.(...at) ?? roof);
  }
  return { floor, roof };
}

export function newGlider(land: Land, at: Vec2, yaw: number, id: GliderId): Glider {
  const feel = GLIDERS[id];
  return {
    feel,
    pos: [...at],
    y: land.floor(...at) + feel.float,
    vy: 0,
    yaw,
    speed: 0,
    turn: 0,
    up: 0,
    dash: 0,
    rest: 0,
    events: [],
  };
}

export function dash(g: Glider): boolean {
  if (g.dash > 0 || g.rest > 0) return false;
  g.dash = DASH;
  g.events.push({ type: 'dash' });
  return true;
}

export function stepGlider(g: Glider, land: Land, pad: GlidePad, dt: number) {
  const { feel } = g;
  if (g.dash > 0) {
    g.dash = Math.max(0, g.dash - dt);
    if (g.dash === 0) g.rest = REST;
  } else g.rest = Math.max(0, g.rest - dt);

  const gas = clamp(pad.y, -1, 1);
  const want = g.dash > 0 ? feel.dash : gas >= 0 ? gas * feel.cruise : gas * BACK;
  // Let go, it drifts on; pulled back, it brakes.
  g.speed = ease(g.speed, want, gas < 0 ? 2.4 : gas === 0 && g.dash === 0 ? 0.7 : feel.pull, dt);
  const fast = clamp(Math.abs(g.speed) / feel.cruise, 0, 1);
  g.turn = ease(g.turn, -clamp(pad.x, -1, 1) * feel.turn * (1.3 - 0.3 * fast), 4, dt);
  g.yaw += g.turn * dt;

  g.up = clamp(g.up + (pad.climb ? CLIMB : -SINK) * dt, 0, CEILING);
  const to: Vec2 = [
    g.pos[0] + Math.sin(g.yaw) * g.speed * dt,
    g.pos[1] + Math.cos(g.yaw) * g.speed * dt,
  ];
  const at = land.hold(to, feel.wide, g.y - feel.float * LEAST);
  const push = Math.hypot(at[0] - to[0], at[1] - to[1]) / Math.max(dt, 0.001);
  // Straight into something it loses its way; along it, it slides on.
  if (push > 12 && Math.abs(g.speed) > 12) {
    const hard = clamp(push / feel.cruise, 0, 1);
    if (hard > 0.4) g.events.push({ type: 'bump', hard });
    g.speed *= 1 - 0.7 * hard;
    g.dash = Math.min(g.dash, 0.01);
  }
  g.pos = at;

  const old = g.y;
  const { floor, roof } = groundAhead(land, g);
  g.y = ease(g.y, Math.min(floor + feel.float + g.up, roof - feel.float), 3.2, dt);
  // Never up through the rock it is under.
  const over = land.roof?.(...g.pos) ?? Number.POSITIVE_INFINITY;
  g.y = Math.min(g.y, over - feel.float * LEAST);
  g.y = Math.max(g.y, land.floor(...g.pos) + feel.float * LEAST);
  g.vy = dt > 0 ? (g.y - old) / dt : 0;
}

export function takeGlideEvents(g: Glider): GlideEvent[] {
  return g.events.splice(0);
}
