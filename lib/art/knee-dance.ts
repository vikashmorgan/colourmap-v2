/**
 * The Russian soldiers' knee dance (docs/specs/drive-race-finale.md): low on the knees with the arms
 * folded, one leg kicked out after the other, then two leaps with arms and legs thrown wide: the first turns
 * them round, so that the star on their backs is seen, the second turns them back. Asked
 * 2026-12-31: "a Russian army knee dance for the game celebration. When the Russians win. Can also be
 * used in the intro." One pose at a moment, the same for everybody who counts from the same second.
 * Pure; for any body that takes a gesture (components/space/party-body.ts).
 */

import { type Limb3, pose } from './body-pose';
import type { Gesture, Hold } from './race-party';

/** Seconds from one kick to the next. */
export const KICK = 0.5;
/** Kicks and leaps until it begins again: eight kicks, two leaps of two beats, four kicks arms wide. */
export const ROUND = 16;
const LEAPS = [8, 12] as const;

const { sin, cos, max, min, PI } = Math;
const clamp = (x: number) => max(0, min(1, x));
const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
type Three = [number, number, number];
const mix = (a: Three, b: Three, k: number) => a.map((v, i) => v + (b[i] - v) * k) as Three;

/** A leg, + to its own side. */
const STANDING: Limb3 = [-0.1, 0.13, 0.2];
/** Thigh level, knee out to the side, the whole foot on the ground. */
const UNDER: Limb3 = [-1.5, 0.42, 1.95];
/** Out to the side as much as ahead, so that it is seen from in front too, the heel just over the ground. */
const KICKED: Limb3 = [-1.12, 0.62, 0.04];
const ASTRIDE: Limb3 = [-0.22, 0.62, 0.05];

/** How he is at one moment, before it becomes a gesture. */
interface Shape {
  legs: [Limb3, Limb3];
  up: number;
  /** 0 the arms folded before the chest, 1 thrown wide. */
  wide: number;
  lean: number;
  turn: number;
  /** All of him, about his own middle. */
  round?: number;
}

/** Folded: forearm on forearm at the height of the shoulders. Wide: open to both sides, palms up. */
function hands(wide: number): [Hold, Hold] {
  const arm = (s: 1 | -1): Hold => ({
    on: 'me',
    at: mix([-s * 0.13, s > 0 ? 0.47 : 0.4, s > 0 ? 0.36 : 0.31], [s * 0.74, 0.72, 0.14], wide),
    elbow: mix([s, 0.12, 0.35], [s * 0.3, -1, -0.2], wide),
    thumb: mix([0, 1, 0.1], [0, 0.5, -1], wide),
  });
  return [arm(1), arm(-1)];
}

/** Down on one foot with the other leg out, `n` kicks in, `u` of the way to the next. */
function kicking(n: number, u: number, wide: number): Shape {
  const left = n % 2 === 0;
  // The feet change in one small hop, then the leg stays out.
  const k = ease(u / 0.42);
  const [out, back] = [mix(UNDER, KICKED, k), mix(KICKED, UNDER, k)];
  const s = (left ? 1 : -1) * (2 * k - 1);
  return {
    legs: left ? [out, back] : [back, out],
    up: 0.12 * sin(PI * clamp(u / 0.42)),
    wide,
    lean: 0.05,
    turn: -0.13 * s,
  };
}

/** Out of the squat into the air, half round, and down on both heels, `u` 0 to 1; `n` leaps before. */
function leaping(u: number, n: number): Shape {
  const down = 1 - ease(u / 0.18);
  const low = max(down, ease((u - 0.8) / 0.2));
  const air = clamp((u - 0.12) / 0.42);
  const legs = mix(ASTRIDE, UNDER, low);
  return {
    legs: [legs, legs],
    up: 4 * 0.42 * air * (1 - air),
    wide: 1 - low,
    lean: 0.08 * low - 0.03,
    turn: 0,
    round: PI * (n + ease((u - 0.12) / 0.42)),
  };
}

function shapeAt(beats: number): Shape {
  const b = beats % ROUND;
  const [from, to] = LEAPS;
  const n = Math.floor(b);
  if (b >= from && b < to) return leaping(((b - from) / 2) % 1, Math.floor((b - from) / 2));
  const wide = b >= to ? ease((b - to) / 0.5) * (1 - ease((b - ROUND + 0.5) / 0.5)) : 0;
  const s = kicking(n, b - n, wide);
  // From the kick before a leap down on both feet, and from a leap into the next kick.
  const gather = ease((b - from + 0.4) / 0.4) * (b < from ? 1 : 0);
  if (gather > 0)
    return { ...s, legs: [mix(s.legs[0], UNDER, gather), mix(s.legs[1], UNDER, gather)] };
  if (n === to && b - n < 0.42) {
    const k = ease((b - n) / 0.42);
    return { ...s, legs: [mix(UNDER, s.legs[0], k), mix(UNDER, s.legs[1], k)] };
  }
  return s;
}

/** The dance `t` seconds in. Before 0 he stands with his arms folded and gives the beat with his knees. */
export function kneeDance(t: number): Gesture {
  const beats = t / KICK;
  const dip = 0.5 - 0.5 * cos(2 * PI * beats);
  const stand: Limb3 = mix(STANDING, [-0.32, 0.16, 0.62], dip);
  const ready: Shape = { legs: [stand, stand], up: 0, wide: 0, lean: 0.02, turn: 0 };
  const go = ease(beats);
  const d = go > 0 ? shapeAt(beats) : ready;
  const blend = (a: number, b: number) => a + (b - a) * go;
  const legs = d.legs.map((l, i) => mix(ready.legs[i], l, go));
  const wide = blend(0, d.wide);
  return {
    pose: pose({
      hips: [blend(0.02, d.lean), blend(0, d.turn) + (d.round ?? 0), 0],
      up: blend(0, d.up),
      chest: [0.02, blend(0, -d.turn * 0.8), 0],
      // Chin up, whatever the legs do.
      head: [-0.1 - blend(0, d.lean * 0.9) - 0.12 * wide, 0, 0],
      legs: [legs[0], [legs[1][0], -legs[1][1], legs[1][2]]],
    }),
    hands: hands(wide),
  };
}
