/** The Dust Riders': two old containers, a sheet over the gap, Saturn in lights. An engine hangs on its chain,
 * a fire burns in a barrel, and the sofa has been outside for years. */

import * as THREE from 'three';
import { box, inAt } from '@/components/jazz/furniture';
import { hoop, type Kit, place, tube } from '@/components/lake/kit';
import { DUST_RIDERS_GANG } from '@/components/mothership/biker-cast';
import { DUST_RIDERS } from '@/components/mothership/biker-sign';
import { OWN_COAT } from '@/lib/art/bikes';
import { TALKER } from '@/lib/art/space-race-stations';
import type { CampForge } from '../canyon-camp';
import { cushion } from '../lounge-things';
import { barrel, bulbs, crate, V } from '../town-kit';
import { AKIMBO, cheer, FOLDED, idle, kneeling, type Person, robot, STAND } from './people';
import { BACK, deck, FRONT, hanging, type StationLook, UP } from './plot';

const G = DUST_RIDERS_GANG;
const people: Person[] = [
  {
    name: 'bagger',
    at: TALKER.at,
    yaw: TALKER.yaw,
    big: G[0].size,
    make: robot(G[0].choice, { pose: idle(AKIMBO) }),
  },
  {
    name: 'vintage',
    at: [-3, UP, -1.9],
    yaw: -0.7,
    big: G[4].size,
    make: robot(G[4].choice, { pose: kneeling(2) }),
  },
  {
    name: 'bobber',
    at: [-7.4, UP, -6.4],
    yaw: -0.9,
    big: G[3].size,
    make: robot(G[3].choice, { pose: idle(FOLDED, 4) }),
    curious: true,
  },
  {
    name: 'cruiser',
    at: [-7.8, UP, 7],
    yaw: -1.6,
    big: G[2].size,
    make: robot(G[2].choice, { pose: cheer(1) }),
    spare: true,
    curious: true,
  },
  {
    name: 'nomad',
    at: [3.4, UP + 0.06, 5.8],
    yaw: -1.9,
    big: G[5].size,
    make: robot(G[5].choice, {
      pose: (t) => ({
        seat: 0.5,
        lean: -0.24 + 0.02 * Math.sin(t),
        look: [0.05, 0.3 * Math.sin(t * 0.4), 0],
        hands: [
          [0.62, 0.98, 0.02],
          [-0.3, 0.8, 0.34],
        ],
        feet: [
          [0.24, 0.07, 0.62],
          [-0.22, 0.07, 0.5],
        ],
      }),
    }),
    spare: true,
  },
  {
    name: 'chopper',
    at: [1.4, UP, -4.4],
    yaw: -0.9,
    big: G[1].size,
    make: robot(G[1].choice, { pose: idle(STAND, 8) }),
    spare: true,
    curious: true,
  },
];

/** A shipping box, open at its front: ribs outside, a lit room inside. */
function container(f: CampForge, z: number, paint: string, y: number, long = 8, open = true) {
  const [w, h] = [6.6, 5];
  const x = BACK - long / 2 - 0.4;
  f.dyed(paint, () => {
    for (const s of [-1, 1])
      f.at(x, y, z + (s * w) / 2, Math.PI / 2, () => f.sheet(long, h, [0, 0, 0], 'copper', 0.5));
    f.box([long, 0.3, w + 0.2], [x, y + h, z], 'copper', { plate: 1.4 });
    f.sheet(w, h, [BACK - 0.5, y, z], 'copper', 0.5);
    if (open)
      for (const s of [-1, 1])
        f.at(x - long / 2, y, z + (s * w) / 2, s * 0.35, () =>
          f.box([0.14, h, w / 2], [-0.2, 0, (s * w) / 4], 'copper', { plate: 1.5 }),
        );
    else f.sheet(w, h, [x - long / 2, y, z], 'copper', 0.5);
  });
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      f.box([0.34, h + 0.3, 0.34], [x + (sx * long) / 2, y, z + (sz * w) / 2], 'iron');
  f.box([0.3, 0.3, w], [x - long / 2, y + h - 0.05, z], 'iron');
}

function build(f: CampForge) {
  deck(f, 'burnt', 'iron', 1.5);
  container(f, -7.4, '#7a3a24', UP);
  container(f, 7.4, '#3f5a58', UP);
  container(f, -5.6, '#8a7440', UP + 5.4, 7, false);
  // Corrugated sheet and a sail between the two, on bent pipes.
  f.at(
    3,
    UP + 5.6,
    0,
    new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2 - 0.08),
    () => f.sheet(8.4, 8.6, [0, -4.4, 0], 'burnt', 0.55),
  );
  for (const s of [-1, 1])
    f.pipe(
      [
        [FRONT + 0.8, 0, s * 9.8],
        [FRONT + 0.8, UP + 5.2, s * 9.8],
        [FRONT + 2, UP + 6.6, s * 9.2],
        [2, UP + 6.7, s * 8],
      ],
      0.16,
      'sand',
      8,
    );
  f.sail(
    [
      V(FRONT + 0.9, UP + 5.4, -9.7),
      V(FRONT + 0.9, UP + 5.4, 9.7),
      V(0.8, UP + 6.4, 8.6),
      V(0.8, UP + 6.4, -8.6),
    ],
    1.3,
    'soot',
    { fine: 0.5, torn: 0.3 },
  );
  // The sign, cut out of light: the word, Saturn, the word.
  const k = 13.5;
  const cut = (paint: 'plain' | 'ring', colour: string) =>
    f.glowing(colour, () => {
      for (const c of DUST_RIDERS) {
        if (c.cloth !== paint) continue;
        const shape = new THREE.Shape(c.shape.map(([x, y]) => new THREE.Vector2(x * k, y * k)));
        for (const h of c.holes ?? [])
          shape.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x * k, y * k))));
        const g = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false });
        f.add(g.rotateY(-Math.PI / 2).translate(FRONT + 1.6, UP + 9.4, 0), 'neon');
      }
    });
  cut('plain', '#ff8a34');
  cut('ring', '#ffd9a0');
  for (const s of [-1, 1]) {
    f.bar(V(FRONT + 1.9, UP + 6.2, s * 2.6), V(FRONT + 1.9, UP + 12.4, s * 2.6), 0.16, 'iron');
    f.bar(V(FRONT + 1.9, UP + 11.6, s * 2.6), V(3, UP + 6.4, s * 3.4), 0.1, 'iron');
  }
  for (const y of [7.1, 9.5, 11.6])
    f.bar(V(FRONT + 1.9, UP + y, -2.7), V(FRONT + 1.9, UP + y, 2.7), 0.1, 'iron');
  f.lamp(FRONT, UP + 9.4, 0, 18, 2.2, 14);
  // An engine on a chain, under a gantry.
  for (const s of [-1, 1]) {
    f.bar(V(1.6, UP, s * 1.9 - 0.2), V(2.6, UP + 5, s * 1.5 - 0.2), 0.13, 'sand');
    f.bar(V(3.6, UP, s * 1.9 - 0.2), V(2.6, UP + 5, s * 1.5 - 0.2), 0.13, 'sand');
  }
  f.bar(V(2.6, UP + 5, -2), V(2.6, UP + 5, 1.6), 0.34, 'iron');
  for (let i = 0; i < 9; i++)
    f.at(2.6, UP + 4.7 - i * 0.24, -0.2, i % 2 ? 0 : Math.PI / 2, () =>
      f.add(new THREE.TorusGeometry(0.11, 0.032, 5, 12), 'iron'),
    );
  f.at(2.6, UP + 1.5, -0.2, 0.5, () => {
    f.box([0.8, 0.7, 1.3], [0, 0, 0], 'iron', { plate: 0.8 });
    for (const s of [-1, 1])
      f.at(0, 0.6, s * 0.3, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), s * 0.45), () => {
        for (let i = 0; i < 6; i++)
          f.shaft([0.36, 0.36, 0.06], [0, i * 0.13, 0], 'sand', { seg: 16 });
        f.shaft([0.26, 0.26, 0.8], [0, 0, 0], 'iron', { seg: 14 });
      });
    f.pipe(
      [
        [0.4, 0.9, 0.5],
        [0.8, 0.8, 0.5],
        [0.8, 0.1, 0],
        [0.6, 0, -1.2],
      ],
      0.1,
      'sand',
      8,
    );
  });
  // Fire in a barrel, and what they sit on round it.
  barrel(f, -7.2, 9.4, UP);
  f.burn(-7.2, UP + 1.8, 9.4, 0.5, 2.4, 0.4, 0.5);
  barrel(f, 7.6, -5.4, UP);
  barrel(f, 6.2, -4.8, UP);
  crate(f, 6.6, -9.2, 1.6, 0.2, UP);
  crate(f, 6.7, -9.1, 1.1, 0.5, UP + 1.6);
  // Tyres piled up, though nothing here has wheels: they are good to stand a bike on.
  for (let i = 0; i < 4; i++)
    f.at(-8.6 + 0.05 * i, UP + 0.24 + i * 0.44, -9.4, 0, () =>
      f.hoop(0.66, 0.22, 0, 'iron', 0, Math.PI * 2, 24),
    );
  // Rubber under the bike, and years of oil round it.
  f.dyed('#17120f', () =>
    f.at(-4.6, UP, 0, 0.75, () => f.box([3, 0.05, 6.4], [0, 0, 0], 'iron', { plate: 0.5 })),
  );
  for (const z of [-7.4, 7.4]) {
    f.box([0.1, 0.14, 4.6], [BACK - 5, UP + 4.6, z], 'neon');
    f.lamp(BACK - 5, UP + 3.8, z, 12, 2.2, 0);
  }
  hanging(f, [-4, UP + 4.6, 0], UP + 6, 14, 2);
  bulbs(f, [FRONT + 0.8, UP + 5, -9.7], [FRONT + 0.8, UP + 5, 0], 0.9);
  bulbs(f, [FRONT + 0.8, UP + 5, 0], [FRONT + 0.8, UP + 5, 9.7], 0.9);
}

const hide = { colour: '#5a2a18', metal: 0, rough: 0.42, wood: -1 };
const steel = { colour: '#8a7f73', metal: 1, rough: 0.4 };
const B = 1.476;

function things(k: Kit) {
  // The sofa: three seats, one of them slept in.
  const s = place(4, 0, 6.6, -1.9, B);
  const a = inAt(k, s);
  a.add(cushion(2.3, 0.3, 0.86, true), hide, 0, 0.22);
  for (const x of [-0.72, 0, 0.72]) a.add(cushion(0.7, 0.24, 0.74), hide, x, 0.42, 0.04);
  for (const x of [-0.72, 0, 0.72])
    a.put(
      cushion(0.72, 0.26, 0.66),
      hide,
      new THREE.Matrix4().makeRotationX(1.3).setPosition(x, 0.78, -0.36),
    );
  for (const x of [-1.14, 1.14]) a.add(cushion(0.3, 0.6, 0.86, true), hide, x, 0.4);
  a.add(box(2.4, 0.08, 0.8), { colour: '#2a1a12', metal: 0, rough: 0.6, wood: 1 }, 0, 0.05);
  // A bench in each box with what a bike is made of.
  for (const [z, turn] of [
    [-9, -Math.PI / 2],
    [9.2, -Math.PI / 2],
  ] as const) {
    const b = inAt(k, place(7.8, 0, z, turn, B));
    b.add(box(1.9, 0.08, 0.7), { colour: '#4a2c18', metal: 0, rough: 0.6, wood: 1 }, 0, 0.86);
    for (const x of [-0.85, 0.85]) b.add(box(0.08, 0.84, 0.6), steel, x, 0.42);
    for (let i = 0; i < 5; i++)
      b.add(
        tube(0.05, 0.05, 0.16 + 0.05 * (i % 3), 14),
        steel,
        -0.7 + i * 0.3,
        1,
        0.1 * Math.sin(i * 3),
      );
    for (let i = 0; i < 8; i++)
      b.add(box(0.035, 0.34 + 0.08 * (i % 3), 0.02), steel, -0.8 + i * 0.22, 1.72, -0.34);
    b.add(
      box(1.9, 0.72, 0.03),
      { colour: '#3a2418', metal: 0, rough: 0.7, wood: 1 },
      0,
      1.7,
      -0.37,
    );
  }
  // A steering wheel of chrome on a nail, a rug of rubber under the bike.
}

export const bikers: StationLook = {
  id: 'bikers',
  tones: { sand: '#a09078', copper: '#8a4628', burnt: '#43332a', iron: '#211a16' },
  lights: { neon: ['#ffa850', 1.25], window: ['#ff9a40', 0.9], deep: ['#ff5a1a', 0.9] },
  bike: {
    id: 'chopper',
    coat: { ...OWN_COAT, main: '#b07a28', second: '#3c5058', finish: 'worn' },
  },
  build,
  things,
  people,
};
