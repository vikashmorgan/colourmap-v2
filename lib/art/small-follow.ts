/**
 * How a small robot gets about by itself (docs/specs/drive-small-robots.md): beside you as your helper,
 * or in a mine, where it was left alone too long and is shy. Pure: no three.js.
 */

import { fitful, type Gait, nextPhase } from './small-gaits';

export type Vec2 = [number, number];

export interface Pal {
  pos: Vec2;
  yaw: number;
  speed: number;
  /** How fast it turns (radians a second). */
  turn: number;
  phase: number;
  /** 0 waits, 1 is on its way. */
  go: number;
  t: number;
  seed: number;
  /** On its way to you, until it is close enough. */
  coming: boolean;
  /** Where a shy one is off to, and how long it still stays where it is (s). */
  to: Vec2;
  stay: number;
  /** How long it has run against something without getting on (s). */
  stuck: number;
}

/** Metres and metres a second. It walks at your left, a step ahead where you see it, and
 * runs as fast as you do. */
export const FOLLOW = {
  ahead: 0.7,
  aside: 1.4,
  near: 0.55,
  go: 1.5,
  top: 15,
  lost: 40,
  stuck: 2.5,
  back: 7,
};
/** A shy one runs from anybody closer than this, and creeps about at its own pace. */
export const SHY = { from: 3.2, wait: [1.2, 4.5], run: 2.6 } as const;

export const newPal = (pos: Vec2, yaw = 0, seed = 0): Pal => ({
  pos: [...pos],
  yaw,
  speed: 0,
  turn: 0,
  phase: seed % 1,
  go: 0,
  t: 0,
  seed,
  coming: false,
  to: [...pos],
  stay: 1,
  stuck: 0,
});

const round = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const toward = (now: number, to: number, step: number) =>
  now + Math.max(-step, Math.min(step, to - now));

/** A moment on its way to `to`, wanting `speed` there; at 0 it stands, and turns to `face`. */
export function stride(
  p: Pal,
  g: Gait,
  to: Vec2,
  speed: number,
  dt: number,
  hold?: (p: Vec2) => Vec2,
  face?: number,
) {
  const [dx, dz] = [to[0] - p.pos[0], to[1] - p.pos[1]];
  const way = speed > 0 ? Math.atan2(dx, dz) : (face ?? p.yaw);
  const off = round(way - p.yaw);
  // Left standing, it turns only when you are well round to the side.
  const wants = speed > 0 || Math.abs(off) > 0.5 || Math.abs(p.turn) > 0.6 ? off : 0;
  p.turn = Math.max(-7, Math.min(7, wants * (speed > 0 ? 8 : 5)));
  p.yaw = round(p.yaw + p.turn * dt);
  // It does not run off sideways.
  const ahead = Math.max(0, Math.cos(off)) ** 0.5;
  p.speed = toward(p.speed, speed * ahead, dt * (speed > p.speed ? 14 : 20));
  const far = p.speed * dt;
  const next: Vec2 = [p.pos[0] + Math.sin(p.yaw) * far, p.pos[1] + Math.cos(p.yaw) * far];
  const from = p.pos;
  p.pos = hold ? hold(next) : next;
  const gone = Math.hypot(p.pos[0] - from[0], p.pos[1] - from[1]);
  p.stuck = far > 0 && gone < far * 0.3 ? p.stuck + dt : 0;
  p.phase = nextPhase(g, p.phase, p.speed, p.turn, dt);
  const moving = p.speed > 0.06 || Math.abs(p.turn) > 0.5;
  p.go = toward(p.go, moving ? 1 : 0, dt * 5);
}

type You = { pos: Vec2; yaw: number; speed: number };

/** Puts it on the ground some way behind you, already running. */
export function catchUp(p: Pal, { pos, yaw, speed }: You, hold?: (p: Vec2) => Vec2) {
  const at: Vec2 = [pos[0] - Math.sin(yaw) * FOLLOW.back, pos[1] - Math.cos(yaw) * FOLLOW.back];
  p.pos = hold ? hold(at) : at;
  p.yaw = yaw;
  p.speed = Math.min(FOLLOW.top, Math.abs(speed));
  p.coming = true;
  p.stuck = 0;
}

/**
 * At your side. `hold` keeps it out of what is solid. Left too far behind, or stuck at a wall, it
 * catches up out of sight: true when it did.
 */
export function follow(p: Pal, g: Gait, you: You, dt: number, hold?: (p: Vec2) => Vec2): boolean {
  p.t += dt;
  const [s, c] = [Math.sin(you.yaw), Math.cos(you.yaw)];
  const place: Vec2 = [
    you.pos[0] + s * FOLLOW.ahead + c * FOLLOW.aside,
    you.pos[1] + c * FOLLOW.ahead - s * FOLLOW.aside,
  ];
  const gap = Math.hypot(place[0] - p.pos[0], place[1] - p.pos[1]);
  if (gap > FOLLOW.lost || p.stuck > FOLLOW.stuck) {
    catchUp(p, you, hold);
    return true;
  }
  const away = Math.hypot(you.pos[0] - p.pos[0], you.pos[1] - p.pos[1]);
  // Stood still, anywhere close to you will do: it does not walk round you to its place.
  const walking = Math.abs(you.speed) > 0.3;
  if (p.coming && gap < FOLLOW.near && !walking) p.coming = false;
  else if (gap > FOLLOW.go && (walking || away > 2.6)) p.coming = true;
  const want = p.coming
    ? Math.min(FOLLOW.top, Math.max(g.pace * 0.8, Math.abs(you.speed) + (gap - 0.4) * 1.9))
    : 0;
  const face = Math.atan2(you.pos[0] - p.pos[0], you.pos[1] - p.pos[1]);
  stride(p, g, place, want, dt, hold, face);
  return false;
}

/**
 * In its mine: it creeps from place to place, stops, looks up, and runs from whoever comes near.
 * `spots` are the places it knows; `rand` picks.
 */
export function prowl(
  p: Pal,
  g: Gait,
  spots: readonly Vec2[],
  near: readonly Vec2[],
  dt: number,
  rand: () => number = Math.random,
  hold?: (p: Vec2) => Vec2,
) {
  p.t += dt;
  const scare = near.find((n) => Math.hypot(n[0] - p.pos[0], n[1] - p.pos[1]) < SHY.from);
  const left = Math.hypot(p.to[0] - p.pos[0], p.to[1] - p.pos[1]);
  if (scare && p.stay > 0) {
    // Off to the known place that is farthest from what scared it.
    const far = (s: Vec2) => Math.hypot(s[0] - scare[0], s[1] - scare[1]);
    p.to = spots.reduce((a, b) => (far(b) > far(a) ? b : a), p.pos);
    p.stay = 0;
  } else if (p.stay > 0) {
    p.stay -= dt;
    if (p.stay <= 0) p.to = spots[Math.floor(rand() * spots.length)] ?? p.pos;
  } else if (left < 0.3) p.stay = SHY.wait[0] + (SHY.wait[1] - SHY.wait[0]) * rand();
  const pace = p.stay > 0 ? 0 : scare ? g.pace * SHY.run : g.pace * fitful(g, p.t, p.seed);
  stride(p, g, p.to, pace, dt, hold, scare && Math.atan2(scare[0] - p.pos[0], scare[1] - p.pos[1]));
}
