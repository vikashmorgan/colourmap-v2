/** The night at the Sump: who sits at which table, at the bar and behind it. */

import { BAR, SEAT, STAGE, STOOLS, TABLES } from '@/lib/art/jazz-cellar';
import { CAST, Company, type Guest, type Pose } from './folk';

const WHO: (keyof typeof CAST)[][] = [
  ['petrol', 'lady', 'cream'],
  ['redCoat', 'green'],
  ['hat', 'bulb'],
  ['sky', 'red'],
  ['soot', 'lady'],
  ['biker', 'cream'],
];
/** Hands on the table, elbows out; or one hand round the glass; or leaning back to hear better. */
const POSES: Pose[] = [
  {
    seat: 0.46,
    lean: 0.2,
    hands: [
      [0.12, 0.79, 0.42],
      [-0.16, 0.8, 0.44],
    ],
  },
  {
    seat: 0.46,
    lean: -0.12,
    hands: [
      [0.2, 0.62, 0.3],
      [-0.2, 0.8, 0.42],
    ],
    feet: [
      [0.2, 0.07, 0.55],
      [-0.12, 0.07, 0.45],
    ],
  },
  {
    seat: 0.46,
    lean: 0.28,
    twist: 0.2,
    hands: [
      [0.08, 0.79, 0.4],
      [-0.05, 1.1, 0.34],
    ],
    look: [0.1, 0, 0.12],
  },
];

export function cellarGuests(): Guest[] {
  const out: Guest[] = [];
  let n = 0;
  TABLES.forEach((t, i) => {
    t.seats.forEach((a, j) => {
      const [x, z] = [t.x + Math.sin(a) * SEAT, t.z + Math.cos(a) * SEAT];
      const yaw = a + Math.PI;
      // Everybody turns his head to the band.
      let to = Math.atan2(0 - x, STAGE.z + 1.5 - z) - yaw;
      to = Math.atan2(Math.sin(to), Math.cos(to));
      const pose = POSES[n++ % POSES.length];
      const twist = Math.max(-0.5, Math.min(0.5, to * 0.35));
      out.push({
        build: CAST[WHO[i][j]],
        at: [x, 0, z],
        yaw,
        pose: {
          ...pose,
          twist,
          look: [pose.look?.[0] ?? 0, Math.max(-1.1, Math.min(1.1, to)), pose.look?.[2] ?? 0],
        },
      });
    });
  });
  const front = BAR.x - BAR.deep / 2 - 0.5;
  const at = (
    i: number,
    build: keyof typeof CAST,
    pose: Partial<Pose>,
    yaw = Math.PI / 2,
  ): Guest => ({
    build: CAST[build],
    at: [front, 0, STOOLS[i]],
    yaw,
    pose: {
      seat: 0.78,
      feet: [
        [0.13, 0.36, 0.17],
        [-0.13, 0.36, 0.17],
      ],
      ...pose,
    },
  });
  out.push(
    at(1, 'ochre', {
      lean: 0.3,
      hands: [
        [0.24, 1.2, 0.5],
        [-0.12, 1.2, 0.5],
      ],
      look: [0.16, 0.2, 0],
    }),
    at(2, 'chrome', {
      lean: 0.22,
      hands: [
        [0.2, 1.2, 0.48],
        [-0.22, 1.2, 0.46],
      ],
      look: [0, 0.75, 0],
    }),
    at(4, 'hat', {
      lean: 0.36,
      hands: [
        [0.2, 1.2, 0.52],
        [-0.18, 1.2, 0.5],
      ],
      look: [0.3, 0, 0],
    }),
    at(
      6,
      'dome',
      {
        lean: 0.05,
        twist: 0.4,
        hands: [
          [0.1, 0.98, 0.2],
          [-0.28, 1.2, 0.42],
        ],
        look: [0, 1, 0],
      },
      Math.PI * 0.62,
    ),
    // Behind the bar, a cloth over his arm, polishing.
    {
      build: {
        ...CAST.red,
        coat: 'biker-gilet',
        head: 'block',
        eyes: 'straight',
        main: '#cfc4ac',
        cloth: 'striped',
      },
      at: [BAR.x + 1.0, 0, -1.9],
      yaw: -Math.PI / 2,
      pose: {
        seat: null,
        lean: 0.06,
        hands: [
          [0.12, 1.24, 0.34],
          [-0.08, 1.3, 0.36],
        ],
        look: [0.12, 0.35, 0],
      },
    },
  );
  return out;
}

/** Who is there when the machine can carry fewer: some at every side of the room, and the barman. */
const FEWER = { most: [0, 1, 3, 5, 7, 8, 9, 11, 13, 14, 16, 17], few: [4, 6, 9, 14, 17] };

export const cellarFolk = (
  env: ConstructorParameters<typeof Company>[1],
  fine = true,
  here: 'all' | keyof typeof FEWER = 'all',
) => {
  const all = cellarGuests();
  return new Company(here === 'all' ? all : FEWER[here].map((i) => all[i]), env, fine);
};
