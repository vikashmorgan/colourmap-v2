/**
 * Drive: Fiji's life (docs/specs/drive-fiji.md, step 6). The start line's fire pots, which go off
 * when you drive through them and flare with the throttle on the grid; flying fish gliding
 * beside the car over the open sea; fish leaping over the road; birds circling the islands that
 * lift and scatter as you pass. All look, no touch: nothing here blocks the road. Pure: where
 * things are; components/drive/fiji-life-view.ts draws them.
 */

import { inDeep } from './fiji-sea';
import { islandFade, lapX } from './fiji-volcano';

/** The fire pots: along the road's edges from the line, alternating sides, set in from the rail so
 * you can steer through them. How near (m) sets one off, and how long its burst lasts (s). */
export const POTS = {
  FROM: 40,
  TO: 440,
  EVERY: 40,
  IN: 2.2,
  HIT: 3.2,
  AHEAD: 55,
  LIFE: 2.4,
  N: 56,
};

/** The two pots by the line, beside the gantry, that flare with the throttle on the grid. */
export const GRID_POTS = { AT: 6, LOW: 1.2, HIGH: 6 };

export interface Pot {
  s: number;
  side: 1 | -1;
}

/** The pots of one lap's start (s from the lap's start). */
export function pots(): Pot[] {
  const out: Pot[] = [];
  let side: 1 | -1 = 1;
  for (let s = POTS.FROM; s <= POTS.TO; s += POTS.EVERY) {
    out.push({ s, side });
    side = side === 1 ? -1 : 1;
  }
  return out;
}

/** Whether the car at u, ds m along from a pot standing at potU (negative: still coming), sets it
 * off: when it comes at it in its lane, from AHEAD m out (under a second at speed), so you drive into the fireball. */
export function potHit(potU: number, carU: number, ds: number): boolean {
  return ds > -POTS.AHEAD && ds < POTS.HIT && Math.abs(potU - carU) < POTS.HIT;
}

const hash = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7 + 0.5) * 43758.5453;
  return v - Math.floor(v);
};

/** Flame j of a pot's burst, `tau` s after it went off: its offset from the pot (along, across, up,
 * m), its size (m) and heat (1 white-hot, 0 dark red); null once it's burnt out. A ball of fire
 * bursts up and out, slows, rises and fades. */
export function flameAt(
  j: number,
  tau: number,
): { a: number; c: number; z: number; size: number; heat: number } | null {
  const life = POTS.LIFE * (0.55 + 0.45 * hash(j, 1));
  if (tau < 0 || tau > life) return null;
  const k = tau / life;
  const yaw = hash(j, 2) * Math.PI * 2;
  const pitch = 0.15 + 0.85 * hash(j, 3);
  const speed = 9 + 10 * hash(j, 4);
  const out = (speed * (1 - Math.exp(-tau * 2.2))) / 2.2;
  const flat = Math.cos(pitch) * out;
  return {
    a: Math.cos(yaw) * flat,
    c: Math.sin(yaw) * flat,
    z: Math.sin(pitch) * out + 1.5 * tau * tau,
    size: (0.5 + 1.1 * hash(j, 5)) * (0.4 + 1.0 * Math.sin(Math.PI * Math.min(1, k * 1.4))),
    heat: 1 - k,
  };
}

/** How tall the grid pots' flames stand (m) for the throttle (0–1). */
export function gridFlame(throttle: number): number {
  return GRID_POTS.LOW + (GRID_POTS.HIGH - GRID_POTS.LOW) * Math.min(1, Math.max(0, throttle));
}

/** Where the open sea is: no island, no tunnel, no volcano (lap m). */
export const OPEN = { TO: 10870 };

/** Whether s is over open sea (`over` m above it: the fish glide on the water beside and below the
 * road, seen from as high as it runs over the sea). */
export function openSea(s: number, over: number): boolean {
  const x = lapX(s);
  return x > 60 && x < OPEN.TO && islandFade(s) === 0 && inDeep(s, 120) === null && over < 45;
}

/** The flying fish: how many, their glide's length (s) and the pause under water between (s). */
export const FLYING = { N: 9, GLIDE: 2.6, UNDER: 1.6, OUT: 5, WIDE: 14 };

/** Flying fish i at time t, relative to the car: along (m ahead), across (m out beyond the road's
 * half-width, signed by side), and its height over the sea (m, under 0 while it swims), and how far
 * through its glide (0–1, or -1 under water). They keep pace with the car, leaping out, gliding
 * low over the water with their wings spread, and dropping back in. */
export function flyingFishAt(
  i: number,
  t: number,
): { along: number; across: number; z: number; k: number } {
  const P = FLYING.GLIDE + FLYING.UNDER;
  const ph = (t / P + hash(i, 7)) % 1;
  const g = FLYING.GLIDE / P;
  const side = i % 2 === 0 ? 1 : -1;
  const across = side * (FLYING.OUT + FLYING.WIDE * hash(i, 8));
  const along = -8 + 40 * hash(i, 9) + 6 * Math.sin(t * 0.7 + i);
  if (ph > g) return { along, across, z: -1, k: -1 };
  const k = ph / g;
  return { along, across, z: 0.4 + 2.2 * Math.sin(Math.PI * k) ** 0.7, k };
}

/** Fish leaping over the road: where (lap m: where it runs low, 20 m or less over the sea), and how
 * often each leaps (s). Each crosses from one
 * side to the other on a high arc, clear over the deck. */
export const LEAPS = {
  // More along the glass road (2026-12-06: "fish that jump in circles above you").
  AT: [1250, 1300, 1650, 1750, 1850, 1950, 2050, 2150, 3550, 3650, 3700, 5750],
  EVERY: 3.2,
  FLY: 1.4,
  CLEAR: 4,
};

/** Leaping fish n (of the school at a LEAPS spot, 0–4) at time t: across from the road's middle as
 * a share of its reach (-1 to 1), how high over the deck (m, a share of its arc's top `top`), and
 * whether it's out of the water. */
export function leapAt(
  spot: number,
  n: number,
  t: number,
): { u: number; up: number; along: number; out: boolean } {
  const ph = (t / LEAPS.EVERY + hash(spot, n + 20)) % 1;
  const f = LEAPS.FLY / LEAPS.EVERY;
  const along = (n - 2) * 3 + (hash(spot, n + 30) - 0.5) * 4;
  if (ph > f) return { u: 0, up: 0, along, out: false };
  const k = ph / f;
  const dir = hash(spot, n + 40) > 0.5 ? 1 : -1;
  return { u: dir * (2 * k - 1), up: Math.sin(Math.PI * k), along, out: true };
}

/** The birds round an island: how many, how wide they circle (m), how high (m), and how near the
 * car (m) sets them lifting. */
export const BIRDS = { N: 7, R: 18, H: 14, LIFT: 170, FULL: 60 };

/** How far the birds have lifted (0 circling, 1 scattered high), for the car `d` m away. */
export function birdLift(d: number): number {
  const k = Math.min(1, Math.max(0, (BIRDS.LIFT - d) / (BIRDS.LIFT - BIRDS.FULL)));
  return k * k * (3 - 2 * k);
}

/** Bird i round an island at time t, `lift` up: its offset from the island's middle (x, y, m) and
 * height over its peak (m), its heading, and its wings' beat (-1 to 1). Circling lazily, they
 * scatter outward and climb as they lift, beating hard. */
export function birdAt(
  i: number,
  t: number,
  lift: number,
): { x: number; y: number; z: number; h: number; flap: number } {
  const a = t * (0.35 + 0.2 * lift) + (i / BIRDS.N) * Math.PI * 2;
  const r = BIRDS.R * (1 + 0.3 * Math.sin(i * 2.1)) * (1 + 2.5 * lift);
  const z = BIRDS.H + 3 * Math.sin(t * 0.8 + i) + 40 * lift * (0.6 + 0.4 * hash(i, 50));
  const flap = Math.sin(t * (4 + 8 * lift) + i * 1.3);
  return { x: Math.cos(a) * r, y: Math.sin(a) * r, z, h: a + Math.PI / 2, flap };
}
