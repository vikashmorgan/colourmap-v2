/**
 * Crocodile Jack's yoga on his roof, one morning (docs/specs/drive-jack-yoga.md): where everything
 * stands, what is said, and when he shakes and falls. Pure, no three.js. The roof's middle is 0,0,
 * the lake lies toward -z, and the water's level is 0.
 */

import type { Post } from './jack-lake';

const ease = (a: number, b: number, v: number) => {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

/** The roof: how far out it goes, and how high over the water it lies. */
export const ROOF = { r: 10.8, y: 6.4, rail: 1.35 } as const;

const toward = (x: number, z: number, to: [number, number]): Post => ({
  x,
  z,
  yaw: Math.atan2(to[0] - x, to[1] - z),
});
/** He looks along the lake, turned a little to you. */
export const YOGI: Post = { x: 0.7, z: -3, yaw: -Math.PI / 2 + 0.3 };
export const COACH = toward(-2.75, 0.35, [-0.2, -0.9]);
export const ROACH = toward(2.15, 2.5, [1.1, 9]);
/** His two men: the one with folded hands, and the one with the bottle. */
export const GUARDS: [Post, Post] = [toward(-4.35, -8.3, [-0.6, -2]), toward(4.7, -8.2, [1.2, -1])];
export const CART: Post = { x: -5.5, z: -5.2, yaw: 0.35 };
/** The crates with his money on them, where he falls. */
export const CASH: Post = { x: 5.9, z: -4.3, yaw: -0.3 };
export const MATS: (Post & { wide: number; long: number; colour: string })[] = [
  { ...YOGI, x: 0.9, wide: 3.5, long: 7.2, colour: '#3b4a22' },
  { ...COACH, yaw: COACH.yaw + 0.1, wide: 2.1, long: 3.3, colour: '#3f2438' },
  { ...ROACH, yaw: ROACH.yaw + Math.PI / 2 - 0.3, wide: 1.4, long: 2, colour: '#46243a' },
];
/** x, z, how high, which kind of plant. */
export const PLANTS: [number, number, number, 'broad' | 'spike' | 'lavender'][] = [
  [-4.4, 3.2, 1.9, 'broad'],
  [-6.3, -1.4, 1.7, 'spike'],
  [-8.2, -4.2, 2.2, 'broad'],
  [4.5, 1.9, 1.9, 'broad'],
  [7.4, -0.9, 1.7, 'spike'],
  [7.3, -6.7, 1.9, 'lavender'],
  [2.6, -9.5, 1.5, 'lavender'],
  [-1.9, -9.8, 1.3, 'spike'],
  [8.7, 3.4, 2, 'broad'],
  [-8.8, 4.2, 2.2, 'lavender'],
  [-4.6, 8.5, 2, 'broad'],
  [5.6, 8, 1.8, 'spike'],
];
/** Palms in tubs along the side the sun comes from, for their shade: x, z, how high. */
export const PALMS: [number, number, number][] = [
  [-6.6, -7.4, 7.6],
  [-9.2, -2.6, 8.6],
  [-8.9, 1.4, 7.4],
];
/** The way to the sun, still low. */
export const SUN: [number, number, number] = [-0.78, 0.5, -0.38];

/* ── The lesson ───────────────────────────────────────────── */

export const COACH_NAME = 'The coach';
export const JACK_NAME = 'Crocodile Jack';
export interface Said {
  who: string;
  text: string;
  /** Seconds into the lesson, and for how long. */
  at: number;
  long: number;
}
const talk: [string, string, number][] = [
  [COACH_NAME, 'Breathe in!', 2.6],
  [JACK_NAME, 'I am breathing.', 2.8],
  [COACH_NAME, 'You are counting! I can see your lips!', 3.6],
  [JACK_NAME, 'A crocodile can do both.', 3.2],
  [COACH_NAME, 'Higher! Nobody is coming to collect that foot!', 4],
  [JACK_NAME, 'Careful. I have fallen on better people than you.', 4.2],
  [COACH_NAME, 'Look at the cockroach! That is balance!', 3.8],
  [JACK_NAME, 'The cockroach does not own a lake.', 3.6],
  [COACH_NAME, 'And now let go of everything!', 3.2],
  [JACK_NAME, 'Not the money.', 2.6],
];
export const LESSON: Said[] = [];
let when = 3;
for (const [who, text, long] of talk) {
  LESSON.push({ who, text, at: when, long });
  when += long + 0.9;
}
/** When he goes over, how long he lies in his money, and when it all begins again (s). */
export const FALL = { at: when - 0.4, down: 0.95, lies: 3.4, up: 2.6 } as const;
export const LESSON_LONG = FALL.at + FALL.down + FALL.lies + FALL.up + 1.5;

export interface Moment {
  said: Said | null;
  /** 0 to 1: how much the coach shouts, how much Jack shakes, how far over he is. */
  cross: number;
  shake: number;
  fall: number;
  /** Seconds since his money went up in the air; below 0, it has not. */
  burst: number;
}

/** The lesson, `t` seconds in; it goes round and round. */
export function momentAt(t: number): Moment {
  const s = ((t % LESSON_LONG) + LESSON_LONG) % LESSON_LONG;
  const said = LESSON.find((l) => s >= l.at && s < l.at + l.long) ?? null;
  let cross = 0;
  let shake = 0;
  for (const l of LESSON) {
    if (l.who !== COACH_NAME) continue;
    cross = Math.max(
      cross,
      ease(l.at - 0.15, l.at + 0.2, s) * ease(l.at + l.long - 0.4, l.at + l.long - 1.1, s),
    );
    // It takes a moment to reach him.
    shake = Math.max(
      shake,
      ease(l.at + 0.6, l.at + 1.3, s) * ease(l.at + l.long + 1, l.at + l.long - 0.4, s),
    );
  }
  const hit = FALL.at + FALL.down;
  shake = Math.max(shake * 0.8, ease(FALL.at - 1.7, FALL.at, s) * (s < hit ? 1 : 0));
  const over = Math.max(0, Math.min(1, (s - FALL.at) / FALL.down));
  const fall =
    s < hit + FALL.lies ? over * over : ease(hit + FALL.lies + FALL.up, hit + FALL.lies, s);
  return { said, cross, shake: s > hit ? 0 : shake, fall, burst: s - hit + 0.12 };
}

/* ── The picture ──────────────────────────────────────────── */

export interface Look {
  /** What you look at, how far off you are, which way round it and how high (radians). */
  at: [number, number, number];
  far: number;
  round: number;
  up: number;
  fov: number;
}
/** The comic's own picture, as you first see it. */
export function firstLook(aspect: number): Look {
  return aspect < 1
    ? {
        at: [0.35, ROOF.y + 2.75, -2.6],
        far: 14.6,
        round: 0.03,
        up: 0.27,
        fov: aspect < 0.62 ? 62 : 51,
      }
    : { at: [0.4, ROOF.y + 1.95, -2.6], far: 13.2, round: 0.03, up: 0.3, fov: 43 };
}
/** How near and how far you may go (m), and how low and high. */
export const REACH = { near: 5.5, far: 19, low: 0.03, high: 1.15 } as const;
/** A picture that begins further off than that does not jump at your first touch. */
export function turned(l: Look, round: number, up: number, near = 1): Look {
  return {
    ...l,
    round: l.round + round,
    up: Math.max(REACH.low, Math.min(REACH.high, l.up + up)),
    far: Math.max(REACH.near, Math.min(Math.max(REACH.far, l.far), l.far * near)),
  };
}
export const eyeOf = (l: Look): [number, number, number] => [
  l.at[0] + Math.sin(l.round) * Math.cos(l.up) * l.far,
  l.at[1] + Math.sin(l.up) * l.far,
  l.at[2] + Math.cos(l.round) * Math.cos(l.up) * l.far,
];
