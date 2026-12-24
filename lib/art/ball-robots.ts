/**
 * The ball robots (asked 2026-12-24: "robots that are like a big ball with like robot legs that are
 * … like curvy robot legs, like tubes and arms that go up", in "this new golden chrome worn
 * tones"). Each is one big plated ball on curvy tube legs, with tube arms rising over it. Pure
 * data and motion, so it can be tested without a renderer; meshes: components/space/ball-robot.ts.
 */

/** The worn sand-copper metals, light to dark: one warm family, no other hue on a robot. */
export const WORN_COPPER = {
  cream: '#ead2a8',
  sand: '#d3b084',
  gold: '#d8ae6a',
  copper: '#bd8559',
  rust: '#85543a',
  umber: '#3b271b',
} as const;

export type WornTone = keyof typeof WORN_COPPER;
export type BallEye = 'visor' | 'round' | 'twin' | 'slits';
export type BallHand = 'claw' | 'fist' | 'cannon' | 'lamp';

export interface BallRobotSpec {
  id: string;
  name: string;
  /** Radius of the ball (m); every other size follows from it. */
  ball: number;
  /** Height of the ball's centre above the ground, in ball radii. */
  stand: number;
  legs: 2 | 3 | 4;
  /** Thickness of a leg, in ball radii. */
  legR: number;
  /** How far the feet stand from the middle, in ball radii. */
  spread: number;
  /** How far the knees bow outward, in ball radii. */
  bow: number;
  /** Thickness of an arm, and how high the hands rise above the ball's centre, in ball radii. */
  armR: number;
  reach: number;
  hand: BallHand;
  eye: BallEye;
  /** The plates' tones; the first covers most of the ball. */
  tones: readonly [WornTone, WornTone, WornTone];
  seed: number;
}

export const BALL_ROBOTS: readonly BallRobotSpec[] = [
  {
    id: 'dune',
    name: 'Dune',
    ball: 0.8,
    stand: 1.95,
    legs: 2,
    legR: 0.17,
    spread: 0.95,
    bow: 0.8,
    armR: 0.12,
    reach: 1.75,
    hand: 'claw',
    eye: 'visor',
    tones: ['gold', 'cream', 'copper'],
    seed: 3,
  },
  {
    id: 'boulder',
    name: 'Boulder',
    ball: 1.2,
    stand: 1.62,
    legs: 2,
    legR: 0.25,
    spread: 1.05,
    bow: 0.6,
    armR: 0.19,
    reach: 1.45,
    hand: 'fist',
    eye: 'slits',
    tones: ['copper', 'sand', 'rust'],
    seed: 11,
  },
  {
    id: 'strider',
    name: 'Strider',
    ball: 0.62,
    stand: 3.1,
    legs: 4,
    legR: 0.13,
    spread: 1.75,
    bow: 1.5,
    armR: 0.1,
    reach: 1.7,
    hand: 'claw',
    eye: 'round',
    tones: ['sand', 'gold', 'rust'],
    seed: 23,
  },
  {
    id: 'mortar',
    name: 'Mortar',
    ball: 0.92,
    stand: 1.75,
    legs: 3,
    legR: 0.18,
    spread: 1.15,
    bow: 0.95,
    armR: 0.15,
    reach: 1.35,
    hand: 'cannon',
    eye: 'round',
    tones: ['cream', 'gold', 'copper'],
    seed: 31,
  },
  {
    id: 'pip',
    name: 'Pip',
    ball: 0.42,
    stand: 1.8,
    legs: 2,
    legR: 0.17,
    spread: 0.62,
    bow: 0.7,
    armR: 0.1,
    reach: 1.85,
    hand: 'lamp',
    eye: 'twin',
    tones: ['gold', 'copper', 'cream'],
    seed: 47,
  },
];

export type P3 = [number, number, number];

/** Where each limb leaves the ball, as an angle round it (0 is the front, π/2 its left). */
export function legAngles(legs: 2 | 3 | 4): number[] {
  if (legs === 2) return [Math.PI / 2, -Math.PI / 2];
  // Three: two in front and one behind, so it stands like a tripod.
  if (legs === 3) return [Math.PI * 0.32, -Math.PI * 0.32, Math.PI];
  return [0.25, 0.75, 1.25, 1.75].map((q) => q * Math.PI);
}

export interface BallPose {
  /** The ball's centre above the ground, its forward tip and its sideways roll. */
  y: number;
  pitch: number;
  roll: number;
  /** Each foot's place on the ground, in the robot's frame (z forward). */
  feet: P3[];
  /** Each hand's place relative to the ball's centre: left, then right. */
  hands: [P3, P3];
}

/** How fast it steps (rad/s): big ones slower than small ones, as heavy things do. */
export const stepRate = (ball: number) => 5.2 / Math.sqrt(ball / 0.8);

/**
 * The pose at time t: walk 0 stands (the ball breathes on its springy legs), 1 walks. A foot on
 * the ground slides straight back, then lifts and swings forward; opposite legs take turns.
 */
export function ballPose(s: BallRobotSpec, t: number, walk: number): BallPose {
  const w = Math.max(0, Math.min(1, walk));
  const R = s.ball;
  const p = t * stepRate(R);
  const stride = 0.5 * R * w;
  const feet = legAngles(s.legs).map((a, i): P3 => {
    const phase = (((p / (2 * Math.PI) + i / (s.legs === 3 ? 3 : 2)) % 1) + 1) % 1;
    const planted = phase < 0.6;
    const k = planted ? phase / 0.6 : (phase - 0.6) / 0.4;
    const z = planted ? 1 - 2 * k : -Math.cos(k * Math.PI);
    const lift = planted ? 0 : Math.sin(k * Math.PI) * 0.42 * R * w;
    return [Math.sin(a) * s.spread * R, lift, Math.cos(a) * s.spread * R + z * stride];
  });
  const breath = 0.025 * R * Math.sin(t * 1.5);
  const y = s.stand * R + breath * (1 - w) + 0.06 * R * w * Math.cos(2 * p);
  const hand = (side: 1 | -1): P3 => [
    side * R * (1.28 + 0.05 * Math.sin(t * 1.1 + side)),
    R * (s.reach + 0.05 * Math.sin(t * 1.5 + side * 0.8)),
    R * (0.22 + 0.18 * w * Math.sin(p) * side),
  ];
  return {
    y,
    pitch: 0.07 * w + 0.015 * Math.sin(t * 0.9),
    roll: 0.05 * w * Math.sin(p),
    feet,
    hands: [hand(1), hand(-1)],
  };
}

/** A point on the cubic curve a limb follows. */
export function limbPoint(a: P3, b: P3, c: P3, d: P3, k: number): P3 {
  const m = 1 - k;
  const w = [m * m * m, 3 * m * m * k, 3 * m * k * k, k * k * k];
  return [0, 1, 2].map((i) => a[i] * w[0] + b[i] * w[1] + c[i] * w[2] + d[i] * w[3]) as P3;
}
