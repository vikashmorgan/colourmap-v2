/** Who lives in the launch station: those who still work on the way to Saturn, and the cosmonauts who never left
 * (docs/specs/drive-communist-insides.md). */

import * as THREE from 'three';
import type { Pose } from '@/components/jazz/folk';
import { ball, box, lathe } from '@/components/jazz/furniture';
import { Kit, place, type Stuff, skin, tube } from '@/components/lake/kit';
import type { RobotChoice } from '@/components/mothership/rebel-robot';
import { CHESS, DESK, sand, WALK } from '@/lib/art/communist-insides';
import {
  Crew,
  crowd,
  type Man,
  noting,
  OPERATORS,
  PLAYERS,
  paint,
  pointing,
  SALUTE,
  SCIENTISTS,
  WORKERS,
} from './crew';
import { type Many, type P3, PAINT, starPlate } from './room';

const { iron, plank, wood, cream, oxblood, red } = PAINT;

/** The three of the thread "Russian army clothes": glass over the head, a box of dials on the chest. */
const suit = (
  head: [string, string, string],
  tone: ReturnType<typeof paint>,
  cloth: string,
  dye?: object,
) =>
  ({
    head: { skull: head[0], face: head[1], ears: head[2], tone, neck: 'bellows', covered: true },
    army: { kind: 'cosmonaut', ...(dye && { dye }) },
    cut: 'space',
    cloth,
    discs: false,
    dome: true,
    pack: 'air',
    star: 'back',
  }) as unknown as RobotChoice;
const BONE = { base: '#a39d80', worn: '#d8d0ae', deep: '#4a4433', folds: 1 };
export const COSMONAUTS: RobotChoice[] = [
  suit(['block', 'lone', 'dome'], paint('#c8b894', '#8a3a26'), 'signal'),
  suit(['bell', 'glass', 'pebble'], paint('#7a3328', '#3c2b24'), 'canvas', BONE),
  suit(['crate', 'lone', 'cushion'], paint('#a5772c', '#4a3a2c'), 'signal'),
];

const on = (x: number, z: number): P3 => [x, Math.max(0, sand(x, z)), z];
/** The yaw to look from one place at another. */
const toward = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z);

/** The board on its crate, the game half played. */
function chess(k: Kit) {
  const { x, z, turn, high } = CHESS;
  const at = place(x, 0, z, turn);
  const add = (g: THREE.BufferGeometry, s: Stuff, px: number, py: number, pz: number) =>
    k.add(g, s, at.clone().multiply(place(px, py, pz)));
  add(box(0.72, high - 0.03, 0.66), plank, 0, (high - 0.03) / 2, 0);
  for (const y of [0.07, 0.3, 0.53]) add(box(0.76, 0.06, 0.7), wood, 0, y, 0);
  add(starPlate(0.13, 0.006, 0.002), red, 0, 0.42, 0.352);
  add(box(0.6, 0.035, 0.6), wood, 0, high, 0);
  const cell = 0.068;
  for (let i = 0; i < 64; i++) {
    const [c, r] = [i % 8, Math.floor(i / 8)];
    add(
      box(cell, 0.006, cell),
      (c + r) % 2 ? cream : oxblood,
      (c - 3.5) * cell,
      high + 0.019,
      (r - 3.5) * cell,
    );
  }
  // Pawns, and the others by their height.
  const man = (tall: number, side: Stuff, c: number, r: number) => {
    const [px, pz] = [(c - 3.5) * cell, (r - 3.5) * cell];
    add(
      lathe(
        [
          [0, 0],
          [0.024, 0],
          [0.025, 0.008],
          [0.013, 0.02],
          [0.009, tall * 0.62],
          [0.018, tall * 0.66],
          [0.008, tall * 0.7],
          [0.008, tall * 0.72],
        ],
        16,
      ),
      side,
      px,
      high + 0.022,
      pz,
    );
    add(ball(tall > 0.12 ? 0.018 : 0.015, 14), side, px, high + 0.022 + tall * 0.82, pz);
    if (tall > 0.12) add(box(0.007, 0.026, 0.007), side, px, high + 0.03 + tall, pz);
  };
  const [light, dark] = [
    { ...cream, rough: 0.4 },
    { ...red, rough: 0.3 },
  ];
  for (const [c, r, t] of [
    [0, 1, 0.08],
    [1, 2, 0.08],
    [2, 1, 0.08],
    [3, 3, 0.08],
    [5, 1, 0.08],
    [0, 0, 0.1],
    [2, 0, 0.12],
    [2, 4, 0.11],
    [1, 5, 0.12],
  ])
    man(t, light, r, c);
  for (const [c, r, t] of [
    [7, 1, 0.08],
    [6, 2, 0.08],
    [6, 4, 0.08],
    [4, 4, 0.08],
    [7, 6, 0.08],
    [7, 0, 0.1],
    [7, 3, 0.14],
    [5, 5, 0.11],
    [6, 7, 0.1],
  ])
    man(t, dark, r, c);
  // Those that have been taken stand in the sand of the crate's edge.
  for (let i = 0; i < 4; i++)
    add(ball(0.016, 12), i % 2 ? light : dark, 0.33, high + 0.012, -0.2 + i * 0.05);
  // What they sit on, and the stools of the radar row.
  for (const s of [-1, 1]) {
    add(box(0.5, 0.46, 0.5), plank, s * (CHESS.off + 0.1), 0.23, 0);
    for (const y of [0.06, 0.4]) add(box(0.54, 0.06, 0.54), wood, s * (CHESS.off + 0.1), y, 0);
  }
  for (const a of DESK.a) {
    const [sx, sz] = [Math.sin(a) * SEAT, Math.cos(a) * SEAT];
    k.add(tube(0.21, 0.21, 0.06, 28), oxblood, place(sx, 0.45, sz));
    k.add(tube(0.035, 0.035, 0.42, 14), iron, place(sx, 0.22, sz));
    k.add(tube(0.2, 0.22, 0.03, 28), iron, place(sx, 0.02, sz));
  }
}

/** How far out the operators sit. */
const SEAT = DESK.r - 1.32;

export function pitMen(): Man[] {
  const up = 3.55;
  const walker = (a: number, d: number): P3 => [Math.sin(a) * d, WALK.y, Math.cos(a) * d];
  // At the radars, each under his own two: both hands on the keys; one to his ear; a dial; notes.
  const work: Pose['hands'][] = [
    [
      [0.2, 1.02, 0.52],
      [-0.2, 1.02, 0.52],
    ],
    [
      [0.22, 1.02, 0.5],
      [-0.25, 1.38, 0.06],
    ],
    [
      [0.16, 1.0, 0.46],
      [-0.24, 1.24, 0.6],
    ],
    [
      [0.25, 1.38, 0.06],
      [-0.16, 1.02, 0.5],
    ],
  ];
  const radio = DESK.a.map(
    (a, i): Man => ({
      choice: OPERATORS[i],
      who: 'few',
      at: [Math.sin(a) * SEAT, 0, Math.cos(a) * SEAT],
      yaw: a,
      pose: {
        seat: 0.48,
        lean: 0.16,
        hands: work[i],
        look: [-0.08 - 0.05 * (i % 2), 0.12 * ((i % 3) - 1), 0],
      },
    }),
  );
  const { x, z, turn, off } = CHESS;
  const player = (s: 1 | -1): Pick<Man, 'at' | 'yaw'> => ({
    at: [x + s * off * Math.cos(turn), 0, z - s * off * Math.sin(turn)],
    yaw: turn - s * (Math.PI / 2),
  });
  return [
    ...radio,
    // Two who know, at the hologram: one points into the rings, one writes it down.
    {
      choice: SCIENTISTS[0],
      who: 'few',
      at: [2.6, 0, 1.75],
      yaw: toward(2.6, 1.75, 0, 0) - 0.15,
      ...pointing(1.9),
    },
    {
      who: 'few',
      choice: SCIENTISTS[1],
      at: [3.0, 0, -0.35],
      yaw: toward(3.0, -0.35, 0, 0),
      ...noting(),
    },
    // The endless game: he has a piece in his hand; the other has not moved for an hour.
    {
      choice: PLAYERS[0],
      who: 'few',
      ...player(-1),
      pose: {
        seat: 0.46,
        lean: 0.2,
        hands: [
          [0.26, 0.72, 0.36],
          [-0.12, 0.86, 0.6],
        ],
        look: [0.34, 0, 0],
      },
    },
    {
      choice: PLAYERS[1],
      who: 'few',
      ...player(1),
      pose: {
        seat: 0.46,
        lean: 0.26,
        hands: [
          [0.16, 0.74, 0.4],
          [-0.17, 0.74, 0.4],
        ],
        look: [0.36, 0, 0],
      },
    },
    // One stands before the picture and salutes the day it was for.
    {
      choice: COSMONAUTS[2],
      at: on(0.75, -5.6),
      yaw: Math.PI + 0.1,
      pose: {
        ...SALUTE,
        hands: [
          [0.27, 0.86, 0.04],
          // His fingers stop at the glass over his head.
          [-0.38, 1.78, 0.12],
        ],
        look: [-0.12, 0, 0],
      },
    },
    // One sits on the edge of the walk, his legs in the air, and one leans on the rail.
    {
      choice: WORKERS[1],
      at: [Math.sin(up) * (WALK.r - 0.52), WALK.y - 0.42, Math.cos(up) * (WALK.r - 0.52)],
      yaw: up + Math.PI,
      pose: {
        seat: 0.45,
        lean: 0.12,
        hands: [
          [0.24, 0.92, 0.2],
          [-0.24, 0.92, 0.2],
        ],
        look: [0.3, 0.2, 0],
        feet: [
          [0.14, -0.28, 0.4],
          [-0.14, -0.22, 0.34],
        ],
      },
    },
    {
      choice: WORKERS[6],
      at: walker(2.45, WALK.r - 0.25),
      yaw: 2.45 + Math.PI,
      pose: {
        seat: null,
        lean: 0.36,
        hands: [
          [0.3, 1.1, 0.42],
          [-0.3, 1.1, 0.42],
        ],
        look: [0.3, -0.3, 0],
      },
    },
    // A suit nobody has come back for, on its hook by the picture.
    {
      choice: COSMONAUTS[1],
      at: [5.35, 0.2, -6.5],
      yaw: toward(5.35, -6.5, 0, 1),
      empty: true,
      pose: { seat: null, look: [0.4, 0, 0] },
    },
    // In the mouth, against the light: one comes in from the sand with a sack.
    {
      choice: WORKERS[3],
      who: 'all',
      at: [1.5, 0.3, 9.6],
      yaw: Math.PI + 0.25,
      pose: {
        seat: null,
        lean: 0.22,
        hands: [
          [0.24, 0.92, 0.2],
          [-0.16, 1.52, 0.2],
        ],
        elbows: [
          [0.6, -0.5, -0.5],
          [-0.7, -0.8, 0.4],
        ],
        look: [0, 0, 0],
        feet: [
          [0.12, 0, 0.26],
          [-0.12, 0.03, -0.24],
        ],
      },
      held: (k) => {
        const g = ball(0.3, 26);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++)
          p.setXYZ(
            i,
            p.getX(i) * (1 + 0.1 * Math.sin(p.getY(i) * 22)),
            p.getY(i) * 1.25,
            p.getZ(i) * 0.8,
          );
        g.computeVertexNormals();
        k.add(g, { ...cream, colour: '#8a6a42', rough: 0.95 }, place(-0.12, 1.4, -0.34));
      },
    },
  ];
}

export function pitFolk(env: THREE.Texture | null, fine = true, many: Many = 'all') {
  const crew = new Crew(crowd(pitMen(), many), env, fine);
  const k = new Kit(fine);
  chess(k);
  const set = new THREE.Mesh(k.done(), skin(env, fine));
  set.castShadow = set.receiveShadow = true;
  crew.group.add(set);
  return crew;
}
