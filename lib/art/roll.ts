/**
 * The roll on foot (docs/specs/drive-mothership.md, "Your roll"), the same wherever you walk. Asked
 * 2026-12-27: "you roll and you give the direction and he rolls like backwards, sideways, left,
 * right, or forward." You keep facing the same way, so you roll clear without losing sight of who is
 * in front of you. Numbers only: components/mothership/tumble.ts bends the body.
 */

import type { OnFoot } from './on-foot';

export type Way = 'ahead' | 'back' | 'left' | 'right';

export interface Roll {
  way: Way;
  /** On the run you slide instead, low on one hip, along the way you were going (a yaw). */
  slide?: number;
  /** How far through it he is, 0 to 1. */
  t: number;
}

/** Seconds it takes, how far it goes (m), and seconds on your feet before the next. */
export const ROLL = { time: 0.75, far: 5, rest: 0.2 };
/** The slide: how long, how far (m), and how fast you have to be going for it (m/s). */
export const SLIDE = { time: 0.8, far: 8, from: 4.5 };
/** Pushed less than this, the stick gives no direction. */
const PUSHED = 0.3;
/** Where each goes, from the way you face: + is to the left. */
const TURN: Record<Way, number> = {
  ahead: 0,
  back: Math.PI,
  left: Math.PI / 2,
  right: -Math.PI / 2,
};

/** The direction you give with the stick or the keys; with none, ahead. */
export function wayOf(pad: { x: number; y: number }): Way {
  if (Math.hypot(pad.x, pad.y) < PUSHED) return 'ahead';
  if (Math.abs(pad.x) >= Math.abs(pad.y)) return pad.x > 0 ? 'right' : 'left';
  return pad.y < 0 ? 'back' : 'ahead';
}

/** Sets off a roll. Returns whether it did: not in the middle of one, nor just out of it. */
export function startRoll(who: OnFoot, pad: { x: number; y: number }): boolean {
  if (who.roll || (who.rested ?? ROLL.rest) < ROLL.rest) return false;
  who.roll = { way: wayOf(pad), t: 0 };
  return true;
}

/**
 * The same button with your legs going (docs/specs/drive-combat.md, "Slide"): you go down on one hip
 * and slide on along `yaw`, and your gun stays up. Returns whether it did.
 */
export function startSlide(who: OnFoot, yaw: number, least = SLIDE.from): boolean {
  if (who.roll || who.speed < least || (who.rested ?? ROLL.rest) < ROLL.rest) return false;
  who.roll = { way: 'ahead', t: 0, slide: yaw };
  return true;
}

/** The slide somebody is in, if it is one. */
export const slideOf = (who: OnFoot): (Roll & { slide: number }) | null =>
  who.roll?.slide === undefined ? null : { ...who.roll, slide: who.roll.slide };
export const sliding = (who: OnFoot) => slideOf(who) !== null;

/** How far down you are at `t`: quickly down, along, and up again into your next step. */
export const lowOf = ({ t }: Pick<Roll, 't'>) => Math.min(soft(t / 0.16), soft((1 - t) / 0.24));

/** A film or a talk begins: he is simply on his feet. */
export function dropRoll(who: OnFoot) {
  who.roll = null;
}

/**
 * One step of it. Gives back which way you go (from the way you face) and how fast (m/s), or null
 * when you are on your feet. Out of a roll ahead you run on at the pace you had; out of the others
 * you stand.
 */
export function stepRoll(who: OnFoot, dt: number): { turn: number; speed: number } | null {
  const { roll } = who;
  if (!roll) {
    who.rested = (who.rested ?? ROLL.rest) + dt;
    return null;
  }
  const from = roll.t;
  const slides = roll.slide !== undefined;
  const { time, far } = slides ? SLIDE : ROLL;
  roll.t = Math.min(1, from + dt / time);
  // Off with a push, and running out at the end. The whole of it is `far`.
  const gone = (u: number) => 1.5 * (u - u ** 3 / 3);
  const push = dt > 0 ? (far * (gone(roll.t) - gone(from))) / dt : 0;
  const speed = roll.way === 'ahead' ? Math.max(push, who.speed) : push;
  if (roll.way !== 'ahead') {
    who.speed = 0;
    who.going = 0;
  }
  if (roll.t >= 1) {
    who.roll = null;
    who.rested = 0;
  }
  return { turn: TURN[roll.way], speed };
}

const soft = (u: number) => {
  const k = Math.min(1, Math.max(0, u));
  return k * k * (3 - 2 * k);
};

/** How the body goes at `t`: how far round it is (0 to 1), and how tightly he is curled up. */
export function curlOf({ t }: Roll): { round: number; tuck: number } {
  return {
    round: soft((t - 0.06) / 0.76),
    tuck: Math.min(soft(t / 0.24), soft((1 - t) / 0.3)),
  };
}
