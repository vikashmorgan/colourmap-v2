/**
 * How the small robots walk, crawl and wait (docs/specs/drive-small-robots.md). Asked 2026-12-28:
 * "they've been abandoned for too long, so they walk a bit, they crawl a bit, like little monkeys or
 * like a bit of a Gollum", and "diff walks possible as we will reuse this small robots in other parts".
 *
 * A pose says where the hips, the hands and the feet are; the limbs bend to reach them
 * (components/small-robots/rig.ts). So a foot that is down stays where it was put. Metres; +z is ahead,
 * +x its left, the floor at y 0, the middle of the robot at 0, 0, 0. Pure: no three.js.
 */

export type P3 = [number, number, number];

/** Its bones: both parts of a leg and of an arm, and where they hang on the body (from the hips). */
export const BONES = {
  leg: [0.17, 0.17],
  arm: [0.2, 0.2],
  hip: [0.075, -0.01, 0],
  shoulder: [0.145, 0.225, 0],
  neck: [0, 0.29, 0.01],
  /** From the ankle down to the sole, and from the wrist to the palm. */
  sole: 0.05,
  palm: 0.035,
} as const;

/** A hand or a foot: where its joint is, how far its toes point down (radians), and whether it is on the
 * floor (1), in the air (0) or between. */
export interface Tip {
  p: P3;
  tilt: number;
  down: number;
}
export interface Pose {
  /** The hips, and how the body leans: forward, round, to its left side (radians, turned y, x, z). */
  hips: P3;
  pitch: number;
  yaw: number;
  roll: number;
  /** The head, against the body. */
  nod: number;
  look: number;
  cock: number;
  /** Left, right. */
  hands: [Tip, Tip];
  feet: [Tip, Tip];
}

const TAU = Math.PI * 2;
const { sin, cos, max, min, abs } = Math;
const clamp = (x: number, a = 0, b = 1) => max(a, min(b, x));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (x: number) => {
  const k = clamp(x);
  return k * k * (3 - 2 * k);
};
const wrap = (x: number) => x - Math.floor(x);

/** A place on the body, in the robot's own metres. */
export function onBody(b: Pick<Pose, 'hips' | 'pitch' | 'yaw' | 'roll'>, [x, y, z]: P3): P3 {
  const [cr, sr, cp, sp] = [cos(b.roll), sin(b.roll), cos(b.pitch), sin(b.pitch)];
  const [x1, y1] = [x * cr - y * sr, x * sr + y * cr];
  const [y2, z2] = [y1 * cp - z * sp, y1 * sp + z * cp];
  const [cy, sy] = [cos(b.yaw), sin(b.yaw)];
  return [b.hips[0] + x1 * cy + z2 * sy, b.hips[1] + y2, b.hips[2] - x1 * sy + z2 * cy];
}

export interface Gait {
  id: string;
  name: string;
  line: string;
  /** How fast it goes left to itself (m/s), and how far one round of its legs takes it then (m). */
  pace: number;
  long: number;
  /** The share of a round that a foot is on the floor. */
  duty: number;
  lift: number;
  /** When each foot, and each hand if it goes on them, comes down (0 to 1). */
  feet: [number, number];
  hands?: [number, number];
  /** Hips over the floor, how far it bends forward, and how much of that the head takes back. */
  high: number;
  pitch: number;
  up: number;
  /** The body's own dance: up and down, side to side, over to each side, round. */
  bob: number;
  sway: number;
  rock: number;
  twist: number;
  /** Half between the feet and between the hands, and how far ahead of the hips each lands. */
  footWide: number;
  footAt: number;
  handWide: number;
  handAt: number;
  /** Arms that hang: how far they swing, and where: down, or held up before the chest. */
  swing: number;
  held?: 'chest' | 'low';
  /** The right leg: stiff, or trailing behind on the floor. */
  bad?: 'stiff' | 'trails';
  /** It goes in fits and starts, 0 to 1. */
  fits?: number;
  /** Waits squatting, its hands on the floor. */
  squats?: boolean;
}

const UPRIGHT = {
  high: 0.36,
  pitch: 0.06,
  up: 1,
  footWide: 0.08,
  footAt: 0,
  handWide: 0.2,
  handAt: 0,
} as const;

export const GAITS = [
  {
    ...UPRIGHT,
    id: 'waddle',
    name: 'Waddle',
    line: 'Rocks from foot to foot',
    pace: 0.6,
    long: 0.42,
    duty: 0.62,
    lift: 0.05,
    feet: [0, 0.5],
    bob: 0.012,
    sway: 0.035,
    rock: 0.17,
    twist: 0.16,
    swing: 0.5,
  },
  {
    ...UPRIGHT,
    id: 'march',
    name: 'March',
    line: 'Repaired and proud of it',
    pace: 0.95,
    long: 0.66,
    duty: 0.56,
    lift: 0.09,
    feet: [0, 0.5],
    pitch: -0.05,
    bob: 0.018,
    sway: 0.012,
    rock: 0.04,
    twist: 0.14,
    swing: 0.9,
  },
  {
    ...UPRIGHT,
    id: 'shuffle',
    name: 'Rusty shuffle',
    line: 'Hardly lifts its feet',
    pace: 0.32,
    long: 0.26,
    duty: 0.74,
    lift: 0.014,
    feet: [0, 0.5],
    high: 0.325,
    pitch: 0.42,
    up: 0.7,
    bob: 0.006,
    sway: 0.02,
    rock: 0.06,
    twist: 0.08,
    swing: 0.14,
    held: 'low',
    fits: 0.5,
  },
  {
    ...UPRIGHT,
    id: 'limp',
    name: 'Limp',
    line: 'One leg never got oil',
    pace: 0.5,
    long: 0.46,
    duty: 0.64,
    lift: 0.05,
    feet: [0, 0.42],
    high: 0.345,
    pitch: 0.18,
    bob: 0.03,
    sway: 0.035,
    rock: 0.12,
    twist: 0.1,
    swing: 0.4,
    bad: 'stiff',
  },
  {
    ...UPRIGHT,
    id: 'tiptoe',
    name: 'Tiptoe',
    line: 'Careful, hands at its chest',
    pace: 0.42,
    long: 0.4,
    duty: 0.58,
    lift: 0.12,
    feet: [0, 0.5],
    high: 0.35,
    pitch: 0.24,
    bob: 0.014,
    sway: 0.014,
    rock: 0.05,
    twist: 0.05,
    swing: 0.1,
    held: 'chest',
    fits: 0.35,
  },
  {
    ...UPRIGHT,
    id: 'hop',
    name: 'Hop',
    line: 'Both feet at once',
    pace: 0.9,
    long: 0.52,
    duty: 0.46,
    lift: 0.1,
    feet: [0, 0.02],
    high: 0.33,
    pitch: 0.16,
    bob: 0.06,
    sway: 0,
    rock: 0.02,
    twist: 0,
    swing: 0.5,
    held: 'low',
  },
  {
    id: 'monkey',
    name: 'Little monkey',
    line: 'Runs on its knuckles',
    pace: 1.1,
    long: 0.72,
    duty: 0.5,
    lift: 0.07,
    feet: [0.5, 0.62],
    hands: [0, 0.14],
    high: 0.27,
    pitch: 0.78,
    up: 0.92,
    bob: 0.03,
    sway: 0.01,
    rock: 0.05,
    twist: 0.1,
    footWide: 0.12,
    footAt: -0.02,
    handWide: 0.15,
    handAt: 0.2,
    swing: 0,
    squats: true,
  },
  {
    id: 'gollum',
    name: 'Low crawl',
    line: 'Creeps, stops, looks up',
    pace: 0.5,
    long: 0.5,
    duty: 0.68,
    lift: 0.06,
    feet: [0.5, 0],
    hands: [0.08, 0.58],
    high: 0.2,
    pitch: 1.28,
    up: 0.98,
    bob: 0.008,
    sway: 0.03,
    rock: 0.12,
    twist: 0.22,
    footWide: 0.17,
    footAt: -0.03,
    handWide: 0.2,
    handAt: 0.4,
    swing: 0,
    fits: 0.8,
    squats: true,
  },
  {
    id: 'drag',
    name: 'Dragging crawl',
    line: 'Two arms and one good leg',
    pace: 0.3,
    long: 0.42,
    duty: 0.66,
    lift: 0.07,
    feet: [0.5, 0],
    hands: [0, 0.5],
    high: 0.17,
    pitch: 1.3,
    up: 0.9,
    bob: 0.012,
    sway: 0.03,
    rock: 0.16,
    twist: 0.2,
    footWide: 0.14,
    footAt: -0.06,
    handWide: 0.18,
    handAt: 0.42,
    swing: 0,
    bad: 'trails',
    fits: 0.6,
    squats: true,
  },
] as const satisfies readonly Gait[];
export type GaitId = (typeof GAITS)[number]['id'];
export const gaitOf = (id: string): Gait => GAITS.find((g) => g.id === id) ?? GAITS[0];

/** The longest a foot stays on the floor (m), and the longest round there is, sprinting. */
const [REACH, ROUND] = [0.36, 2.3];

/** How far a round of its legs takes it at `speed`, and how much of it each foot is down: faster, its
 * steps are longer, and between them it is in the air. */
export function stepAt(g: Gait, speed: number): { long: number; duty: number } {
  const k = abs(speed) / g.pace;
  const long = min(ROUND, g.long * max(0.55, k ** 0.62));
  return { long, duty: min(g.duty, REACH / long) };
}

/** How far round its legs are after `dt` more seconds; turning on the spot is walking too. */
export const nextPhase = (g: Gait, phase: number, speed: number, turn: number, dt: number) =>
  wrap(phase + ((speed + abs(turn) * 0.14) / stepAt(g, speed).long) * dt);

/** What a robot that goes in fits makes of its speed at second `t`; it is the same on the whole. */
export function fitful(g: Gait, t: number, seed = 0): number {
  if (!g.fits) return 1;
  const beat = sin(t * 2.3 + seed) + 0.7 * sin(t * 1.31 + seed * 2.1) + 0.5 * sin(t * 5.1 + seed);
  return mix(1, 1.75 * ease(0.5 + beat * 0.75), g.fits);
}

/** One foot or hand on its way round: ahead of its own middle, over the floor, toes down, on the floor. */
function tread(u: number, reach: number, duty: number, lift: number) {
  if (u < duty) return { z: reach * (0.5 - u / duty), y: 0, tilt: 0, down: 1 };
  const s = (u - duty) / (1 - duty);
  return {
    z: reach * (ease(s) - 0.5),
    y: lift * sin(s * Math.PI) ** 0.8,
    tilt:
      0.75 * sin(min(1, s * 1.5) * Math.PI) -
      0.3 * ease((s - 0.6) / 0.4) * (1 - ease((s - 0.9) / 0.1)),
    down: 0,
  };
}

const side = (i: number) => (i ? -1 : 1);

/** On its way, `phase` round its steps at `speed`. */
export function walking(g: Gait, phase: number, speed: number): Pose {
  const { long, duty } = stepAt(g, speed);
  const reach = duty * long;
  const run = clamp((speed / g.pace - 1.4) / 3);
  const a = phase * TAU;
  // Over the foot that is down, highest between two steps; a hop and a gallop go up once a round.
  const once = !!g.hands && g.id === 'monkey' ? 1 : g.id === 'hop' ? 1 : 2;
  const mid = duty / 2;
  const up =
    once === 2 ? cos((phase - mid) * 2 * TAU) : -cos((phase - mid - (g.hands ? 0.25 : 0)) * TAU);
  const lean = cos((phase - mid) * TAU);
  const hips: P3 = [
    g.sway * lean,
    g.high + g.bob * (1 + 1.6 * run) * up + (g.bad === 'stiff' ? 0.02 * lean : 0),
    0,
  ];
  // A gallop folds and stretches its whole back.
  const fold = g.id === 'monkey' ? 0.14 * (1 + run) * sin(a) : 0;
  const pitch = g.pitch + (g.hands ? 0 : 0.3 * run) + fold;
  const body = {
    hips,
    pitch,
    yaw: g.twist * sin((phase - mid) * TAU) * (1 - 0.6 * run),
    roll: -g.rock * lean * (1 - 0.6 * run),
  };
  const feet = [0, 1].map((i): Tip => {
    const bad = i === 1 && g.bad;
    const s = tread(
      wrap(phase - g.feet[i]),
      bad === 'stiff' ? reach * 0.7 : reach,
      duty,
      bad === 'stiff' ? 0.018 : g.lift * (1 + run),
    );
    if (bad === 'trails')
      return {
        p: [-g.footWide * 0.7 + 0.02 * sin(a), BONES.sole * 0.8, g.footAt - 0.27 + 0.02 * cos(a)],
        tilt: 1.15,
        down: 1,
      };
    return {
      p: [
        side(i) * g.footWide * (bad ? 1.35 : 1),
        BONES.sole + s.y + (g.hands ? 0.008 : 0),
        g.footAt + s.z,
      ],
      tilt: s.tilt + (g.hands ? 0.35 : 0),
      down: s.down,
    };
  }) as [Tip, Tip];
  const hands = [0, 1].map((i): Tip => {
    if (g.hands) {
      const s = tread(wrap(phase - g.hands[i]), reach, duty, g.lift * (1 + run));
      return {
        p: [side(i) * g.handWide, BONES.palm + s.y, g.handAt + s.z],
        tilt: s.tilt,
        down: s.down,
      };
    }
    // Against the leg on its own side.
    const s = g.swing * sin((phase - mid + (i ? 0.5 : 0) + 0.25) * TAU + Math.PI);
    return hanging(body, i, g.held, s * (1 + 0.5 * run), 0.5 * run);
  }) as [Tip, Tip];
  return {
    ...body,
    nod: -pitch * g.up + 0.05 * cos(2 * a),
    look: -body.yaw * 0.8,
    cock: -body.roll * 0.7,
    hands,
    feet,
  };
}

/** An arm that carries nothing: `swing` radians ahead, its elbow `bent`. */
function hanging(
  body: Pick<Pose, 'hips' | 'pitch' | 'yaw' | 'roll'>,
  i: number,
  held: Gait['held'],
  swing: number,
  bent = 0,
): Tip {
  const s = side(i);
  const [x, y, z] = onBody(body, [s * BONES.shoulder[0], BONES.shoulder[1], 0]);
  if (held === 'chest')
    return {
      p: [x - s * 0.07, y - 0.05 + 0.02 * swing, z + 0.19 + 0.03 * swing],
      tilt: 0.7,
      down: 0,
    };
  const L = (held === 'low' ? 0.375 : 0.35) - 0.1 * bent;
  return {
    p: [
      x + s * 0.05,
      max(BONES.palm + 0.02, y - L * cos(swing)),
      z + L * sin(swing) + 0.03 + 0.1 * bent,
    ],
    tilt: 0,
    down: 0,
  };
}

/** What it does while it waits: now it looks about, now it scratches its head, now it reaches up to you. */
export const IDLES = ['look', 'scratch', 'peer', 'fidget'] as const;
export type Idle = (typeof IDLES)[number];
/** Each lasts so long (s), with a quiet moment before the next. */
export const IDLE = { every: 5.5, long: 3.4 };
export function idleNow(t: number, seed = 0): { kind: Idle; k: number; at: number } {
  const n = Math.floor((t + seed * 3.7) / IDLE.every);
  const at = t + seed * 3.7 - n * IDLE.every;
  const pick = abs(Math.floor(sin((n + 1) * 12.9898 + seed * 78.233) * 43758.5453)) % IDLES.length;
  return { kind: IDLES[pick], k: ease(at / 0.6) * ease((IDLE.long - at) / 0.6), at };
}

/** Standing, or squatting with its knuckles on the floor. */
export function waiting(g: Gait, t: number, seed = 0): Pose {
  const { kind, k, at } = idleNow(t, seed);
  const breath = sin(t * 1.9 + seed);
  const squat = !!g.squats;
  const trails = g.bad === 'trails';
  const pitch = squat ? 0.5 : g.pitch * 0.8;
  const body = {
    hips: [
      squat ? 0 : 0.012 * sin(t * 0.7 + seed),
      (squat ? 0.185 : g.high - 0.012) +
        0.004 * breath +
        (kind === 'peer' ? (squat ? 0.05 : 0.01) * k : 0),
      squat ? -0.06 : 0,
    ] as P3,
    pitch: pitch - (kind === 'peer' ? 0.2 * k : 0) + 0.012 * breath,
    yaw: kind === 'fidget' ? 0.12 * k * sin(at * 5) : 0,
    roll: g.bad === 'stiff' ? 0.07 : 0,
  };
  const feet = [0, 1].map((i): Tip => {
    const s = side(i);
    if (trails && i) return { p: [s * 0.1, BONES.sole, 0.16], tilt: -0.5, down: 1 };
    return squat
      ? { p: [s * 0.13, BONES.sole, 0.04], tilt: 0, down: 1 }
      : { p: [s * g.footWide, BONES.sole, g.footAt], tilt: 0, down: 1 };
  }) as [Tip, Tip];
  const hands = [0, 1].map((i): Tip => {
    const s = side(i);
    const rest: Tip = squat
      ? { p: [s * 0.075, BONES.palm, 0.2], tilt: 0, down: 1 }
      : hanging(body, i, g.held, 0.05 + 0.02 * breath);
    const [x, y, z] = onBody(body, [s * BONES.shoulder[0], BONES.shoulder[1], 0]);
    let to: P3 | null = null;
    if (kind === 'scratch' && i === 1)
      to = [x - 0.035, y + 0.17 + 0.012 * sin(at * 24), z + 0.02 + 0.018 * cos(at * 24)];
    if (kind === 'fidget') to = [x - s * 0.1, y - 0.1 + 0.014 * s * sin(at * 7), z + 0.2];
    if (kind === 'peer' && i === 0 && !squat) to = [x - 0.04, y + 0.12, z + 0.22];
    if (!to) return rest;
    return {
      p: rest.p.map((v, j) => mix(v, (to as P3)[j], k)) as P3,
      tilt: mix(rest.tilt, 0.9, k),
      down: rest.down * (1 - k),
    };
  }) as [Tip, Tip];
  return {
    ...body,
    nod: -body.pitch * g.up + (kind === 'fidget' ? 0.3 * k : 0) - (kind === 'peer' ? 0.16 * k : 0),
    look:
      0.12 * sin(t * 0.6 + seed) +
      (kind === 'look' ? 0.75 * k * sin((at / IDLE.long) * TAU) : 0) -
      body.yaw,
    cock: (kind === 'peer' ? 0.32 : kind === 'scratch' ? -0.24 : 0) * k - body.roll,
    hands,
    feet,
  };
}

const mixTip = (a: Tip, b: Tip, k: number): Tip => ({
  p: a.p.map((v, i) => mix(v, b.p[i], k)) as P3,
  tilt: mix(a.tilt, b.tilt, k),
  down: mix(a.down, b.down, k),
});

/** Between two poses: 0 the first, 1 the second. */
export function between(a: Pose, b: Pose, k: number): Pose {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const n = (key: 'pitch' | 'yaw' | 'roll' | 'nod' | 'look' | 'cock') => mix(a[key], b[key], k);
  return {
    hips: a.hips.map((v, i) => mix(v, b.hips[i], k)) as P3,
    pitch: n('pitch'),
    yaw: n('yaw'),
    roll: n('roll'),
    nod: n('nod'),
    look: n('look'),
    cock: n('cock'),
    hands: [mixTip(a.hands[0], b.hands[0], k), mixTip(a.hands[1], b.hands[1], k)],
    feet: [mixTip(a.feet[0], b.feet[0], k), mixTip(a.feet[1], b.feet[1], k)],
  };
}

/** The whole of it: `go` 0 waits, 1 is on its way. */
export const poseOf = (
  g: Gait,
  {
    phase,
    speed,
    go,
    t,
    seed = 0,
  }: { phase: number; speed: number; go: number; t: number; seed?: number },
): Pose => between(waiting(g, t, seed), walking(g, phase, speed), ease(go));

/** Where the knee or the elbow is, for a limb from `from` to `to` of these two lengths that bends
 * toward `pole`; and where its end really is, when `to` is out of its reach. */
export function bend(from: P3, to: P3, [a, b]: readonly [number, number], pole: P3) {
  const way = to.map((v, i) => v - from[i]) as P3;
  const far = Math.hypot(...way) || 1e-6;
  const d = clamp(far, abs(a - b) + 0.02, a + b - 0.002);
  const u = way.map((v) => v / far) as P3;
  const along = (a * a - b * b + d * d) / (2 * d);
  const out = Math.sqrt(max(0, a * a - along * along));
  const dot = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2];
  let q = pole.map((v, i) => v - dot * u[i]) as P3;
  const n = Math.hypot(...q);
  // A pole along the limb says nothing: any side will do.
  q = n > 1e-4 ? (q.map((v) => v / n) as P3) : [1, 0, 0];
  return {
    joint: from.map((v, i) => v + u[i] * along + q[i] * out) as P3,
    end: from.map((v, i) => v + u[i] * d) as P3,
  };
}
