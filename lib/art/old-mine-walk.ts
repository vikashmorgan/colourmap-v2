/**
 * Walking in the old mine (docs/specs/drive-space.md, "The old mine"): where you may stand, before the
 * mouth and inside, and how a step goes. Metres in the mine's own frame (old-mine.ts). Pure.
 */

import {
  CART,
  cartAt,
  holdInside,
  MOUTH_AT,
  PARKED,
  TRACKS,
  type V3,
  wayAt,
  wayTo,
} from './old-mine';

/** The roof has come down this far in: the way ends before it (m). */
export const FALLEN = 91;
export const LAST = 88;
/** How far out into the yard you may go (m). */
export const OUT = 12.5;
/** How wide you are, half (m), and how high your eyes are. */
export const WIDE = 0.34;
export const EYES = 1.72;
/** Walking and running (m/s), turning (rad/s), and how far up and down you can look. */
export const PACE = { walk: 1.9, run: 3.6, turn: 1.9 };
export const LOOK = { up: 0.75, down: -0.9 };

export interface Walker {
  x: number;
  z: number;
  /** Which way you look: 0 into the mountain, turning left; and up. */
  yaw: number;
  pitch: number;
  /** How far you have walked (m), and how fast you go now (m/s). */
  gone: number;
  speed: number;
}

/** Before the mouth, looking at it. */
export const newWalker = (): Walker => ({
  x: 0.95,
  z: 11.5,
  yaw: 0.03,
  pitch: 0.06,
  gone: 0,
  speed: 0,
});

/** How far to the side you can go before the mouth: a funnel between the heaps of rock. */
export const yardHalf = (z: number) => Math.min(3.5, 0.85 + Math.max(0, z - 1.2) * 0.9);

/** The nearest spot where you can stand, how far in it is (0 outside), beside every cart. */
export function holdMine(x: number, z: number, t: number): { x: number; z: number; s: number } {
  if (z > 0) {
    const half = yardHalf(z);
    return { x: Math.max(-half, Math.min(half, x)), z: Math.min(OUT, z), s: 0 };
  }
  const held = holdInside([x, z], WIDE);
  const s = Math.min(held.s, LAST);
  const [px, , pz] = wayAt(held.s);
  const [tx, tz] = wayTo(held.s);
  let across = -(held.at[0] - px) * tz + (held.at[2] - pz) * tx;
  const carts = PARKED.map((c) => ({ s: c.s, x: TRACKS[c.track].across(c.s) }));
  // The one who pushes takes room behind the cart too.
  const { s: at, way } = cartAt(t);
  const back = way === 1 ? -1 : 1;
  carts.push({ s: at, x: 0 }, { s: at + back * CART.long, x: 0 });
  for (const c of carts) {
    if (Math.abs(s - c.s) > CART.long / 2 + WIDE) continue;
    const clear = CART.wide / 2 + WIDE;
    const off = across - c.x;
    if (Math.abs(off) < clear) across = c.x + (off < 0 ? -clear : clear);
  }
  const [qx, , qz] = wayAt(s);
  const [ux, uz] = wayTo(s);
  const spot = holdInside([qx - uz * across, qz + ux * across], WIDE);
  return { x: spot.at[0], z: spot.at[2], s: Math.min(spot.s, LAST + 0.2) };
}

/** One step. pad: x turns right, y walks on, run; aside: a step to the side, -1 to 1. */
export function stepWalker(
  w: Walker,
  pad: { x: number; y: number; run: boolean },
  t: number,
  dt: number,
): { s: number } {
  w.yaw -= pad.x * PACE.turn * dt;
  const want = pad.y * (pad.run && pad.y > 0 ? PACE.run : PACE.walk);
  w.speed += (want - w.speed) * (1 - Math.exp(-7 * dt));
  if (Math.abs(w.speed) < 0.01 && want === 0) w.speed = 0;
  const [bx, bz] = [w.x, w.z];
  const to = holdMine(bx - Math.sin(w.yaw) * w.speed * dt, bz - Math.cos(w.yaw) * w.speed * dt, t);
  w.x = to.x;
  w.z = to.z;
  w.gone += Math.min(Math.abs(w.speed) * dt * 1.2, Math.hypot(w.x - bx, w.z - bz));
  return { s: to.s };
}

/** Looks round: dx, dy as shares of the screen's width. */
export function lookRound(w: Walker, dx: number, dy: number) {
  w.yaw += dx * 2.6;
  w.pitch = Math.max(LOOK.down, Math.min(LOOK.up, w.pitch + dy * 2));
}

/** Where your eyes are over the floor: a small dip with every step. */
export const eyesAt = (w: Walker) =>
  EYES + 0.022 * Math.cos((w.gone / 0.75) * Math.PI * 2) * Math.min(1, Math.abs(w.speed));

/** What your place gives your eyes: how open they are, and how much of the day comes in. */
export function eyesFor(z: number): { open: number; day: number } {
  const smooth = (a: number, b: number, v: number) => {
    const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  return { open: 0.68 + 0.62 * smooth(-1, 8, -z), day: 0.3 + 0.7 * smooth(-1, 7, -z) };
}

/** How near the mouth a ship must fly to go in (m), and whether it does. Both in the pit's metres. */
export const REACH = 420;
export const byTheMouth = (ship: V3) =>
  Math.hypot(...MOUTH_AT.p.map((v, i) => ship[i] - v)) < REACH;
