/**
 * Dalí's walk over the dunes of Mars, and the door he paints (docs/specs/drive-dali.md). He strolls
 * round a wide circle with his anteater; when you come near he stops and draws a door in the air
 * with the point of his sword, and it stays open while you are about. Pure: no three.js.
 */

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
export const ROUND = { at: [-667, 2654] as Vec2, r: 16, pace: 1.5 };
/** How near you come before he paints (far enough that a lizard at a run can still stop for it), how far before the door goes, and how near to step in (m). */
export const NEAR = { paint: 65, leave: 110, step: 28 };
/** Seconds to turn to his canvas, to paint, to fade the door, and until he paints again. */
export const TIME = { turn: 1.2, paint: 4.5, fade: 1.6, rest: 10 };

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

export interface Stroll {
  mode: 'walk' | 'turn' | 'paint' | 'open' | 'fade';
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
}

const onRound = (a: number): Vec2 => [
  ROUND.at[0] + Math.sin(a) * ROUND.r,
  ROUND.at[1] + Math.cos(a) * ROUND.r,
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

/** One moment on. What it returns is worth telling: he begins a door, or it is open. */
export function stepStroll(s: Stroll, land: Land, you: Vec2, dt: number): 'paint' | 'open' | null {
  s.since += dt;
  s.rest = Math.max(0, s.rest - dt);
  const near = away(s.pos, you);
  const walking = s.mode === 'walk';
  s.walk += ((walking ? 1 : 0) - s.walk) * (1 - Math.exp(-5 * dt));
  if (walking) {
    s.round += (ROUND.pace / ROUND.r) * s.walk * dt;
    const want = onRound(s.round);
    const [x, z] = land.hold(want, 0.6, land.floor(...want));
    s.far += Math.hypot(x - s.pos[0], z - s.pos[1]);
    s.pos = [x, z];
    s.yaw += between(s.yaw, s.round + Math.PI / 2) * (1 - Math.exp(-4 * dt));
    if (near > NEAR.paint || s.rest > 0) return null;
    setUp(s, you);
    return 'paint';
  }
  if (s.door) {
    const canvas = Math.atan2(s.door.pos[0] - s.pos[0], s.door.pos[1] - s.pos[1]);
    s.yaw += between(s.yaw, canvas) * (1 - Math.exp(-4 * dt));
  }
  if (s.mode === 'turn' && s.since > TIME.turn) go(s, 'paint');
  if (s.mode === 'paint' && s.since > TIME.paint) {
    go(s, 'open');
    return 'open';
  }
  if (s.mode === 'open' && near > NEAR.leave) go(s, 'fade');
  if (s.mode === 'fade' && s.since > TIME.fade) {
    s.door = null;
    s.rest = TIME.rest;
    go(s, 'walk');
  }
  return null;
}

/** You came back out: the door goes, and he walks on. */
export function closeDoor(s: Stroll) {
  if (s.door && s.mode !== 'fade') go(s, 'fade');
}
