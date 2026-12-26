/**
 * The eagles over Mars (docs/specs/drive-space.md, "Round 47"). Asked 2026-12-26: "a few flying
 * eagles in the sky doing circles, big eagles in the sky … It gives a desert vibe." Golden eagles,
 * two or three to a rising column of warm air, round and round on still wings, with a few slow
 * beats now and then. Pure: where each is and how it holds its wings. The view is
 * components/space/mars-eagles.ts.
 */

export interface Kettle {
  /** The middle of their circles, and how high over the desert floor (m). */
  x: number;
  z: number;
  high: number;
  eagles: {
    /** How wide its circle is (half, m), and how far over or under the others it keeps. */
    r: number;
    up: number;
    /** Tip to tip (m). */
    span: number;
    /** Where on its circle it begins (rad). */
    at: number;
  }[];
}

/** Over the lizard's dunes: near enough to look up at. */
export const DUNE_KETTLES: Kettle[] = [
  // Before the moon, as you start.
  {
    x: -742,
    z: 2850,
    high: 84,
    eagles: [
      { r: 62, up: 0, span: 33, at: 0.4 },
      { r: 48, up: 17, span: 27, at: 2.9 },
      { r: 80, up: 34, span: 28, at: 4.6 },
    ],
  },
  {
    x: -190,
    z: 2760,
    high: 85,
    eagles: [
      { r: 70, up: 0, span: 33, at: 1 },
      { r: 55, up: 22, span: 27, at: 4 },
    ],
  },
  {
    x: -130,
    z: 3430,
    high: 80,
    eagles: [
      { r: 75, up: 0, span: 34, at: 0 },
      { r: 56, up: 20, span: 27, at: 2.2 },
      { r: 90, up: 42, span: 30, at: 3.8 },
    ],
  },
  {
    x: 420,
    z: 3120,
    high: 90,
    eagles: [
      { r: 66, up: 0, span: 32, at: 2 },
      { r: 84, up: 24, span: 28, at: 5.4 },
    ],
  },
];

/** Where ships fly: bigger, so they read as eagles from far off. */
export const SKY_KETTLES: Kettle[] = [
  // Between the gate home and the city.
  {
    x: -1000,
    z: 150,
    high: 170,
    eagles: [
      { r: 120, up: 0, span: 60, at: 0.5 },
      { r: 90, up: 34, span: 49, at: 3.1 },
      { r: 150, up: 66, span: 55, at: 5 },
    ],
  },
  // Before you on the race's grid.
  {
    x: -860,
    z: -3350,
    high: 140,
    eagles: [
      { r: 110, up: 0, span: 57, at: 1.2 },
      { r: 80, up: 30, span: 47, at: 4.3 },
    ],
  },
  // Over the oasis.
  {
    x: 2150,
    z: 2300,
    high: 230,
    eagles: [
      { r: 120, up: 0, span: 60, at: 0 },
      { r: 95, up: 36, span: 49, at: 2.5 },
    ],
  },
  // East, against the low sun.
  {
    x: 3000,
    z: -300,
    high: 250,
    eagles: [
      { r: 130, up: 0, span: 62, at: 2 },
      { r: 100, up: 40, span: 52, at: 5.1 },
    ],
  },
  // West, past the crystals.
  {
    x: -2700,
    z: 300,
    high: 250,
    eagles: [
      { r: 120, up: 0, span: 60, at: 3 },
      { r: 90, up: 34, span: 49, at: 0.2 },
    ],
  },
];

/** Metres a second they glide, for a circle of 60 m; wider circles are flown a little faster. */
export const GLIDE = 15;
export const paceOf = (r: number) => GLIDE * Math.sqrt(r / 60);
/** They beat their wings for this long, this often (s), this many times a second. */
export const BEAT = { every: 17, last: 2.7, rate: 1.15 };

export interface Flying {
  x: number;
  /** Over the desert floor (m). */
  y: number;
  z: number;
  /** Which way it flies (0 is +z, a quarter turn is +x), and how far it leans into the turn (rad). */
  yaw: number;
  bank: number;
  span: number;
  /** Its wings, up (1) or down (-1) from how they lie in a glide; the tips come a little after. */
  wing: number;
  tip: number;
}

const ease = (u: number) => {
  const v = Math.max(0, Math.min(1, u));
  return v * v * (3 - 2 * v);
};

/** How its wings are held, `t` seconds in. */
export function beatAt(t: number): number {
  const u = ((t % BEAT.every) + BEAT.every) % BEAT.every;
  if (u > BEAT.last) return 0;
  const on = ease(u / 0.5) * ease((BEAT.last - u) / 0.7);
  return on * Math.sin(u * BEAT.rate * Math.PI * 2);
}

/** Every eagle of these kettles at a moment (s), always in the same order. */
export function eaglesAt(kettles: Kettle[], t: number): Flying[] {
  return kettles.flatMap((k, i) => {
    // A column of warm air leans and wanders; neighbours turn different ways.
    const side = i % 2 ? -1 : 1;
    const cx = k.x + 14 * Math.sin(t * 0.031 + i * 2);
    const cz = k.z + 14 * Math.cos(t * 0.027 + i);
    return k.eagles.map((e, j) => {
      const a = e.at + (side * paceOf(e.r) * t) / e.r;
      const mine = t + i * 5.3 + j * 6.1;
      return {
        x: cx + Math.sin(a) * e.r,
        y: k.high + e.up + 5 * Math.sin(t * 0.11 + e.at * 3),
        z: cz + Math.cos(a) * e.r,
        yaw: a + (side * Math.PI) / 2,
        bank: side * (0.36 + 0.05 * Math.sin(mine * 0.7)),
        span: e.span,
        wing: beatAt(mine),
        tip: beatAt(mine - 0.14),
      };
    });
  });
}
