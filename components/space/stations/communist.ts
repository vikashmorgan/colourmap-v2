/** The communists': half laboratory, half parade ground. A gold mosaic, red banners, a star over it all, and
 * the scientist who writes down everything the bike does. */

import * as THREE from 'three';
import { noting, paint, palmDown, pointing, SALUTE } from '@/components/insides/crew';
import { Frieze, happyWorkers } from '@/components/insides/frieze';
import { mosaic, starPlate, starShape } from '@/components/insides/room';
import { screen } from '@/components/insides/screens';
import { ball, box, inAt, lathe, stool } from '@/components/jazz/furniture';
import { hoop, type Kit, place, tube } from '@/components/lake/kit';
import type { ArmyKind } from '@/components/mothership/army-coats';
import { COMRADES } from '@/components/mothership/comrades';
import type { RobotChoice } from '@/components/mothership/rebel-robot';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { OWN_COAT } from '@/lib/art/bikes';
import { TALKER } from '@/lib/art/space-race-stations';
import type { CampForge } from '../canyon-camp';
import { words } from '../canyon-mine';
import { bulbs, crate, V } from '../town-kit';
import { alive, BEHIND, FOLDED, idle, kneeling, type Person, robot, STAND } from './people';
import { BACK, deck, FRONT, HALF_WIDE, hanging, type StationLook, UP } from './plot';

const soldier = (
  kind: ArmyKind,
  [skull, face, ears]: [string, string, string],
  tone: ReturnType<typeof paint>,
  hat: string,
  cloth: string,
  more: object = {},
) =>
  ({
    head: { skull, face, ears, tone, hat, neck: 'bellows' },
    army: { kind },
    cut: 'army',
    hands: 'two paints',
    discs: false,
    cloth,
    star: 'back',
    ...more,
  }) as unknown as RobotChoice;

/** Asked 2026-12-30: "1 3 4 8 10 11 for my favourite Russian dudes … do more of these. in game". By those
 * numbers. */
export const FAVOURITES = {
  1: soldier(
    'greatcoat',
    ['crate', 'lone', 'cups'],
    paint('#a5772c', '#4a3a2c'),
    'peaked',
    'officer',
    {
      body: 'shield',
    },
  ),
  3: soldier('padded', ['bell', 'glass', 'dome'], paint('#cfc4ac', '#7a3a2c'), 'ushanka', 'khaki', {
    body: 'grille',
  }),
  4: soldier(
    'parade',
    ['block', 'lone', 'cushion'],
    paint('#5d7a68', '#94663f'),
    'peaked',
    'officer',
  ),
  8: soldier(
    'redline',
    ['crate', 'neon', 'cups'],
    paint('#5a5148', '#2b2522', '#ff1c0a'),
    'peaked',
    'leather',
  ),
  10: soldier('bear', ['block', 'lone', 'dome'], paint('#8a2a20', '#4a3a2c'), 'peaked', 'officer'),
  11: soldier(
    'wolf',
    ['bell', 'neonBar', 'cups'],
    paint('#6b6a55', '#33291c', '#ff1c0a'),
    'peaked',
    'leather',
  ),
};

/** The scientist looks from his board to the bike and back, his pencil never still. */
const notes = noting();
const writes = (t: number) => {
  const look = Math.max(0, Math.sin(t * 0.55)) ** 0.35;
  const busy = 1 - look;
  return {
    ...notes.pose,
    lean: 0.06 + 0.1 * look,
    look: [0.3 - 0.24 * look, 0.12 * Math.sin(t * 0.8) * look, 0] as [number, number, number],
    hands: [
      [0.17, 1.14, 0.34],
      [-0.09 + 0.018 * Math.sin(t * 7) * busy, 1.27 + 0.012 * Math.sin(t * 11) * busy, 0.42],
    ] as [[number, number, number], [number, number, number]],
  };
};
const points = pointing(1.5);

const people: Person[] = [
  {
    name: 'professor',
    at: TALKER.at,
    yaw: TALKER.yaw,
    walks: true,
    make: robot(COMRADES.professor, { pose: writes, held: notes.held }),
  },
  {
    name: 'chemist',
    at: [-1.5, UP, 2.9],
    yaw: -2.3,
    make: robot(COMRADES.chemist, { pose: idle(points.pose, 2), held: points.held }),
  },
  {
    name: 'one',
    at: [-7.4, UP, -6.2],
    // He looks at the bike: the film comes in past the star on his back.
    yaw: 0.45,
    make: robot(FAVOURITES[1], { pose: idle(BEHIND) }),
    curious: true,
  },
  {
    name: 'four',
    at: [-8.6, UP, 6.4],
    yaw: -Math.PI / 2,
    make: (env, fine) => {
      const body = rebelRobot('plain', env, { ...FAVOURITES[4], flat: true }, fine);
      const it = alive(body, { pose: () => SALUTE }, env, fine);
      const { update } = it;
      it.update = (t, look, dt) => {
        update(t, look, dt);
        palmDown(body);
      };
      return it;
    },
  },
  {
    name: 'three',
    at: [-2.9, UP, -1.9],
    yaw: -0.7,
    make: robot(FAVOURITES[3], { pose: kneeling() }),
    spare: true,
  },
  {
    name: 'ten',
    at: [2.6, UP, 6.6],
    yaw: -2.1,
    make: robot(FAVOURITES[10], { pose: idle(FOLDED, 4) }),
    curious: true,
    spare: true,
  },
  {
    name: 'eleven',
    at: [2.4, UP, -7.4],
    yaw: -1.2,
    make: robot(FAVOURITES[11], { pose: idle(STAND, 7) }),
    curious: true,
    spare: true,
  },
  {
    name: 'eight',
    at: [-0.6, UP, -7.6],
    yaw: -1.3,
    make: robot(FAVOURITES[8], { pose: idle(BEHIND, 9) }),
    curious: true,
    spare: true,
  },
];

function build(f: CampForge) {
  deck(f, 'burnt', 'copper', 2.4);
  const H = 9.4;
  // A star laid in the floor under the bike.
  for (const [r, up, paint] of [
    [5, 0.012, '#c08a34'],
    [4.7, 0.024, '#8e1a10'],
  ] as const)
    f.dyed(paint, () =>
      f.add(
        new THREE.ExtrudeGeometry(starShape(r), { depth: 0.01, bevelEnabled: false })
          .rotateX(-Math.PI / 2)
          .rotateY(Math.PI / 2)
          .translate(-4.4, UP + up, 0),
        'sand',
      ),
    );
  // The back wall, its mosaic in a brass frame, and stepped piers at its ends.
  f.box([0.9, H, 21], [BACK - 0.7, UP, 0], 'burnt', { plate: 2.2 });
  for (const s of [-1, 1]) {
    f.box([1.2, 7.2, 0.35], [BACK - 1.3, UP + 1.3, s * 6.5], 'sand', { plate: 8 });
    for (const [i, w] of [3, 2.2, 1.4].entries())
      f.box([w, H + 2 + i * 1.6, w * 0.8], [BACK - 1.4, UP, s * (9.4 + i * 0.12)], 'copper', {
        plate: 2.4,
      });
    f.box([0.18, H, 0.18], [BACK - 3, UP + 1, s * 9.4], 'neon');
    f.lamp(BACK - 4, UP + 5, s * 9.4, 13, 1.7, 0);
  }
  f.box([1.4, 0.4, 13.4], [BACK - 1.3, UP + 1, 0], 'sand', { plate: 8 });
  f.box([1.4, 0.4, 13.4], [BACK - 1.3, UP + 8.4, 0], 'sand', { plate: 8 });
  // Two red pylons in front, each with a banner down it and lines of light.
  for (const s of [-1, 1]) {
    const z = s * (HALF_WIDE - 1.2);
    f.box([2, 12.5, 2], [FRONT + 1.4, 0, z], 'copper', { taper: 0.7, plate: 2.6 });
    f.box([1.5, 0.35, 1.5], [FRONT + 1.4, 12.5, z], 'sand');
    for (const d of [-0.86, 0.86]) f.box([0.12, 9, 0.12], [FRONT + 0.55, 2.2, z + d], 'neon');
    f.cloth(
      V(FRONT + 0.35, 10.6, z - 0.66),
      V(FRONT + 0.35, 10.6, z + 0.66),
      7.6,
      'scarlet',
      s + 3,
      0,
      {
        loose: 0.35,
      },
    );
    f.lamp(FRONT - 1, 6, z, 12, 1.4, 0);
    f.truss(V(FRONT + 1.4, 11.2, z), V(BACK - 1.4, H + 1.6, z), 0.9, 0.12, 'iron');
  }
  f.truss(V(FRONT + 1.4, 11.7, -9.8), V(FRONT + 1.4, 11.7, 9.8), 1, 0.13, 'iron');
  // The name of the team in light, under the star (extras).
  words(f, 'КОСМОС', 1.7, FRONT + 0.5, 12.6, 'neon', { grow: 0.02 });
  // Olive canvas over all of it, in two waves.
  for (const [a, b, dye] of [
    [-9.6, 0.1, 'olive'],
    [-0.1, 9.6, 'olive'],
  ] as const)
    f.sail(
      [
        V(FRONT + 1.6, 11, a),
        V(FRONT + 1.6, 11, b),
        V(BACK - 1.4, H + 1.3, b),
        V(BACK - 1.4, H + 1.3, a),
      ],
      1.3,
      dye,
      { fine: 0.6 },
    );
  for (const z of [-5, 0, 5]) hanging(f, [-3 + Math.abs(z) * 0.5, 7.6, z], 10.6, 15, 1.9, 'copper');
  bulbs(f, [FRONT + 1.4, 9.8, -9.6], [FRONT + 1.4, 9.8, 9.6], 1.3);
  // The radio mast behind, held by wires, a red lamp on it.
  f.truss(V(BACK + 1.6, 0, 7.5), V(BACK + 1.6, 23, 7.5), 1.1, 0.12, 'iron');
  for (const [i, y] of [15, 18, 21].entries())
    f.bar(V(BACK + 1.6, y, 5.4 + i * 0.5), V(BACK + 1.6, y, 9.6 - i * 0.5), 0.12, 'sand');
  f.glowing('#ff2a10', () => f.shaft([0.3, 0.2, 0.6], [BACK + 1.6, 23, 7.5], 'neon', { seg: 8 }));
  for (const [x, z] of [
    [8, 15],
    [15, 4],
    [4, 4],
  ])
    f.cable([BACK + 1.6, 21, 7.5], [x, 0, z], 0.5, 0.05);
  // Machines along the left wall: cabinets, a boiler, pipes that go down into the floor.
  for (const [i, w] of [2.6, 2, 2.8].entries()) {
    const x = 6.4 - i * 3;
    f.box([w, 4.4 - i * 0.5, 1.5], [x, UP, -9.3], i % 2 ? 'burnt' : 'copper', { plate: 1.5 });
    f.box([w * 0.7, 0.7, 0.1], [x, UP + 2.8 - i * 0.4, -8.5], 'window');
    f.pipe(
      [
        [x, UP + 4.3 - i * 0.5, -9.3],
        [x, UP + 6, -9.5],
        [x + 1.4, UP + 6.6, -9.7],
        [BACK - 1, UP + 6.6, -9.7],
      ],
      0.16,
      'sand',
      8,
    );
  }
  f.turned(
    [
      [0.02, 0],
      [1.2, 0],
      [1.25, 0.3],
      [1.25, 3],
      [0.8, 3.8],
      [0.25, 4.1],
      [0.25, 6],
      [0.02, 6],
    ],
    [6.6, UP, 8.6],
    'copper',
    { seg: 24, plate: 1.4 },
  );
  for (const y of [0.5, 1.7, 2.9])
    f.at(6.6, UP, 8.6, 0, () => f.hoop(1.28, 0.06, y, 'sand', 0, 6.3, 28));
  crate(f, -6.6, 9.2, 1.4, 0.3, UP);
  crate(f, -5.1, 9.5, 1.1, -0.2, UP);
  crate(f, -6.4, 9.2, 0.9, 0.7, UP + 1.4);
}

const steel = { colour: '#8a8172', metal: 1, rough: 0.36 };
const brass = { colour: '#b9812f', metal: 1, rough: 0.3 };
const red = { colour: '#7a1a10', metal: 0, rough: 0.45, wood: -1 };
const chalk = { colour: '#e6dcc0', metal: 0, rough: 1, wood: -1 };
const B = 1.476;

function things(k: Kit) {
  // A blackboard on wheels, full of sums about the bike.
  const board = inAt(k, place(4.2, 0, 2.6, -1.8, B));
  board.add(box(2.5, 1.5, 0.05), { colour: '#1c2a22', metal: 0, rough: 0.9, wood: -1 }, 0, 1.45);
  for (const y of [0.68, 2.22])
    board.add(box(2.62, 0.07, 0.09), { colour: '#5f3c1c', metal: 0, rough: 0.5, wood: 1 }, 0, y);
  for (const x of [-1.28, 1.28]) {
    board.add(box(0.07, 1.62, 0.09), { colour: '#5f3c1c', metal: 0, rough: 0.5, wood: 1 }, x, 1.45);
    board.add(tube(0.025, 0.025, 0.7, 8), steel, x, 0.35);
    board.add(box(0.06, 0.05, 0.7), steel, x, 0.08);
  }
  // Chalk: lines of sums, a circle with its angles, the bike's own way through a bend.
  for (let row = 0; row < 6; row++)
    for (let i = 0; i < 9; i++) {
      const s = Math.abs(Math.sin(row * 7.1 + i * 3.7));
      if (s < 0.2) continue;
      board.add(
        box(0.03 + 0.07 * s, s > 0.8 ? 0.06 : 0.012, 0.006),
        chalk,
        -1.1 + i * 0.125,
        2.0 - row * 0.15,
        0.03,
      );
      if (i % 3 === 1)
        board.add(box(0.012, 0.075, 0.006), chalk, -1.04 + i * 0.125, 2.0 - row * 0.15, 0.03);
    }
  board.add(new THREE.TorusGeometry(0.3, 0.008, 5, 40), chalk, 0.62, 1.68, 0.03);
  board.add(new THREE.TorusGeometry(0.42, 0.008, 5, 30, 2), chalk, 0.55, 1.05, 0.03);
  for (const a of [0.3, 1.4, 2.6]) {
    const g = box(0.6, 0.009, 0.006).rotateZ(a);
    board.add(g, chalk, 0.62, 1.68, 0.03);
  }
  // His bench: tubes that glow, a burner, papers, the samovar that is always hot.
  const bench = inAt(k, place(6.2, 0, -3.8, -Math.PI / 2, B));
  bench.add(box(3.4, 0.07, 0.8), { colour: '#6b4020', metal: 0, rough: 0.5, wood: 1 }, 0, 0.86);
  for (const x of [-1.55, 0, 1.55])
    for (const z of [-0.32, 0.32]) bench.add(box(0.07, 0.84, 0.07), steel, x, 0.42, z);
  for (let i = 0; i < 7; i++) {
    const hot = i % 3 === 0 ? '#e8a020' : i % 3 === 1 ? '#c23a14' : '#7da83a';
    bench.add(
      tube(0.03, 0.03, 0.26, 12),
      { colour: hot, metal: 0, rough: 0.1, glow: 1.1, wood: -1 },
      -1.4 + i * 0.12,
      1.06,
    );
  }
  bench.add(box(0.9, 0.03, 0.12), brass, -1.04, 1.02);
  bench.add(
    ball(0.15),
    { colour: '#d8881c', metal: 0, rough: 0.08, glow: 0.8, wood: -1 },
    -0.2,
    1.05,
  );
  bench.add(
    tube(0.035, 0.05, 0.22, 14),
    { colour: '#c9b48f', metal: 0, rough: 0.1, wood: -1 },
    -0.2,
    1.24,
  );
  const samovar: [number, number][] = [
    [0, 0],
    [0.14, 0],
    [0.14, 0.04],
    [0.07, 0.08],
    [0.09, 0.13],
    [0.2, 0.3],
    [0.21, 0.42],
    [0.15, 0.54],
    [0.17, 0.57],
    [0.06, 0.62],
    [0.05, 0.74],
    [0.09, 0.78],
    [0, 0.8],
  ];
  bench.add(lathe(samovar, 28), brass, 1.0, 0.9);
  bench.add(hoop(0.21, 0.014, 28), brass, 1.0, 1.3);
  bench.add(box(0.03, 0.03, 0.14), brass, 1.0, 1.08, 0.2);
  for (const x of [0.5, 0.64, 1.36]) bench.add(tube(0.04, 0.035, 0.09, 14), chalk, x, 0.95, 0.2);
  for (let i = 0; i < 4; i++)
    bench.add(box(0.3, 0.012, 0.4), chalk, 0.18 + i * 0.03, 0.9 + i * 0.014, 0.05, i * 0.3);
  stool(k, place(4.6, 0, -4.2, 0, B), 0.6, red);
  // A gauge on a stand, wired to the bike.
  const gauge = inAt(k, place(-0.2, 0, -0.4, -1.6, B));
  gauge.add(tube(0.03, 0.03, 1.1, 10), steel, 0, 0.55);
  gauge.add(tube(0.2, 0.26, 0.05, 24), steel, 0, 0.025);
  gauge.add(box(0.62, 0.4, 0.26), { colour: '#4c5238', metal: 0.2, rough: 0.6, wood: -1 }, 0, 1.25);
  for (const x of [-0.16, 0.16]) {
    gauge.add(
      tube(0.12, 0.12, 0.02, 24).rotateX(Math.PI / 2),
      { colour: '#e8c98a', metal: 0, rough: 0.6, glow: 0.7, wood: -1 },
      x,
      1.27,
      0.135,
    );
    gauge.add(box(0.012, 0.1, 0.01).rotateZ(x * 5), red, x, 1.3, 0.15);
  }
}

function extras(): THREE.Object3D[] {
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(12.6, 7),
    mosaic(12.6, 7, (c) => happyWorkers(new Frieze(c, 12.6, 7)), {
      stone: 0.085,
      lost: 0.2,
      px: 90,
    }),
  );
  const uv = wall.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 12.6, uv.getY(i) * 7);
  wall.position.set(BACK - 1.2, 1.4 + 3.5, 0);
  wall.rotation.y = -Math.PI / 2;
  const star = new THREE.Mesh(
    starPlate(1.9, 0.3, 0.06),
    new THREE.MeshStandardMaterial({
      color: '#8e130a',
      emissive: '#ff2410',
      emissiveIntensity: 0.55,
      metalness: 0.3,
      roughness: 0.35,
    }),
  );
  star.position.set(FRONT + 1.2, 16.6 - UP, 0);
  star.rotation.y = -Math.PI / 2;
  const dials = (['radar', 'pulse', 'climb'] as const).map((show, i) => {
    const s = screen(show);
    s.scale.setScalar(1.05);
    s.position.set(6.4 - i * 3, 1.7, -8.45);
    return s;
  });
  return [wall, star, ...dials];
}

export const communist: StationLook = {
  id: 'communist',
  tones: { sand: '#c9a878', copper: '#8a2417', burnt: '#5c4a38', iron: '#33291f' },
  lights: { neon: ['#ff8a3c', 1.25], window: ['#ffb45a', 0.9], deep: ['#ff5a1c', 0.9] },
  bike: {
    id: 'racer',
    coat: {
      ...OWN_COAT,
      main: '#5f6641',
      second: '#3a3a26',
      light: 'red',
      rear: 'triple',
      finish: 'worn',
    },
  },
  build,
  things,
  extras,
  people,
};
