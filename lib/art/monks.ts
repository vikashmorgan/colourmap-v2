/**
 * Where the praying robots sit in the Rebel town (docs/specs/drive-towns.md, "The monks"; asked
 * 2026-12-27: "inside the cities or the rebel settlements … with like candles and lights around them,
 * or orange neon circles around them"). Pure: the places, who sits in each, and their candles, all in
 * the town's plan.
 */

import { ringAt } from './rebel-plan';

/** Hands together before the chest, or lying open in the lap. */
export type Prayer = 'pray' | 'rest';
export type Robe = 'saffron' | 'rust' | 'amber';

export interface Sitting {
  /** From the middle of the place: to their left, and ahead, seen the way the place faces. */
  at: readonly [number, number];
  /** Turned from the way the place faces. */
  turn: number;
  how: Prayer;
  robe: Robe;
}

export interface PrayerPlace {
  x: number;
  z: number;
  /** The way it faces: 0 is +z, a quarter turn is +x. */
  yaw: number;
  /** The standing ring of neon behind them. */
  halo: number;
  monks: readonly Sitting[];
  candles: number;
}

/** How wide the ring of neon on the ground round each of them is, and what of it you cannot walk on. */
export const MONK_RING = 1.75;
export const MONK_GIRTH = 1.5;

const [northX, northZ] = ringAt(75, 313);
/** Away from the street, on open sand: three in the south, looking at the square, and one alone in the
 * north, whom you find on your way round. */
export const PRAYER_PLACES: readonly PrayerPlace[] = [
  {
    x: -3.5,
    z: 62,
    yaw: 2.68,
    halo: 2.7,
    monks: [
      { at: [0, 0], turn: 0, how: 'pray', robe: 'saffron' },
      { at: [4.1, 1.5], turn: -0.32, how: 'rest', robe: 'rust' },
      { at: [-4.1, 1.5], turn: 0.32, how: 'rest', robe: 'amber' },
    ],
    candles: 34,
  },
  {
    x: northX,
    z: northZ,
    yaw: 0.6,
    halo: 2.4,
    monks: [{ at: [0, 0], turn: 0, how: 'pray', robe: 'rust' }],
    candles: 17,
  },
];

/** A spot of a place, in the town's plan. */
export function inPlace(p: PrayerPlace, [side, on]: readonly [number, number]): [number, number] {
  const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)];
  return [p.x + side * c + on * s, p.z - side * s + on * c];
}

export interface Monk {
  x: number;
  z: number;
  yaw: number;
  how: Prayer;
  robe: Robe;
}
/** Every one of them, where they sit in the town. */
export const MONKS: readonly Monk[] = PRAYER_PLACES.flatMap((p) =>
  p.monks.map(({ at, turn, how, robe }) => {
    const [x, z] = inPlace(p, at);
    return { x, z, yaw: p.yaw + turn, how, robe };
  }),
);

export interface Candle {
  /** From the middle of its place, as a monk's. */
  at: [number, number];
  high: number;
  r: number;
  /** Which way its flame leans and flickers, 0 to 1. */
  seed: number;
}

/** The candles of a place: in loose heaps round its monks, tall ones behind small ones, and none in
 * anybody's ring or before the middle, where you would stand. */
export function candlesOf(p: PrayerPlace): Candle[] {
  let s = 1237 + Math.round(Math.abs(p.x) * 31);
  const r = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const out: Candle[] = [];
  const heaps = Math.max(4, Math.round(p.candles / 5));
  const wide = Math.max(...p.monks.map(({ at }) => Math.abs(at[0]))) + 2.5;
  for (let tries = 0; out.length < p.candles && tries < 4000; tries++) {
    const k = tries % heaps;
    // From one front corner round the back to the other.
    const a = -2.25 + (4.5 * (k + 0.5)) / heaps + 0.3 * (r() - 0.5);
    const at: [number, number] = [
      -Math.sin(a) * wide + 1.1 * (r() - 0.5),
      -Math.cos(a) * 2.6 + 0.5 + 1.1 * (r() - 0.5),
    ];
    const thick = 0.07 + 0.055 * r();
    if (p.monks.some((m) => Math.hypot(at[0] - m.at[0], at[1] - m.at[1]) < MONK_RING + 0.2))
      continue;
    if (out.some((c) => Math.hypot(at[0] - c.at[0], at[1] - c.at[1]) < thick + c.r + 0.04))
      continue;
    out.push({ at, high: 0.16 + 0.55 * r() ** 1.6, r: thick, seed: r() });
  }
  return out;
}
