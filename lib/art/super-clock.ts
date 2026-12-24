/**
 * The super clock (docs/specs/drive-space.md, "Round 37: the super clocks"): seven rings hung
 * inside each other, from a breath to the age of a planet. Asked 2026-12-24: "huge rings coming into
 * each other … the movement of it, the rotation of it, the feeling of like a higher, more intelligent
 * clock". Each ring takes twice as long as the one inside it, and they are set to the world's own
 * time, so on every full hour all seven lie in one circle, for everybody at once. Pure: no three.js.
 */

import type { Vec3 } from './space';

/** One breath of Mars (s): 1 / BREATH_RATE in mars-breath.ts. 576 of them make an hour. */
export const CLOCK_BREATH = 6.25;
const HOUR = 3600;

export type RingId = 'breath' | 'day' | 'year' | 'life' | 'city' | 'forest' | 'planet';

export interface ClockRing {
  id: RingId;
  /** Seconds it takes to go round once. */
  period: number;
  /** Its middle radius and thickness, the outermost edge of the clock being about 1. */
  r: number;
  thick: number;
  /** Which way its axle points, as an angle round the clock's face. Its gate is at a quarter turn. */
  axle: number;
}

const ring = (id: RingId, i: number, r: number, thick: number, axle: number): ClockRing => ({
  id,
  period: HOUR / 2 ** (6 - i),
  r,
  thick,
  axle,
});

/** From the heart out. No axle points at the gates (a quarter turn), or that gate would never move. */
export const CLOCK_RINGS: ClockRing[] = [
  ring('breath', 0, 0.32, 0.03, 0.35),
  ring('day', 1, 0.415, 0.032, 2.6),
  ring('year', 2, 0.515, 0.034, 0.95),
  ring('life', 3, 0.62, 0.036, 3.0),
  ring('city', 4, 0.745, 0.036, 0.62),
  ring('forest', 5, 0.855, 0.034, 2.25),
  ring('planet', 6, 0.97, 0.052, 0.1),
];

/** How much a ring lingers each time it comes home (0: an even turn). */
const LINGER = 0.8;

/** How far a ring has turned on its own axle at a time (s), 0 to a full turn. */
export function ringTurn(ring: ClockRing, t: number): number {
  const v = t / ring.period;
  const a = (v - Math.floor(v)) * Math.PI * 2;
  return a - LINGER * Math.sin(a);
}

type Quat = [number, number, number, number];
const times = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];

/**
 * How every ring lies at a time (s since 1970), from the heart out, as quaternions. The clock's face
 * looks along z. Each ring hangs on its axle in the ring outside it, so it is carried by all the
 * slower ones.
 */
export function clockPose(t: number): Quat[] {
  const out: Quat[] = [];
  let held: Quat = [0, 0, 0, 1];
  for (let i = CLOCK_RINGS.length - 1; i >= 0; i--) {
    const half = ringTurn(CLOCK_RINGS[i], t) / 2;
    const { axle } = CLOCK_RINGS[i];
    held = times(held, [
      Math.cos(axle) * Math.sin(half),
      Math.sin(axle) * Math.sin(half),
      0,
      Math.cos(half),
    ]);
    out[i] = held;
  }
  return out;
}

/** Which way a ring's face looks, and where its gate stands, as it lies. */
export function ringFace([x, y, z, w]: Quat): { n: Vec3; gate: Vec3 } {
  return {
    n: [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)],
    gate: [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)],
  };
}

/** How many rings meet at the next (or this) quarter, and how long until they do (s). */
export function nextMeeting(t: number): { rings: number; wait: number } {
  const quarter = HOUR / 4;
  const n = Math.ceil(t / quarter);
  const rings = n % 4 === 0 ? 7 : n % 2 === 0 ? 6 : 5;
  return { rings, wait: n * quarter - t };
}

/** How long the rings take to come together, and to let go again (s). */
const MEET = 9;

/** The meeting's strength, 0 to 1: full on the hour, about half at the half, a third at a quarter. */
export function meeting(t: number): number {
  const near = Math.round(t / (HOUR / 4));
  const off = Math.abs(t - near * (HOUR / 4)) / MEET;
  if (off >= 1) return 0;
  const full = near % 4 === 0 ? 1 : near % 2 === 0 ? 0.5 : 0.3;
  const k = 1 - off;
  return full * k * k * (3 - 2 * k);
}

/** The world's time (s), the one every clock reads. */
export const worldTime = () => Date.now() / 1000;
