/** The blue aliens': no walls, only cloth. Sails of violet, rose and orange over carpets and cushions, a wall
 * of amplifiers with their valves glowing, a white guitar, and everybody in a good mood. */

import * as THREE from 'three';
import type { AlienName } from '@/components/aliens/looks';
import { electricGuitar } from '@/components/band/guitars';
import { ball, inAt, lathe, microphone } from '@/components/jazz/furniture';
import { type Kit, place, tube } from '@/components/lake/kit';
import type { GroovyKind } from '@/components/mothership/groovy';
import type { RobotChoice } from '@/components/mothership/rebel-robot';
import { join } from '@/components/pirates/paint';
import { shop } from '@/components/robots/kit';
import { OWN_COAT } from '@/lib/art/bikes';
import { TALKER } from '@/lib/art/space-race-stations';
import type { CampForge } from '../canyon-camp';
import { carpet } from '../carpets';
import type { Dye } from '../cloth';
import { cushion } from '../lounge-things';
import { bulbs, V } from '../town-kit';
import { AKIMBO, cheer, idle, kneeling, type Person, robot, STAND } from './people';
import { BACK, deck, FRONT, type StationLook, UP } from './plot';

const alien = (who: AlienName, groovy: GroovyKind, more: RobotChoice = {}): RobotChoice => ({
  alien: who,
  groovy,
  cut: 'straight',
  cloth: 'plum',
  ...more,
});
/** He plays in the air: his right hand strums what is not there. */
const strums = (t: number) => {
  const s = Math.sin(t * 5.2);
  const sway = Math.sin(t * 1.3);
  return {
    seat: null,
    lean: -0.06 + 0.05 * sway,
    twist: 0.14 * sway,
    look: [0.1 + 0.08 * Math.sin(t * 2.6), 0.25 * sway, 0.12 * sway] as [number, number, number],
    hands: [
      [0.44, 1.36 + 0.03 * Math.sin(t * 1.7), 0.32],
      [-0.06, 1.06 + 0.07 * s, 0.3],
    ] as [[number, number, number], [number, number, number]],
  };
};

/** Who is here, and what each has over his eyes. */
export const ALIENS_HERE = {
  frond: alien('twin', 'waves', { shades: 'surf' }),
  pine: alien('pine', 'daisy', { cloth: 'tobacco', shades: 'weld' }),
  quiff: alien('quiff', 'swirl', { shades: 'speed' }),
  finring: alien('finring', 'suede', { cloth: 'jeans', shades: 'surf' }),
  trio: alien('trio', 'vine', { cloth: 'tobacco', shades: 'weld' }),
} satisfies Record<string, RobotChoice>;

const people: Person[] = [
  {
    name: 'frond',
    at: TALKER.at,
    yaw: TALKER.yaw,
    make: robot(ALIENS_HERE.frond, {
      pose: idle({
        ...STAND,
        hands: [
          [0.3, 1.02, 0.3],
          [-0.24, 1.2, 0.4],
        ],
      }),
    }),
  },
  {
    name: 'pine',
    at: [-3, UP, -1.9],
    yaw: -0.7,
    make: robot(ALIENS_HERE.pine, {
      pose: kneeling(1),
    }),
  },
  {
    name: 'quiff',
    at: [-0.6, UP, 3.4],
    yaw: -2,
    make: robot(ALIENS_HERE.quiff, { pose: strums }),
    curious: true,
  },
  {
    name: 'finring',
    at: [-7.6, UP, -6.2],
    yaw: -0.9,
    make: robot(ALIENS_HERE.finring, {
      pose: idle(AKIMBO, 5),
    }),
    curious: true,
    spare: true,
  },
  {
    name: 'trio',
    at: [0.8, UP, -6.4],
    yaw: -1,
    make: robot(ALIENS_HERE.trio, { pose: cheer(2) }),
    spare: true,
  },
];

/** Asked 2026-12-30: "you can make purple mushroom lamps all around the alien room". Where each stands,
 * how tall it is, how wide its cap, and the floor under it where that is the sand beside the ramp. */
const MUSHROOMS: [x: number, z: number, high: number, wide: number, floor?: number][] = [
  [8.7, 1.5, 3.7, 1.15],
  [8.5, 4.6, 2.3, 0.8],
  [8.8, 7.5, 3.2, 1.05],
  [6.2, 10, 2.5, 0.9],
  [2.6, 10.2, 1.7, 0.7],
  [-1.4, 10, 3, 1],
  [-4.9, 9.8, 1.5, 0.6],
  [-9, 5.6, 1.7, 0.65],
  [4.4, -10.1, 2, 0.75],
  [1.4, -10, 3.4, 1.1],
  [-2, -10.1, 1.9, 0.75],
  [-5.2, -9.8, 2.8, 0.95],
  [-9, -9.2, 1.8, 0.7],
  [-9.3, -4.7, 0.9, 0.42],
  [-12.2, 5.1, 1.7, 0.62, -0.2],
  [-15.2, 5.2, 1.1, 0.45, -0.2],
  [-12.6, -5.1, 1.2, 0.5, -0.2],
];
/** Each cap from its rim, where the light comes through, up to its dark crown. */
const CAPS = [
  ['#d070ff', '#ae3ce6', '#8426c2', '#5c1896'],
  ['#e27cf6', '#c044da', '#922cb6', '#661a8c'],
  ['#ba74ff', '#9440ea', '#6e2cc4', '#4a1c94'],
];
/** A lamp like a mushroom: a bent stalk, a violet cap with pale spots, light falling out of its gills, and
 * two or three small ones that have come up round its foot. */
function mushroom(
  f: CampForge,
  [x, z, high, wide, floor = UP]: (typeof MUSHROOMS)[number],
  nr: number,
) {
  const one = (px: number, pz: number, h: number, r: number, tint: number) => {
    const lean = 0.09 * h * Math.sin(px * 3 + pz);
    const top = V(px + lean, floor + h, pz + 0.05 * h * Math.cos(px + pz * 2));
    const mid = V(px + lean * 0.2, floor + h * 0.5, pz);
    f.turned(
      [
        [r * 0.34, 0],
        [r * 0.24, 0.1 * h],
        [r * 0.17, 0.2 * h],
      ],
      [px, floor, pz],
      'sand',
      { seg: 14 },
    );
    f.bar(V(px, floor, pz), mid, r * 0.17, 'sand', 10);
    f.bar(mid, top, r * 0.15, 'sand', 10);
    const seat: [number, number, number] = [top.x, top.y, top.z];
    f.glowing('#e79aff', () =>
      f.turned(
        [
          [r * 0.12, r * 0.14],
          [r * 0.6, r * 0.02],
          [r * 0.97, -r * 0.06],
        ],
        seat,
        'neon',
        { seg: 26 },
      ),
    );
    const cap = (a: number) => [Math.cos(a) ** 0.8 * r, Math.sin(a) * r * 0.74 - r * 0.02] as const;
    CAPS[tint % 3].forEach((colour, band) => {
      const line = [0, 0.5, 1].map((k): [number, number] => {
        const [w, y] = cap(((band + k) / 4.03) * (Math.PI / 2));
        return [Math.max(0.01, w), y];
      });
      if (!band) line.unshift([r * 0.96, -r * 0.09]);
      f.glowing(colour, () => f.turned(line, seat, 'neon', { seg: 26 }));
    });
    if (r < 0.35) return;
    f.glowing('#f0ccff', () => {
      for (let i = 0; i < 9; i++) {
        const [w, y] = cap(i ? 0.35 + 0.62 * ((i * 0.618) % 1) : 1.45);
        const a = i * 2.4 + px;
        const size = r * (0.09 + 0.05 * ((i * 0.37) % 1));
        f.add(
          new THREE.SphereGeometry(size, 10, 7)
            .scale(1, 0.55, 1)
            .translate(top.x + Math.cos(a) * w, top.y + y, top.z + Math.sin(a) * w),
          'neon',
        );
      }
    });
  };
  one(x, z, high, wide, nr);
  for (let i = 0; i < 2 + (nr % 2); i++) {
    const a = nr * 1.7 + i * 2.2;
    const far = wide * (0.75 + 0.2 * i);
    one(
      x + Math.cos(a) * far,
      z + Math.sin(a) * far,
      high * (0.24 + 0.09 * i),
      wide * 0.3,
      nr + i + 1,
    );
  }
  if (wide > 0.6) f.lamp(x, floor + high - 0.2, z, 6 + wide * 3, 1.2, 0);
}

function build(f: CampForge) {
  deck(f, 'burnt', 'sand', 3);
  // Five masts, the sails between them laid one over the other.
  const masts: [number, number, number][] = [
    [5.6, 14.6, 0],
    [1, 9.2, -8.4],
    [1, 9.2, 8.4],
    [FRONT + 1.4, 7.4, -10.4],
    [FRONT + 1.4, 7.4, 10.4],
    [BACK, 7.2, -10],
    [BACK, 7.2, 10],
  ];
  for (const [x, y, z] of masts) {
    f.bar(V(x, 0, z), V(x, y + 1.3, z), 0.22, 'sand', 8);
    f.add(new THREE.SphereGeometry(0.34, 14, 10).translate(x, y + 1.5, z), 'neon');
    f.lamp(x, y + 1.4, z, 9, 1, 3.4);
  }
  const at = (i: number, down = 0) => V(masts[i][0], masts[i][1] - down, masts[i][2]);
  const sail = (corners: THREE.Vector3[], sag: number, dye: Dye, torn = 0) =>
    f.sail(corners, sag, dye, { fine: 0.55, loose: 0.7, torn });
  sail([at(0, 0.3), at(1), at(3)], 1, 'violet');
  sail([at(0, 0.3), at(4), at(2)], 1, 'violet');
  const [left, right] = [V(FRONT + 0.4, 8.8, -4.7), V(FRONT + 0.4, 8.8, 4.7)];
  sail([at(0, 0.5), at(3, 0.2), left], 1, 'rose');
  sail([at(0, 0.6), left, right], 1.4, 'tangerine');
  sail([at(0, 0.5), right, at(4, 0.2)], 1, 'rose');
  sail([at(0, 0.8), at(5), at(1, 0.4)], 0.8, 'tangerine');
  sail([at(0, 0.8), at(2, 0.4), at(6)], 0.8, 'rose');
  sail([at(0, 1), at(6, 0.3), at(5, 0.3)], 0.9, 'violet');
  // Its lanes of light: small warm lamps along the seams.
  bulbs(f, [masts[0][0], masts[0][1] - 0.6, 0], [FRONT + 0.4, 8.5, 0], 1.2);
  bulbs(f, [masts[0][0], masts[0][1] - 0.6, 0], [masts[3][0], 7.2, masts[3][2]], 1.2);
  bulbs(f, [masts[0][0], masts[0][1] - 0.6, 0], [masts[4][0], 7.2, masts[4][2]], 1.2);
  // Its middle front is held up on two thin poles that lean out, and a wire of lamps goes along it.
  for (const p of [left, right])
    f.bar(V(p.x + 0.6, 0, p.z * 1.04), p.clone().setY(9.6), 0.13, 'sand', 6);
  bulbs(f, [left.x, 8.6, left.z], [right.x, 8.6, right.z], 1.1);
  // Cloth hanging behind, one colour after another.
  const dyes: Dye[] = [
    'violet',
    'rose',
    'tangerine',
    'wine',
    'violet',
    'tangerine',
    'rose',
    'violet',
  ];
  for (const [i, dye] of dyes.entries())
    f.cloth(
      V(BACK - 0.2, 7 + 0.5 * Math.sin(i * 2), -10 + i * 2.5),
      V(BACK - 0.2, 7 + 0.5 * Math.sin(i * 2 + 1), -7.4 + i * 2.5),
      5.8,
      dye,
      i,
      0,
      { loose: 0.6, woven: i % 3 === 0 },
    );
  f.cable([BACK - 0.2, 7.3, -10], [BACK - 0.2, 7.3, 10], 0.1, 0.05);
  // Carpets, over and across each other.
  for (const [i, [x, z, w, l, a]] of [
    [-4.6, 0, 6.4, 9, 0.75],
    [3.4, -5, 5, 8, 1.7],
    [3, 5.4, 5, 7.6, 0.2],
    [-6.6, -7.2, 3.6, 5.6, 1.45],
    [-6.4, 7.6, 3.6, 5.4, 1.75],
  ].entries())
    f.at(x, UP + 0.02 + i * 0.015, z, a, () =>
      carpet(f, w, l, {
        seed: i + 3,
        design: (['garden', 'boujad', 'kilim', 'beni', 'shepherd'] as const)[i],
      }),
    );
  // The wall of amplifiers: four across, two or three high, each with its cloth front and a lit panel.
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < (i % 3 ? 3 : 2); j++) {
      const z = -9 + i * 2.15;
      const y = UP + j * 1.75;
      f.dyed(['#4a2a5c', '#2a1a16', '#7a3420', '#2a1a16'][(i + j) % 4], () =>
        f.box([1.3, 1.65, 2], [7.4, y, z], 'copper', { plate: 40 }),
      );
      f.dyed('#a88a5c', () =>
        f.box([0.08, 1.05, 1.76], [6.72, y + 0.1, z], 'sand', { plate: 0.5 }),
      );
      f.at(
        6.68,
        y + 0.62,
        z,
        new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2),
        () => f.shaft([0.42, 0.42, 0.05], [0, 0, 0], 'iron', { seg: 22 }),
      );
      f.dyed('#d9b878', () =>
        f.box([0.08, 0.26, 1.76], [6.72, y + 1.27, z], 'sand', { plate: 40 }),
      );
      for (let k = 0; k < 5; k++)
        f.shaft(
          [0.05, 0.05, 0.12],
          [6.64, y + 1.34, z - 0.6 + k * 0.3],
          k === 4 ? 'neon' : 'iron',
          { seg: 8 },
        );
      if (j === (i % 3 ? 2 : 1))
        for (let k = 0; k < 4; k++)
          f.shaft([0.09, 0.07, 0.36], [7.2, y + 1.65, z - 0.6 + k * 0.4], 'neon', { seg: 8 });
    }
  f.lamp(6, UP + 5, -5.6, 10, 1.6, 4);
  for (const [i, m] of MUSHROOMS.entries()) mushroom(f, m, i);
}

const wool = (colour: string) => ({ colour, metal: 0, rough: 0.95, wood: -1 });
const brass = { colour: '#c08a34', metal: 1, rough: 0.26 };
const B = 1.476;

function things(k: Kit) {
  // Cushions, in a half ring round a low brass table.
  const [x, z] = [3.6, 6.4];
  const hues = ['#6a3492', '#b04468', '#cc6424', '#c79a2e', '#3a6a8a', '#8a2a4a', '#7a3a9a'];
  for (let i = 0; i < 9; i++) {
    const a = -0.9 + (i / 8) * 3.6;
    const g = cushion(1.05, 0.42, 1.05);
    k.add(g, wool(hues[i % 7]), place(x + Math.cos(a) * 2.1, 0.2, z + Math.sin(a) * 2.1, -a, 1.25));
    if (i % 2)
      k.add(
        cushion(0.8, 0.36, 0.8),
        wool(hues[(i + 3) % 7]),
        new THREE.Matrix4()
          .makeRotationZ(-1)
          .setPosition(x + Math.cos(a) * 2.7, 0.72, z + Math.sin(a) * 2.7),
      );
  }
  const table = inAt(k, place(x, 0, z, 0, B));
  table.add(
    lathe(
      [
        [0, 0],
        [0.3, 0],
        [0.12, 0.08],
        [0.06, 0.24],
        [0.1, 0.34],
        [0.56, 0.37],
        [0.58, 0.4],
        [0, 0.4],
      ],
      36,
    ),
    brass,
  );
  table.add(
    lathe(
      [
        [0, 0],
        [0.09, 0],
        [0.14, 0.09],
        [0.1, 0.2],
        [0.04, 0.27],
        [0.05, 0.3],
        [0, 0.32],
      ],
      20,
    ),
    brass,
    0.1,
    0.4,
  );
  for (const a of [0.6, 2, 3.4, 4.6])
    table.add(
      tube(0.045, 0.032, 0.09, 12),
      { colour: '#cc6424', metal: 0, rough: 0.1, glow: 0.5, wood: -1 },
      Math.cos(a) * 0.4,
      0.445,
      Math.sin(a) * 0.4,
    );
  // Two lamps of slow wax.
  for (const [lx, lz, c] of [
    [6.6, 1.6, '#ff5a2a'],
    [6.4, 3, '#d04aff'],
  ] as const) {
    const l = inAt(k, place(lx, 0, lz, 0, B));
    l.add(
      lathe(
        [
          [0, 0],
          [0.16, 0],
          [0.09, 0.2],
          [0.11, 0.26],
          [0, 0.26],
        ],
        24,
      ),
      brass,
    );
    l.add(
      lathe(
        [
          [0, 0.26],
          [0.1, 0.26],
          [0.13, 0.4],
          [0.07, 0.84],
          [0, 0.84],
        ],
        24,
      ),
      { colour: c, metal: 0, rough: 0.08, glow: 0.55, wood: -1 },
    );
    for (let i = 0; i < 4; i++)
      l.add(
        ball(0.045 + 0.015 * (i % 2), 12),
        { colour: '#ffd08a', metal: 0, rough: 0.2, glow: 1.6, wood: -1 },
        0.03 * Math.sin(i * 2),
        0.36 + i * 0.12,
        0.09,
      );
    l.add(
      lathe(
        [
          [0, 0.98],
          [0.02, 0.98],
          [0.075, 0.83],
          [0, 0.83],
        ],
        20,
      ),
      brass,
    );
  }
  microphone(k, place(1.4, 0, 0.8, -1.7, B), 1.55);
  // Flowers of tin in a jar.
  const jar = inAt(k, place(-8.4, 0, 9.4, 0, B));
  jar.add(
    lathe(
      [
        [0, 0],
        [0.16, 0],
        [0.22, 0.2],
        [0.12, 0.42],
        [0.15, 0.48],
        [0, 0.48],
      ],
      20,
    ),
    { colour: '#3a6a8a', metal: 0, rough: 0.25, wood: -1 },
  );
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9;
    const [fx, fy, fz] = [Math.cos(a) * 0.22, 0.9 + 0.12 * (i % 3), Math.sin(a) * 0.22];
    jar.add(
      tube(0.008, 0.008, fy - 0.4, 5),
      { colour: '#4d6a2c', metal: 0, rough: 0.8, wood: -1 },
      fx * 0.8,
      (fy + 0.4) / 2,
      fz * 0.8,
    );
    for (let p = 0; p < 6; p++)
      jar.add(
        ball(0.05, 8).scale(1, 0.4, 1),
        wool(hues[i % 4]),
        fx + Math.cos(p * 1.05) * 0.07,
        fy,
        fz + Math.sin(p * 1.05) * 0.07,
      );
    jar.add(ball(0.035, 8), wool('#e8b83a'), fx, fy + 0.015, fz);
  }
}

function extras(env: THREE.Texture | null, fine: boolean): THREE.Object3D[] {
  const g = electricGuitar(shop(env, fine)).group;
  const held = new THREE.Group();
  g.rotation.z = Math.PI / 2;
  held.add(g);
  join(held);
  held.scale.setScalar(1.7);
  held.rotation.set(-0.2, -Math.PI / 2, 0, 'YXZ');
  held.position.set(6.2, 0.75, -0.2);
  return [held];
}

export const aliens: StationLook = {
  id: 'aliens',
  tones: { sand: '#c9a070', copper: '#8a4a5c', burnt: '#5a3442', iron: '#2a1c26' },
  lights: { neon: ['#ffb060', 1.25], window: ['#ff9a5a', 0.9], deep: ['#e05aa0', 0.9] },
  bike: {
    id: 'wanderer',
    coat: { ...OWN_COAT, main: '#6a2c8e', second: '#c0407a', finish: 'worn' },
  },
  build,
  things,
  extras,
  people,
};
