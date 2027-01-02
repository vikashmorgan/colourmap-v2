/**
 * The slow dances of the blue aliens (docs/specs/drive-blue-aliens.md, "Slow dances"). Asked 2027-01-02:
 * "slow creative dances. Abstract liquid feeling", "alien slow dancing doing waves w their arms".
 *
 * Every dance is a wave that runs along a body: each joint does what the one before it did, a little
 * later, and the hand comes last. Pure, and told in directions instead of places, so that a body of any
 * size can do it: components/aliens/dancing.ts lays it on the bones.
 *
 * x is to his left, y up, z ahead. An arm's directions are in the space of his chest.
 */

export type V3 = [x: number, y: number, z: number];

export interface FlowArm {
  /** Which way the upper arm, the forearm and the fingers point, each of length 1. */
  upper: V3;
  fore: V3;
  hand: V3;
  /** Which way the palm looks. */
  palm: V3;
  /** What it was made of (`arm`), so that two dances can be blended joint by joint. */
  told: readonly [upper: Part, fore: Part, hand: Part, roll: number];
}
export interface Flow {
  /** How far his hips are to his left, down, and ahead (m, at 1.8 m tall). */
  hips: V3;
  /** Pitch, yaw, roll: his hips, his chest on them, his head on that. */
  turn: V3;
  chest: V3;
  head: V3;
  arms: [FlowArm, FlowArm];
  /** His heels: left and right, to the side, up, ahead (m). */
  feet: [V3, V3];
}

const { sin, cos, max, min, PI } = Math;
const TAU = PI * 2;
type Side = 1 | -1;
/** Which way a part of an arm points: over the level of the shoulder, and ahead (radians). */
type Part = readonly [high: number, ahead: number];

const unit = ([x, y, z]: V3): V3 => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** `high` over the level of the shoulder, `ahead` from straight out to the side (radians). */
const out = (s: Side, high: number, ahead: number): V3 => [
  s * cos(high) * cos(ahead),
  sin(high),
  cos(high) * sin(ahead),
];

/** Further than this no joint goes: the elbow, and the wrist (radians). */
export const BENDS = { elbow: 2.2, wrist: 1.15 };
/** `to`, or as near to it as a joint after `from` can bend. */
function within(from: V3, to: V3, most: number): V3 {
  const c = max(-1, min(1, dot(from, to)));
  const a = Math.acos(c);
  if (a <= most) return to;
  const side = unit([to[0] - from[0] * c, to[1] - from[1] * c, to[2] - from[2] * c]);
  return unit(from.map((v, i) => v * cos(most) + side[i] * sin(most)) as V3);
}

/** An arm told as how high and how far ahead each of its three parts points. `roll` turns the palm from
 * the floor (0) to what is ahead (a quarter turn) and the sky (a half). */
function arm(s: Side, upper: Part, fore: Part, hand: Part, roll = 0): FlowArm {
  const u = out(s, ...upper);
  const f = within(u, out(s, ...fore), BENDS.elbow);
  const h = within(f, out(s, ...hand), BENDS.wrist);
  const [high, ahead] = hand;
  // Under the hand, and ahead of it, whatever way it points.
  const under = out(s, high - PI / 2, ahead);
  const front: V3 = [-s * sin(ahead), 0, cos(ahead)];
  const n = under.map((v, i) => v * cos(roll) + front[i] * sin(roll)) as V3;
  const k = dot(n, h);
  return {
    upper: u,
    fore: f,
    hand: h,
    palm: unit([n[0] - k * h[0], n[1] - k * h[1], n[2] - k * h[2]]),
    told: [upper, fore, hand, roll],
  };
}

/** He stands on both feet, one a little ahead. */
const FEET: [V3, V3] = [
  [0.17, 0, 0.05],
  [-0.17, 0, -0.04],
];

/* ── The dances ───────────────────────────────────────────── */

/** One wave from the fingers of one hand, through the shoulders, out at the other. */
function wave(t: number): Flow {
  const w = (TAU * t) / 4.6;
  // How far along the body each joint is, from the left fingers to the right ones.
  const at = (k: number) => sin(w - k * 0.72);
  const side = (s: Side) => {
    const [u, f, h] = s > 0 ? [2, 1, 0] : [4, 5, 6];
    return arm(
      s,
      [0.02 + 0.42 * at(u), 0.22],
      [0.06 + 0.66 * at(f), 0.38 + 0.12 * at(f + 1)],
      [0.05 + 0.95 * at(h), 0.42],
    );
  };
  return {
    hips: [0.05 * at(4.4), 0.035 + 0.02 * at(3), 0],
    turn: [0, 0.1 * at(4), -0.05 * at(4.4)],
    chest: [0.03 * at(1), 0.1 * at(3), 0.17 * at(3)],
    head: [0.05 * at(2), 0.3 * at(4.6), -0.16 * at(3.8)],
    arms: [side(1), side(-1)],
    feet: FEET,
  };
}

/** Both arms rise and sink like water drawn by a moon; the hands trail behind them. */
function tide(t: number): Flow {
  const w = (TAU * t) / 6.4;
  const at = (late: number) => sin(w - late);
  const side = (s: Side) => {
    // One arm is a little after the other, as two waves never are quite one.
    const own = s > 0 ? 0 : 0.35;
    return arm(
      s,
      [0.02 + 0.78 * at(own), 0.35 - 0.15 * at(own)],
      [0.06 + 0.98 * at(own + 0.6), 0.55],
      [0.02 + 1.2 * at(own + 1.25), 0.6],
    );
  };
  return {
    hips: [0.03 * sin(w / 2), 0.07 - 0.055 * at(-0.3), 0],
    turn: [0.03 * at(0.4), 0.08 * sin(w / 2), 0],
    chest: [0.04 - 0.13 * at(0.5), 0.05 * sin(w / 2), 0.05 * sin(w / 2)],
    head: [-0.04 - 0.2 * at(1), 0.1 * sin(w / 2), -0.06 * sin(w / 2)],
    arms: [side(1), side(-1)],
    feet: FEET,
  };
}

/** Rooted to the floor, arms overhead, the whole of him moved by a current like weed in the sea. */
function seaweed(t: number): Flow {
  const w = (TAU * t) / 5.6;
  // From his knees up to his fingers, each later than what carries it.
  const at = (k: number) => sin(w - k * 0.55);
  const side = (s: Side) =>
    arm(
      s,
      [0.86 - s * 0.3 * at(3) + 0.06 * at(1), 0.42],
      [1.38 - s * 0.5 * at(4.1), 0.34],
      [1.42 - s * 0.85 * at(5.4), 0.3],
      0.6,
    );
  return {
    hips: [0.085 * at(0), 0.045, 0.02 * cos(w * 0.5)],
    turn: [0, 0.1 * at(1), 0.06 * at(0.3)],
    chest: [-0.04, 0.16 * sin(w * 0.5), -0.24 * at(1.6)],
    head: [-0.14, 0.12 * sin(w * 0.5), -0.2 * at(2.6)],
    arms: [side(1), side(-1)],
    feet: FEET,
  };
}

/** His hands go round something the size of a small moon that nobody else can see. */
function orbit(t: number): Flow {
  const w = (TAU * t) / 7.2;
  const side = (s: Side) => {
    const a = w + (s > 0 ? 0 : PI);
    const [c, n] = [cos(a), sin(a)];
    const late = sin(a - 0.7);
    return arm(
      s,
      [-0.42 + 0.42 * n, 0.78 - 0.22 * c],
      [0.02 + 0.62 * late, 1.75 + 0.42 * c],
      [0.05 + 0.72 * sin(a - 1.2), 2.05 + 0.35 * cos(a - 0.7)],
      // The palm stays on the ball: on top of it it looks down, under it up.
      PI / 2 - (PI / 2) * 0.95 * n,
    );
  };
  return {
    hips: [0.06 * sin(w), 0.065 + 0.025 * cos(w * 2), 0],
    turn: [0.02, 0.16 * sin(w - 0.4), 0.03 * sin(w)],
    chest: [0.07, 0.2 * sin(w - 0.9), -0.07 * sin(w)],
    head: [0.16 + 0.07 * cos(w * 2), 0.1 * sin(w - 1.3), 0.14 * sin(w - 1.3)],
    arms: [side(1), side(-1)],
    feet: FEET,
  };
}

/** From his heart up over his head, open, and down on both sides as if it snowed. */
function bloom(t: number): Flow {
  const w = (TAU * t) / 9;
  const u = (v: number) => ((v % TAU) + TAU) % TAU;
  // Through these, one after the other, and round again: at the heart, over the head, wide, low.
  const through = (a: number, line: readonly Part[]): Part => {
    const k = (u(a) / TAU) * line.length;
    const i = Math.floor(k) % line.length;
    const f = k - Math.floor(k);
    const get = (j: number) => line[(j + line.length) % line.length];
    const [p, q, r, v] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
    return [0, 1].map((x) => {
      const b = -p[x] + 3 * q[x] - 3 * r[x] + v[x];
      const c = 3 * p[x] - 6 * q[x] + 3 * r[x];
      const d = -3 * p[x] + 3 * r[x];
      return (b * f ** 3 + c * f * f + d * f + p[x] + 4 * q[x] + r[x]) / 6;
    }) as unknown as Part;
  };
  const side = (s: Side) => {
    const own = s > 0 ? 0 : 0.16;
    return arm(
      s,
      through(w - own, [
        [-0.75, 0.9],
        [0.75, 0.75],
        [0.95, 0.3],
        [-0.55, 0.3],
      ]),
      through(w - own - 0.35, [
        [0.45, 2.25],
        [1.45, 1.1],
        [0.55, 0.2],
        [-0.85, 0.75],
      ]),
      through(w - own - 0.8, [
        [1.1, 2.2],
        [1.5, 1.1],
        [0.15, 0.15],
        [-0.7, 0.9],
      ]),
      0.5 + 0.5 * sin(w - own - 0.8),
    );
  };
  const open = sin(w - 1.1);
  return {
    hips: [0.03 * sin(w / 2), 0.07 - 0.06 * open, 0],
    turn: [0, 0.12 * sin(w / 2), 0],
    chest: [0.03 - 0.14 * open, 0.06 * sin(w / 2), 0.04 * sin(w / 2)],
    head: [-0.02 - 0.24 * sin(w - 1.4), 0.08 * sin(w / 2), 0.06 * sin(w / 2)],
    arms: [side(1), side(-1)],
    feet: FEET,
  };
}

/** One hand draws an eight lying on its side, the other follows it, and his back turns with them. */
function river(t: number): Flow {
  const w = (TAU * t) / 6.8;
  const side = (s: Side) => {
    const a = w - (s > 0 ? 0 : 0.9);
    // Both arms go the same way: what is away from him for one is across him for the other.
    const way = (late: number) => s * sin(a - late);
    return arm(
      s,
      [-0.2 + 0.28 * sin(2 * a), 0.68 - 0.4 * way(0)],
      [-0.02 + 0.4 * sin(2 * a - 0.8), 1.05 - 0.55 * way(0.5)],
      [0.05 + 0.72 * sin(2 * a - 1.6), 1.1 - 0.85 * way(1)],
      0.35 - 0.35 * way(1),
    );
  };
  return {
    hips: [0.075 * sin(w - 0.5), 0.05 + 0.02 * cos(2 * w), 0],
    turn: [0, 0.2 * sin(w - 0.3), 0.04 * sin(w - 0.5)],
    chest: [0.03, 0.26 * sin(w - 0.7), -0.1 * sin(w - 0.8)],
    head: [0.03 * sin(2 * w), 0.3 * sin(w - 1), 0.1 * sin(w - 1.2)],
    arms: [side(1), side(-1)],
    feet: FEET,
  };
}

/** His hips draw an eight; each arm is a snake, and one climbs while the other dives. */
function snake(t: number): Flow {
  const w = (TAU * t) / 6;
  const side = (s: Side) => {
    const climb = 0.55 * sin(w * 0.4) * s;
    const at = (k: number) => sin(w - k * 1.15 + (s > 0 ? 0 : 1.6));
    return arm(
      s,
      [0.02 + climb + 0.3 * at(0), 0.4 + 0.15 * at(-0.8)],
      [0.1 + 0.8 * climb + 0.72 * at(1), 0.65 + 0.45 * at(0.2)],
      [0.1 + 0.6 * climb + 1.05 * at(2), 0.7 + 0.5 * at(1.2)],
      0.4 * at(1.5),
    );
  };
  return {
    hips: [0.09 * sin(w), 0.065 + 0.03 * sin(2 * w), 0.03 * cos(w)],
    turn: [0, 0.3 * sin(w - 0.8), 0.07 * sin(w)],
    chest: [0.03, -0.14 * sin(w - 0.8), -0.2 * sin(w - 1)],
    head: [0.04, 0.1 * sin(w - 1.6), 0.17 * sin(w - 2.4)],
    arms: [side(1), side(-1)],
    feet: FEET,
  };
}

export const DANCES = { wave, tide, seaweed, orbit, bloom, river, snake } as const;
export type AlienDance = keyof typeof DANCES;
export const ALIEN_DANCES = Object.keys(DANCES) as AlienDance[];

/* ── One after the other ──────────────────────────────────── */

const mix = (a: V3, b: V3, k: number): V3 => a.map((v, i) => v + (b[i] - v) * k) as V3;
/** `k` of the way from one to the other. */
export function flowBetween(a: Flow, b: Flow, k: number): Flow {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const part = (p: Part, q: Part): Part => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  const arms = a.arms.map(({ told: p }, i) => {
    const q = b.arms[i].told;
    const roll = p[3] + (q[3] - p[3]) * k;
    return arm(i ? -1 : 1, part(p[0], q[0]), part(p[1], q[1]), part(p[2], q[2]), roll);
  }) as [FlowArm, FlowArm];
  return {
    hips: mix(a.hips, b.hips, k),
    turn: mix(a.turn, b.turn, k),
    chest: mix(a.chest, b.chest, k),
    head: mix(a.head, b.head, k),
    arms,
    feet: [mix(a.feet[0], b.feet[0], k), mix(a.feet[1], b.feet[1], k)],
  };
}

/** How long each dance lasts, and how long it takes to become the next one (s). */
export const TURNS = { each: 18, into: 4 };
const ease = (u: number) => u * u * u * (u * (6 * u - 15) + 10);

/** Who dances on and on: one dance flows into the next. `late` (s) keeps two of them out of step;
 * `order`: only these, in this order. */
export function alienDance(t: number, late = 0, order: readonly AlienDance[] = ALIEN_DANCES): Flow {
  const s = max(0, t + late);
  // The current is never quite even: now it carries him, now it nearly stands still.
  const own = s + 0.5 * sin(s * 0.41 + late);
  const nr = Math.floor(s / TURNS.each);
  const one = (i: number) => DANCES[order[i % order.length]](own);
  const into = s - nr * TURNS.each - (TURNS.each - TURNS.into);
  return into <= 0 ? one(nr) : flowBetween(one(nr), one(nr + 1), ease(into / TURNS.into));
}
