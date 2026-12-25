/**
 * The robot lizard's body plan and how it moves (docs/specs/drive-lizard.md). Pure: no three.js.
 *
 * Asked 2026-12-25: "can my dude ride some kind of a robot lizard or some kind of animal in the
 * desert mars", then "with one hand holding and one for guns".
 *
 * Everything is in the lizard's own space, in metres: +z is the way it faces, +x its left, y up from
 * the sand. A place along its spine is `s`: 0 at the shoulders, under 0 up the neck, over 0 down the
 * back and tail.
 */

export type V3 = [number, number, number];

export const PLAN = {
  /** The neck's end, the hips and the tail's tip along the spine. */
  neck: -2.5,
  hips: 4,
  tail: 11.8,
  /** Where you sit. */
  seat: 1.55,
  /** How high the back's middle line rides, standing. */
  high: 1.72,
  /** From the hip to the knee, and from the knee to the foot. */
  thigh: 1.45,
  shin: 1.62,
  /** How far out from the middle line a hip and a resting foot are. */
  hipOut: 0.86,
  footOut: 1.95,
} as const;

/** What the body needs to know to be posed. */
export interface Gait {
  /** Strides taken (a whole one brings every foot back to where it began). */
  phase: number;
  /** 0 stands, 1 runs flat out. */
  pace: number;
  /** How tightly it turns: one over the circle's radius (1/m), + to its left. */
  bend: number;
  /** 0 on the sand, 1 stretched out in a leap. */
  air: number;
  /** Seconds, for its breath. */
  t: number;
  /** How far it squats: 0 stands, 1 its belly just off the sand. */
  crouch?: number;
  /** How far it rears up on its back legs, 0 to 1. */
  rear?: number;
  /** Lifts two paws that stand across from each other, 0 to 1; the other two below 0. */
  dance?: number;
}

/** What it does with itself when it stands about. */
export interface Idle {
  crouch: number;
  /** Turns its head: + to its left. */
  look: number;
  /** Tail flicks, on top of its slow sway. */
  tail: number;
  /** Lifts its paws off the hot sand, two at a time (see Gait). */
  dance: number;
}

/** Seconds from one round of idling to the next. */
export const IDLE = 17;
/**
 * The gestures of a lizard that has stood `still` seconds: a look to each side, three push-ups as
 * real ones do on a warm rock, a flick of the tail, and the dance of a sand lizard, that holds two
 * paws at a time up off the hot ground, with rests between.
 */
export function idleAt(still: number): Idle {
  const u = still % IDLE;
  const during = (a: number, b: number) => smooth(a, a + 0.5, u) * smooth(b, b - 0.5, u);
  const ups = during(6, 9) * Math.sin(((u - 6) / 3) * Math.PI * 3) ** 2;
  const look = 0.75 * (during(2, 3.6) - during(3.8, 5.4));
  const dance = during(12.6, 16.4) * Math.sin(((u - 12.6) / 3.8) * TAU * 1.5);
  return { crouch: 0.8 * ups, look, tail: during(9.8, 12) * Math.sin((u - 9.8) * 7), dance };
}

export const REST: Gait = { phase: 0, pace: 0, bend: 0, air: 0, t: 0 };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};
const TAU = Math.PI * 2;

/** The middle line of the body at `s`. */
export function spineAt(s: number, g: Gait): V3 {
  const up = smooth(0, PLAN.neck, s);
  const down = smooth(PLAN.hips - 0.8, PLAN.hips + 4.5, s);
  const tip = smooth(PLAN.hips + 3.5, PLAN.tail, s);
  const rear = g.rear ?? 0;
  const breath = 0.02 * Math.sin(g.t * 1.7) * (1 - g.pace);
  // The back lifts twice a stride, and the neck reaches forward and low as it runs.
  const bob = 0.1 * g.pace * Math.sin(g.phase * TAU * 2 + s * 0.62);
  const y =
    PLAN.high +
    breath +
    bob +
    up * mix(1.12, 0.62, g.pace) -
    down * mix(1.08, 0.72, g.pace) +
    tip * mix(0.32, 0.5, g.pace) +
    g.air * (0.18 * -s * 0.4 + 0.1) -
    0.62 * (g.crouch ?? 0) * (1 - 0.75 * down) +
    // Rearing, it turns about its hips.
    0.44 * rear * Math.max(0, PLAN.hips - s);
  // The whole lizard bends like a wave: hardly at all under you, more and more to the tail's tip.
  const tail = Math.max(0, s - PLAN.hips) / (PLAN.tail - PLAN.hips);
  const sway =
    (0.05 + 0.1 * up + 1.15 * tail ** 1.25) * g.pace * (1 - 0.6 * g.air) +
    0.45 * tail ** 1.5 * (1 - g.pace);
  const wave = g.pace > 0.02 ? g.phase * TAU - s * 0.55 : g.t * 0.9 - s * 0.4;
  const round = clamp(g.bend, -0.09, 0.09) * (s < 0 ? s * s * 1.5 : s * s * 0.42);
  return [
    sway * Math.sin(wave) + round,
    y,
    -s * (1 - 0.12 * up * (1 - g.pace)) - 0.1 * rear * Math.max(0, PLAN.hips - s),
  ];
}

/** How wide and how high (half sizes) its body is at `s`. */
export function girth(s: number): [number, number] {
  if (s < 0) {
    const k = smooth(0, PLAN.neck, s);
    return [mix(0.86, 0.46, k), mix(0.78, 0.42, k)];
  }
  if (s < PLAN.hips) {
    const u = s / PLAN.hips;
    const belly = Math.sin(u * Math.PI);
    return [0.86 + 0.16 * belly - 0.04 * u, 0.78 + 0.05 * belly - 0.04 * u];
  }
  // The last shell reaches a little past the tip.
  const u = Math.min(1, (s - PLAN.hips) / (PLAN.tail - PLAN.hips));
  const k = (1 - u) ** 1.15;
  return [0.05 + 0.77 * k, 0.05 + 0.69 * k];
}

export type LegId = 'frontLeft' | 'frontRight' | 'backLeft' | 'backRight';
export interface Leg {
  id: LegId;
  side: 1 | -1;
  /** Where its hip is along the spine, and where its foot rests ahead (+) or behind that. */
  s: number;
  rest: number;
  /** Its place in the stride: feet across from each other land together, as lizards run. */
  beat: number;
}
export const LEGS: Leg[] = [
  { id: 'frontLeft', side: 1, s: 0.25, rest: 0.35, beat: 0 },
  { id: 'frontRight', side: -1, s: 0.25, rest: 0.35, beat: 0.5 },
  { id: 'backLeft', side: 1, s: 3.75, rest: -0.1, beat: 0.5 },
  { id: 'backRight', side: -1, s: 3.75, rest: -0.1, beat: 0 },
];

/** The share of a stride a foot is on the sand, and how far it goes back while it is. */
export const dutyAt = (pace: number) => mix(0.66, 0.46, pace);
export const treadAt = (pace: number) => mix(1.3, 3.1, pace);
/** Metres run in one whole stride, so a foot on the sand stays where it landed. */
export const strideAt = (pace: number) => treadAt(pace) / dutyAt(pace);

export interface Step {
  /** Ahead of its resting place, and over the sand. */
  z: number;
  y: number;
  down: boolean;
}

/** One foot's step at a moment of the stride. */
export function stepOf(beat: number, g: Gait): Step {
  const p = (((g.phase + beat) % 1) + 1) % 1;
  const duty = dutyAt(g.pace);
  const go = smooth(0, 0.12, g.pace);
  const tread = treadAt(g.pace) * go;
  if (p < duty) return { z: tread * (0.5 - p / duty), y: 0, down: true };
  const q = (p - duty) / (1 - duty);
  return {
    z: tread * (smooth(0, 1, q) - 0.5),
    y: mix(0.45, 1, g.pace) * go * Math.sin(q * Math.PI),
    down: false,
  };
}

/** How far its body rolls at `s` as it walks (radians, + dips its right side): shoulders and hips
 * roll opposite ways, each down over the foot that bears the weight. */
export function rollAt(s: number, g: Gait): number {
  const way = 1 - 2 * smooth(0.25, 3.75, s);
  const fade = smooth(PLAN.tail, PLAN.hips, s) * smooth(PLAN.neck, 0, s);
  return -0.13 * smooth(0, 0.3, g.pace) * (1 - g.air) * way * fade * Math.sin(g.phase * TAU);
}

/** Where a foot is, in the lizard's space, over flat sand. */
export function footAt(leg: Leg, g: Gait): V3 {
  const step = stepOf(leg.beat, g);
  const front = leg.s < 1;
  // In a leap the front feet reach ahead and the back ones trail.
  const fly = front ? 1.5 : -1.9;
  // Rearing, the front paws come up and hang before its chest.
  const rear = front ? (g.rear ?? 0) * (1 - g.air) : 0;
  const held = Math.max(0, (leg.beat === 0 ? 1 : -1) * (g.dance ?? 0)) * (1 - g.pace);
  const z = -leg.s + leg.rest + mix(step.z, fly, g.air) + 0.75 * rear;
  return [
    leg.side * mix(PLAN.footOut, 1.45, g.air) + clamp(g.bend, -0.09, 0.09) * leg.s * leg.s * 0.42,
    mix(step.y, front ? 0.95 : 0.7, g.air) + 1.7 * rear + 0.75 * held,
    z,
  ];
}

/** Where the knee goes between a hip and a foot: up and out, as a lizard's does. When the foot is out
 * of reach the leg is straight and stops short; `foot` is where it really ends. */
export function kneeOf(hip: V3, foot: V3, side: number): { knee: V3; foot: V3 } {
  const { thigh: a, shin: b } = PLAN;
  const d: V3 = [foot[0] - hip[0], foot[1] - hip[1], foot[2] - hip[2]];
  const full = Math.hypot(...d) || 1e-6;
  const l = clamp(full, Math.abs(a - b) + 0.05, a + b - 0.02);
  const n: V3 = [d[0] / full, d[1] / full, d[2] / full];
  const along = (a * a - b * b + l * l) / (2 * l);
  const off = Math.sqrt(Math.max(0, a * a - along * along));
  // Up and out, square to the leg's own line.
  const pole: V3 = [side * 0.8, 1, 0];
  const dot = pole[0] * n[0] + pole[1] * n[1] + pole[2] * n[2];
  const p: V3 = [pole[0] - n[0] * dot, pole[1] - n[1] * dot, pole[2] - n[2] * dot];
  const pl = Math.hypot(...p) || 1;
  const at = (k: number, o: number): V3 => [
    hip[0] + n[0] * k + (p[0] / pl) * o,
    hip[1] + n[1] * k + (p[1] / pl) * o,
    hip[2] + n[2] * k + (p[2] / pl) * o,
  ];
  return { knee: at(along, off), foot: at(l, 0) };
}
