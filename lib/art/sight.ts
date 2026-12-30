/**
 * Looking and aiming on foot (docs/specs/drive-combat.md, "Where you look, you shoot"). Your right
 * thumb or the mouse turns your look, up and down too; the stick walks you any way from there; and a
 * shot goes where the cross in the middle of the picture lies. Pure numbers.
 *
 * Asked 2026-12-30: "when you shoot randomly in the desert, it all goes like horizontal, and you
 * can't really aim. So it looks like there's no control."
 */

import type { Vec3 } from './space-crabs';

export interface Sight {
  /** Which way you look (radians; + to the left, + up). */
  yaw: number;
  pitch: number;
  /** Seconds since you last turned it by hand, and how long your body still keeps to it (s). */
  idle: number;
  hot: number;
  /** Where the picture is taken from, and straight into its middle: the scene says so each frame. */
  eye: Vec3 | null;
  dir: Vec3 | null;
}
export const newSight = (yaw: number): Sight => ({
  yaw,
  pitch: 0,
  idle: 9,
  hot: 0,
  eye: null,
  dir: null,
});

/** How far up and down you can look. */
export const TILT = { up: 0.62, down: -0.6 } as const;
/** After a shot or a punch your body keeps to where you look this long (s). */
export const KEEPS_ON = 1.1;
/** How far beside somebody the cross may lie and the shot still find him (radians); and from how far
 * round, and how fast, your look is drawn to him while you hold Fire. */
export const HELP = { finds: 0.05, draws: 0.3, pull: 1.1 } as const;
/** A thumb that walks sideways turns the look along with it (radians a second), with somebody near
 * and without; but not so soon after you turned it yourself (s). */
const ALONG = { calm: 1.7, wary: 0.8, after: 0.5 } as const;
/** With nobody to aim at, your look comes level again after this long (s), at this pace. */
const LEVEL = { after: 1.6, pace: 1.6 } as const;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** You turn your look by hand. */
export function lookBy(s: Sight, yaw: number, pitch: number) {
  s.yaw = wrap(s.yaw + yaw);
  s.pitch = clamp(s.pitch + pitch, TILT.down, TILT.up);
  s.idle = 0;
}

/** Your look follows where you walk, as a head does. */
export function lookAlong(s: Sight, x: number, wary: boolean, dt: number) {
  s.idle += dt;
  s.hot = Math.max(0, s.hot - dt);
  if (s.idle > ALONG.after && Math.abs(x) > 0.12)
    s.yaw = wrap(s.yaw - x * (wary ? ALONG.wary : ALONG.calm) * dt);
  if (!wary && s.idle > LEVEL.after) s.pitch *= Math.exp(-LEVEL.pace * dt);
}

/** Your look is drawn toward a place, no faster than you could turn it. */
export function lookToward(s: Sight, yaw: number, pitch: number, pull: number, dt: number) {
  s.yaw = wrap(s.yaw + clamp(wrap(yaw - s.yaw), -pull * dt, pull * dt));
  s.pitch = clamp(s.pitch + clamp(pitch - s.pitch, -pull * dt, pull * dt), TILT.down, TILT.up);
}

/** Which way the stick sends you, and how hard. */
export const wayOn = (s: Sight, pad: { x: number; y: number }) => ({
  yaw: wrap(s.yaw - Math.atan2(pad.x, pad.y)),
  push: Math.min(1, Math.hypot(pad.x, pad.y)),
});

/** Straight ahead of you as you look. */
export const aheadOf = (s: Pick<Sight, 'yaw' | 'pitch'>): Vec3 => [
  Math.sin(s.yaw) * Math.cos(s.pitch),
  Math.sin(s.pitch),
  Math.cos(s.yaw) * Math.cos(s.pitch),
];

export interface Mark {
  at: Vec3;
  /** Round its middle, what is still it (m). */
  r: number;
}
/**
 * Whom the cross lies on, or almost: his place in the list, and where on him the shot goes. `past`:
 * nobody nearer to the picture's eye than you are yourself.
 */
export function under(
  eye: Vec3,
  dir: Vec3,
  marks: readonly Mark[],
  past: number,
  finds: number = HELP.finds,
): { i: number; at: Vec3 } | null {
  let best: { i: number; at: Vec3 } | null = null;
  let least = Number.POSITIVE_INFINITY;
  marks.forEach(({ at, r }, i) => {
    const d = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]];
    const far = d[0] * dir[0] + d[1] * dir[1] + d[2] * dir[2];
    if (far < past) return;
    // From his middle to the line you look along.
    const off: Vec3 = [dir[0] * far - d[0], dir[1] * far - d[1], dir[2] * far - d[2]];
    const wide = Math.hypot(...off);
    const beside = Math.atan2(Math.max(0, wide - r), far);
    if (beside > finds) return;
    // Straight on somebody goes before beside somebody nearer.
    const score = beside * 400 + far;
    if (score >= least) return;
    least = score;
    const k = wide > r * 0.7 ? (r * 0.7) / wide : 1;
    best = { i, at: [at[0] + off[0] * k, at[1] + off[1] * k, at[2] + off[2] * k] };
  });
  return best;
}
