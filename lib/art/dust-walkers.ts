/**
 * The dust walkers (docs/specs/drive-space.md, "Round 43"). Asked 2026-12-25: "Salvador Dali's
 * elephants walk through the desert in the distance. But sometimes you can see them, but generally
 * more like shadows. You know, the elephants with the tall, long legs", then "there's 3 elephants,
 * one behind the other. So they create this atmosphere."
 *
 * Three in a line cross the open desert, on each side of the map, very slowly. Each comes out of
 * the dust, walks its way and goes back into it, then returns the other way. For a short while in
 * the middle of a crossing the dust opens and you see them; the rest is shadow. Pure: where each
 * one is, which foot is down and how well it shows. The view is components/space/dust-walkers.ts.
 */

type Spot = [number, number];

/** One walker drawn at size 1 is 13 high at the shoulder, and its legs reach 10.9 of that. */
export const WALKER = { hip: 10.9, legX: 1.15, legZ: 0.5 };

/** The gait: a slow walk with at least two feet down. `reach` is how far ahead of the hip a foot
 * lands, `down` the share of a step it stays there, `lift` how high it comes up. */
export const GAIT = { reach: 2, down: 0.72, lift: 0.9, knee: 1.05 };
/** How far a walker of size 1 goes in one whole step, so a foot that is down never slides. */
export const STEP_LONG = (GAIT.reach * 2) / GAIT.down;

/** Its legs, and when each lands in a step: hind, then the front one of the same side. */
export const LEGS: { x: number; z: number; at: number }[] = [
  { x: -WALKER.legX, z: -WALKER.legZ, at: 0 },
  { x: WALKER.legX, z: -WALKER.legZ, at: 0.25 },
  { x: -WALKER.legX, z: WALKER.legZ, at: 0.5 },
  { x: WALKER.legX, z: WALKER.legZ, at: 0.75 },
];

const ease = (a: number, b: number, v: number) => {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** Where a foot is beside its hip at a moment of its step (0 to 1): ahead, and up. */
export function footAt(step: number): { ahead: number; up: number } {
  const u = step - Math.floor(step);
  const { reach, down, lift } = GAIT;
  if (u < down) return { ahead: reach * (1 - (2 * u) / down), up: 0 };
  const v = (u - down) / (1 - down);
  return { ahead: reach * (2 * ease(0, 1, v) - 1), up: lift * Math.sin(Math.PI * v) };
}

export interface Herd {
  from: Spot;
  to: Spot;
  /** Seconds into its round when you arrive. */
  start: number;
  /** The three, front to back: how far behind the first (m), its size, and if it carries a lamp. */
  walkers: { back: number; size: number; lamp?: boolean }[];
}

/** Metres a second, for all of them. */
export const PACE = 16;
/** Seconds the desert stays empty between two crossings. */
export const REST = 24;
/** The longest a herd is, nose to tail (m): the last must be through before it turns. */
const TAIL = 680;

export const HERDS: Herd[] = [
  // North, past the fallen ring and across the face of the moon.
  {
    from: [-3300, 4300],
    to: [-900, 4700],
    start: 62,
    walkers: [
      { back: 0, size: 39, lamp: true },
      { back: 330, size: 36 },
      { back: 640, size: 38 },
    ],
  },
  // East, between the city and the low sun.
  {
    from: [4150, -1900],
    to: [4250, 900],
    start: 40,
    walkers: [
      { back: 0, size: 41, lamp: true },
      { back: 340, size: 37 },
      { back: 660, size: 39 },
    ],
  },
  // South, behind the race.
  {
    from: [1700, -3900],
    to: [-1350, -4050],
    start: 95,
    walkers: [
      { back: 0, size: 38, lamp: true },
      { back: 335, size: 40 },
      { back: 660, size: 36 },
    ],
  },
  // West, out past the crystals.
  {
    from: [-4720, -1500],
    to: [-4700, 850],
    start: 120,
    walkers: [
      { back: 0, size: 40, lamp: true },
      { back: 325, size: 37 },
      { back: 645, size: 38 },
    ],
  },
];

export const WALKERS = HERDS.reduce((n, h) => n + h.walkers.length, 0);

const long = (h: Herd) => Math.hypot(h.to[0] - h.from[0], h.to[1] - h.from[1]);
/** Seconds from one setting out to the next. */
export const roundOf = (h: Herd) => (long(h) + TAIL) / PACE + REST;

export interface Seen {
  x: number;
  z: number;
  /** Which way it walks, as a unit (x, z). */
  way: Spot;
  size: number;
  lamp: boolean;
  /** Whole and part steps taken: feeds footAt. */
  step: number;
  /** 0 not there, 1 there. */
  there: number;
  /** 0 a shadow in the dust, 1 plain to see. */
  clear: number;
}

/** How far the dust has opened round a herd: a short while in the middle of a crossing. */
export function opening(h: Herd, t: number): number {
  const u = ((t + h.start) % roundOf(h)) / roundOf(h);
  return ease(0.4, 0.47, u) * (1 - ease(0.55, 0.63, u));
}

/** Every walker at a moment (s), always in the same order. */
export function walkersAt(t: number): Seen[] {
  return HERDS.flatMap((h) => {
    const round = roundOf(h);
    const at = t + h.start;
    const gone = (at % round) * PACE;
    // Every other crossing goes back the way they came.
    const back = Math.floor(at / round) % 2 === 1;
    const [a, b] = back ? [h.to, h.from] : [h.from, h.to];
    const l = long(h);
    const way: Spot = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const clear = opening(h, t);
    return h.walkers.map((w, i) => {
      const s = gone - w.back;
      const on = Math.max(0, Math.min(l, s));
      return {
        x: a[0] + way[0] * on,
        z: a[1] + way[1] * on,
        way,
        size: w.size,
        lamp: w.lamp ?? false,
        step: on / (STEP_LONG * w.size) + i * 0.37,
        there: ease(0, 420, s) * (1 - ease(l - 420, l, s)),
        clear,
      };
    });
  });
}
