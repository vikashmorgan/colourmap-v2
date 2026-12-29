/**
 * The fortune teller of the Rebel town (docs/specs/drive-towns.md, "The fortune teller"; asked
 * 2026-12-29: "a woman bohemian gipsy with crystal ball reading ur future", "she on one of the
 * villages"). Pure: where her tent stands, what she says, how a reading goes, and the pictures the
 * glass shows.
 */

import { ringAt, TELLER_TENT } from './rebel-plan';

/** Everything of hers is this much bigger than life, as everybody in town is. */
export const TELLER_SIZE = 1.72;

const { deg: DEG, rad: RAD } = TELLER_TENT;
const [X, Z] = ringAt(RAD, DEG);
/** The middle of her tent in the town's plan, and the way it opens (0 is +z, a quarter turn +x):
 * toward the middle of town, across the lane. */
export const TELLER = {
  x: X,
  z: Z,
  yaw: Math.atan2(-Math.cos((DEG * Math.PI) / 180), -Math.sin((DEG * Math.PI) / 180)),
};
/** The tent: how wide it is, how high its eaves and its top are, and half its opening (rad). */
export const TENT = { r: 4.9, eaves: 4.3, top: 7.7, open: 0.56 } as const;
/** Where she sits, back from the middle, and her glass over the table (m, in the tent). */
export const SEAT_Z = -2.1;
export const GLASS = {
  y: 0.872 * TELLER_SIZE,
  z: SEAT_Z + 0.56 * TELLER_SIZE,
  r: 0.112 * TELLER_SIZE,
} as const;
/** Where you sit down before her, and how near you have to be to be asked (m). */
const CHAIR_Z = 1.15;
export const ASKS = 2.6;

/** A place in her tent (x across, z toward the opening), in the town's plan. */
export function inTellerTent(x: number, z: number): [number, number] {
  const [c, s] = [Math.cos(TELLER.yaw), Math.sin(TELLER.yaw)];
  return [TELLER.x + x * c + z * s, TELLER.z - x * s + z * c];
}
/** The other way: where in her tent a place of the plan is. */
export function fromTellerTent(x: number, z: number): [number, number] {
  const [c, s] = [Math.cos(TELLER.yaw), Math.sin(TELLER.yaw)];
  const [dx, dz] = [x - TELLER.x, z - TELLER.z];
  return [dx * c - dz * s, dx * s + dz * c];
}
export const CHAIR = inTellerTent(0, CHAIR_Z);

/** Whether you stand near enough before her table to be asked in. */
export const beforeHer = (x: number, z: number) => Math.hypot(x - CHAIR[0], z - CHAIR[1]) < ASKS;

/** How high the camera may go over the ground at a place in the plan: under the cloth of the tent and
 * its scalloped edge while you are in it, or just before it. */
export function tellerRoof(x: number, z: number): number {
  const [a, b] = fromTellerTent(x, z);
  return Math.abs(a) < TENT.r && b > -TENT.r && b < TENT.r + 5 ? 2.7 : Number.POSITIVE_INFINITY;
}

/** How far behind you the camera may be there. Before her table it is at your eyes, so that nothing
 * stands between you and her. */
export function tellerBoom(x: number, z: number): number {
  const [a, b] = fromTellerTent(x, z);
  if (Math.abs(a) > TENT.r || b < -TENT.r || b > TENT.r) return Number.POSITIVE_INFINITY;
  return beforeHer(x, z) ? 2.2 : 3.4;
}

/** Where the camera goes from a place in the plan: between the curtains, never through one. */
export function betweenCurtains(x: number, z: number): [number, number] {
  const [a, b] = fromTellerTent(x, z);
  if (Math.abs(a) > TENT.r || b < 2.4 || b > TENT.r + 2.5) return [x, z];
  return inTellerTent(Math.max(-0.9, Math.min(0.9, a)), b);
}

/** What nobody walks through: her table with her behind it, and the tent's wall, as round posts. */
export function tellerPosts(): { x: number; z: number; r: number }[] {
  const at = (x: number, z: number, r: number) => {
    const [a, b] = inTellerTent(x, z);
    return { x: a, z: b, r };
  };
  const out = [at(0, SEAT_Z, 1.25), at(0, GLASS.z, 0.85)];
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const a = TENT.open + ((Math.PI * 2 - 2 * TENT.open) * i) / n;
    out.push(at(Math.sin(a) * TENT.r, Math.cos(a) * TENT.r, 0.55));
  }
  return out;
}

/* ── What she says ────────────────────────────────────────── */

export const VISIONS = ['sun', 'horn', 'ship', 'road', 'pulse', 'towers'] as const;
export type Vision = (typeof VISIONS)[number];

export interface Fortune {
  shows: Vision;
  /** Said one after the other. */
  says: readonly [string, string, string];
}

export const FORTUNES: readonly Fortune[] = [
  {
    shows: 'horn',
    says: [
      'I see a man with a horn.',
      'He broke everything he had, and he kept on playing.',
      'Go where the bad ones gather. They still hum his tune.',
    ],
  },
  {
    shows: 'horn',
    says: [
      'Listen. No, not to me.',
      'There is a saxophone on the wind tonight.',
      'You will hear it three times before you see who plays.',
    ],
  },
  {
    shows: 'ship',
    says: [
      'You came down in fire. Everybody here did, one way or another.',
      'You are looking for a way off this planet.',
      'When you find it, you will stand there a long time.',
    ],
  },
  {
    shows: 'road',
    says: [
      'A long road, and nobody on it.',
      'You think that is the sad part.',
      'It is the part you will miss.',
    ],
  },
  {
    shows: 'pulse',
    says: [
      'You are made of metal, and still something in there hurts.',
      'Good. The ones who feel nothing never ask me anything.',
      'Keep it. You will need it before the end.',
    ],
  },
  {
    shows: 'towers',
    says: [
      'Two towns. One heart between them, beating slow.',
      'Each will ask you to choose.',
      'Take your time. They have been wrong for years.',
    ],
  },
  {
    shows: 'sun',
    says: [
      'A sun, very low. It could be going up or down.',
      'The glass does not say which.',
      'That one, friend, is up to you.',
    ],
  },
  {
    shows: 'road',
    says: [
      'Somebody is walking behind you.',
      'Do not reach for your gun. It is only who you used to be.',
      'Let him catch up.',
    ],
  },
  {
    shows: 'ship',
    says: [
      'This glass was the eye of a great ship. It has seen where everybody ends.',
      'It has seen you too.',
      'You were laughing.',
    ],
  },
];

/** The next one to tell: never one of the last few told. `chance` is 0 to 1. */
export function nextFortune(told: readonly number[], chance: number): number {
  const lately = new Set(told.slice(-Math.floor(FORTUNES.length / 2)));
  const left = FORTUNES.map((_, i) => i).filter((i) => !lately.has(i));
  return left[Math.min(left.length - 1, Math.floor(chance * left.length))];
}

/* ── How a reading goes ───────────────────────────────────── */

/** Seconds: she looks into the glass, then says each line; the picture opens before the first. */
export const READING = { looks: 2.8, line: 4.6, opens: 1.2, ends: 2.4 } as const;
export const READING_LONG = READING.looks + 3 * READING.line + READING.ends;

const ease = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

export interface Moment {
  /** Which line is being said; none before the first. */
  line: number;
  /** How far the smoke has opened round the picture, 0 to 1. */
  clear: number;
  /** How far the camera has come in to her. */
  close: number;
  /** She looks up at you from the glass, 0 to 1. */
  looksUp: number;
  over: boolean;
}

/** `s` seconds into a reading. */
export function reading(s: number): Moment {
  const { looks, line, opens, ends } = READING;
  const n = Math.floor((s - looks) / line);
  const last = looks + 2 * line;
  const done = looks + 3 * line;
  return {
    line: s < looks ? -1 : Math.min(2, n),
    clear: ease(opens, looks + 0.6, s) * (1 - ease(last, last + 2, s)),
    close: ease(0, 2.2, s) * (1 - ease(done, done + ends, s)),
    // The last line is said to your face.
    looksUp: ease(last - 0.3, last + 0.7, s),
    over: s >= READING_LONG,
  };
}

/* ── The pictures in the glass ────────────────────────────── */

type Line = readonly (readonly [number, number])[];
const arc = (x: number, y: number, r: number, from: number, to: number, n = 18): Line =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r] as const;
  });

/** Each picture as lines in a square from −1 to 1, y up. */
export const DRAWN: Record<Vision, readonly Line[]> = {
  sun: [
    arc(0, -0.12, 0.34, 0, 180),
    [
      [-0.85, -0.12],
      [0.85, -0.12],
    ],
    [
      [-0.5, -0.32],
      [0.5, -0.32],
    ],
    [
      [-0.24, -0.5],
      [0.24, -0.5],
    ],
    ...[20, 55, 90, 125, 160].map((d): Line => {
      const a = (d * Math.PI) / 180;
      return [
        [Math.cos(a) * 0.48, -0.12 + Math.sin(a) * 0.48],
        [Math.cos(a) * 0.74, -0.12 + Math.sin(a) * 0.74],
      ];
    }),
  ],
  horn: [
    // The mouthpiece, the neck, down the body, round the bow, and up into the bell.
    [
      [-0.62, 0.5],
      [-0.46, 0.62],
      [-0.24, 0.62],
      [-0.14, 0.5],
      [0.0, -0.34],
    ],
    arc(0.2, -0.36, 0.2, 180, 360),
    [
      [0.4, -0.36],
      [0.44, -0.08],
      [0.66, 0.16],
    ],
    [
      [-0.02, 0.46],
      [0.15, -0.34],
      [0.2, -0.4],
      [0.26, -0.34],
      [0.22, 0.0],
      [0.24, 0.2],
    ],
    [
      [0.24, 0.2],
      [0.44, 0.24],
      [0.66, 0.16],
    ],
    arc(0.02, 0.2, 0.035, 0, 360, 8),
    arc(0.06, 0.04, 0.035, 0, 360, 8),
    arc(0.09, -0.12, 0.035, 0, 360, 8),
  ],
  ship: [
    [
      [0.62, 0.62],
      [0.2, 0.42],
      [-0.22, -0.02],
      [-0.02, -0.22],
      [0.42, 0.2],
      [0.62, 0.62],
    ],
    [
      [0.02, 0.24],
      [-0.34, 0.26],
      [-0.2, 0.02],
    ],
    [
      [0.24, 0.02],
      [0.26, -0.34],
      [0.02, -0.2],
    ],
    arc(0.28, 0.28, 0.09, 0, 360, 14),
    [
      [-0.22, -0.22],
      [-0.6, -0.6],
    ],
    [
      [-0.32, -0.1],
      [-0.6, -0.36],
    ],
    [
      [-0.1, -0.32],
      [-0.36, -0.6],
    ],
  ],
  road: [
    // The plain's edge, two flat mountains on it, a low moon, and the road going there.
    [
      [-0.9, 0.1],
      [0.9, 0.1],
    ],
    [
      [-0.8, 0.1],
      [-0.68, 0.42],
      [-0.4, 0.42],
      [-0.3, 0.1],
    ],
    [
      [0.4, 0.1],
      [0.47, 0.28],
      [0.68, 0.28],
      [0.76, 0.1],
    ],
    arc(0.14, 0.6, 0.12, 0, 360, 16),
    [
      [-0.62, -0.72],
      [-0.04, 0.1],
    ],
    [
      [0.62, -0.72],
      [0.04, 0.1],
    ],
    [
      [0, -0.7],
      [0, -0.46],
    ],
    [
      [0, -0.3],
      [0, -0.16],
    ],
  ],
  pulse: [
    [
      [0, -0.6],
      [-0.52, -0.02],
      [-0.58, 0.24],
      [-0.42, 0.46],
      [-0.2, 0.46],
      [0, 0.26],
      [0.2, 0.46],
      [0.42, 0.46],
      [0.58, 0.24],
      [0.52, -0.02],
      [0, -0.6],
    ],
    [
      [-0.86, 0.02],
      [-0.28, 0.02],
      [-0.16, 0.24],
      [0.0, -0.26],
      [0.12, 0.1],
      [0.2, 0.02],
      [0.86, 0.02],
    ],
  ],
  towers: [
    [
      [-0.66, -0.5],
      [-0.6, 0.34],
      [-0.44, 0.6],
      [-0.3, 0.34],
      [-0.24, -0.5],
    ],
    [
      [0.24, -0.5],
      [0.3, 0.2],
      [0.44, 0.44],
      [0.6, 0.2],
      [0.66, -0.5],
    ],
    [
      [-0.86, -0.5],
      [0.86, -0.5],
    ],
    arc(0, -0.04, 0.12, 0, 360, 14),
    [
      [-0.27, -0.04],
      [-0.12, -0.04],
    ],
    [
      [0.12, -0.04],
      [0.27, -0.04],
    ],
  ],
};

/** How many points wide each picture is. */
export const VISION_SIZE = 96;

/** All the pictures side by side: how near each point is to a line (255 on it, 0 from `reach` on). */
export function visionMap(reach = 0.22): Uint8Array<ArrayBuffer> {
  const n = VISION_SIZE;
  const wide = n * VISIONS.length;
  const out = new Uint8Array(wide * n);
  VISIONS.forEach((v, k) => {
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const [x, y] = [((i + 0.5) / n) * 2 - 1, ((j + 0.5) / n) * 2 - 1];
        let far = reach;
        for (const line of DRAWN[v])
          for (let q = 1; q < line.length; q++) {
            const [[ax, ay], [bx, by]] = [line[q - 1], line[q]];
            const [dx, dy] = [bx - ax, by - ay];
            const t = Math.min(
              1,
              Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)),
            );
            far = Math.min(far, Math.hypot(x - ax - dx * t, y - ay - dy * t));
          }
        out[j * wide + k * n + i] = Math.round(255 * (1 - far / reach));
      }
  });
  return out;
}
