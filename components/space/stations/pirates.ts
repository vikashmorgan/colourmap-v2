/** Captain Hask's: the ribs of something that swam in space, hung with black and gold. A throne of fur, chests
 * that do not shut any more, and fire on both sides. */

import * as THREE from 'three';
import { inAt } from '@/components/jazz/furniture';
import { hoop, type Kit, place, tube } from '@/components/lake/kit';
import { buildCaptain } from '@/components/pirates/captain';
import { buildRecruit, type RecruitId } from '@/components/pirates/recruits';
import { OWN_COAT } from '@/lib/art/bikes';
import { type Spot, TALKER } from '@/lib/art/space-race-stations';
import type { CampForge } from '../canyon-camp';
import { carpet } from '../carpets';
import { chance } from '../mars-land';
import { barrel, fireBowl, V } from '../town-kit';
import type { Person } from './people';
import { BACK, deck, FRONT, type StationLook, UP } from './plot';

const recruit = (
  id: RecruitId,
  at: Spot,
  yaw: number,
  armed: boolean,
  late: number,
  more: Partial<Person> = {},
): Person => ({
  name: id,
  at,
  yaw,
  make: (env, fine) => {
    const v = buildRecruit(id, env, fine, armed);
    return {
      group: v.group,
      update: (t, look) => v.update(t + late, 0, look ?? 0.3 * Math.sin((t + late) * 0.5)),
    };
  },
  ...more,
});

const people: Person[] = [
  recruit('bragg', TALKER.at, TALKER.yaw, false, 0),
  {
    name: 'hask',
    at: [1.6, UP + 0.5, -2.4],
    yaw: -1.35,
    curious: true,
    make: (env, fine) => {
      const v = buildCaptain(env, fine);
      return {
        group: v.group,
        update: (t, look) => v.update(t, 0, look ?? 0.2 * Math.sin(t * 0.4)),
      };
    },
  },
  recruit('splint', [-7.6, UP, -6.4], -0.9, true, 5, { curious: true }),
  recruit('fathom', [-7.8, UP, 7.2], -1.7, true, 9, { curious: true, spare: true }),
];

const BONE = '#cbb58a';
const GOLD = '#c8922c';

function build(f: CampForge) {
  deck(f, 'burnt', 'iron', 1.8);
  const r = chance(41);
  // The ribs: five pairs, each a curve of bone that thins toward its end, and the spine they hang on.
  const ribs = [-8, -4.4, -0.8, 2.8, 6.4];
  const high = (x: number) => 11.6 - 0.025 * (x - 1) ** 2;
  f.dyed(BONE, () => {
    for (const x of ribs)
      for (const s of [-1, 1]) {
        const h = high(x);
        const line = [
          [x + 0.6, 0, s * 9.2],
          [x + 0.2, UP + 2.6, s * 10.7],
          [x, UP + 5.8, s * 9.9],
          [x, h - 1.6, s * 6.2],
          [x, h, s * 0.4],
        ] as [number, number, number][];
        for (let i = 0; i < 4; i++) {
          const part = new THREE.CatmullRomCurve3(line.map((q) => V(...q)));
          const pts = Array.from(
            { length: 5 },
            (_, j) => part.getPoint((i + j / 4) / 4).toArray() as [number, number, number],
          );
          f.pipe(pts, 0.42 - 0.05 * i, 'sand', 9);
        }
      }
    f.pipe(
      [-10.4, -6, -2, 2, 6, 9.4].map((x) => [x, high(x) + 0.2, 0]) as [number, number, number][],
      0.5,
      'sand',
      9,
    );
    for (let i = 0; i < 12; i++)
      f.box([0.6, 0.9, 1.1], [-9.8 + i * 1.7, high(-9.8 + i * 1.7) + 0.4, 0], 'sand', {
        taper: 0.4,
      });
  });
  // Two tusks where you come in, ringed with gold.
  for (const s of [-1, 1]) {
    f.dyed(BONE, () => {
      const at: [number, number, number][] = [
        [FRONT, 0, s * 6],
        [FRONT - 1.4, 3.2, s * 6.8],
        [FRONT - 1.8, 6.4, s * 6],
        [FRONT - 1, 9, s * 4.2],
      ];
      const c = new THREE.CatmullRomCurve3(at.map((q) => V(...q)));
      for (let i = 0; i < 6; i++)
        f.pipe(
          Array.from(
            { length: 4 },
            (_, j) => c.getPoint((i + j / 3) / 6).toArray() as [number, number, number],
          ),
          0.5 - 0.075 * i,
          'sand',
          10,
        );
    });
    f.dyed(GOLD, () => {
      for (const y of [1.6, 2.1])
        f.at(
          FRONT - 0.85 - (y - 1.6) * 0.3,
          y,
          s * (6.38 + (y - 1.6) * 0.3),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(s * 0.2, 0, 0.42)),
          () => f.hoop(0.54, 0.1, 0, 'sand', 0, Math.PI * 2, 24),
        );
    });
    fireBowl(f, FRONT + 1.4, s * 9.2, UP, s, { r: 0.95, rim: 1.7, high: 3 });
  }
  // Black hides stretched between the ribs, a gold band in each.
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1]) {
      const [a, b] = [ribs[i], ribs[i + 1]];
      f.sail(
        [
          V(a, high(a) - 0.3, s * 0.5),
          V(b, high(b) - 0.3, s * 0.5),
          V(b, UP + 6.2, s * 9.6),
          V(a, UP + 6.2, s * 9.6),
        ],
        0.7,
        i % 2 ? 'soot' : 'umber',
        { fine: 0.45, torn: i === 0 ? 0.5 : 0.15 },
      );
    }
  // Banners at the back, and his mark on the middle one: an eye over two crossed blades.
  for (const [i, z] of [-7, -2.4, 2.4, 7].entries()) {
    f.cloth(
      V(BACK - 1.2, 8.6, z - 1.9),
      V(BACK - 1.2, 8.6, z + 1.9),
      7,
      i % 3 ? 'soot' : 'wine',
      i + 2,
      0.3,
      { loose: 0.4 },
    );
    f.dyed(GOLD, () =>
      f.bar(V(BACK - 1.2, 8.7, z - 2.1), V(BACK - 1.2, 8.7, z + 2.1), 0.12, 'sand', 8),
    );
  }
  f.dyed(GOLD, () => {
    const c = V(BACK - 1.7, 6.6, -2.4);
    f.at(c.x, c.y, c.z, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2), () => {
      f.hoop(1.15, 0.11, 0, 'sand', 0, Math.PI * 2, 40);
      f.hoop(0.42, 0.09, 0, 'sand', 0, Math.PI * 2, 26);
    });
    for (const s of [-1, 1])
      f.bar(
        V(c.x + 0.1, c.y - 2.2, c.z - s * 1.9),
        V(c.x + 0.1, c.y + 1.9, c.z + s * 1.9),
        0.13,
        'sand',
      );
  });
  f.glowing('#ff4a14', () =>
    f.add(new THREE.SphereGeometry(0.26, 14, 10).translate(BACK - 1.75, 6.6, -2.4), 'neon'),
  );
  f.lamp(BACK - 3, 6.6, -2.4, 10, 1.6, 4);
  // His throne on a step: a seat cut from a hull, horns for its back.
  f.box([5.4, 0.5, 5.2], [3.6, UP, -2.4], 'iron', { plate: 1.6 });
  f.box([2, 1.3, 2.4], [4.6, UP + 0.5, -2.4], 'copper', { plate: 1.2 });
  f.box([0.5, 4.2, 2.6], [5.6, UP + 0.5, -2.4], 'copper', { taper: 0.9, plate: 1.2 });
  for (const s of [-1, 1]) {
    f.box([2, 0.3, 0.5], [4.5, UP + 2.4, -2.4 + s * 1.3], 'copper');
    f.box([0.4, 0.8, 0.4], [3.8, UP + 1.7, -2.4 + s * 1.3], 'copper');
    f.dyed(BONE, () => {
      const c = new THREE.CatmullRomCurve3([
        V(5.6, UP + 4.2, -2.4 + s * 1.1),
        V(5.4, UP + 5.4, -2.4 + s * 2.3),
        V(5, UP + 7, -2.4 + s * 2.2),
      ]);
      for (let i = 0; i < 4; i++)
        f.pipe(
          Array.from(
            { length: 3 },
            (_, j) => c.getPoint((i + j / 2) / 4).toArray() as [number, number, number],
          ),
          0.26 - 0.055 * i,
          'sand',
          8,
        );
    });
  }
  // Chests with their lids up, and gold that has run out over the floor.
  for (const [x, z, a, s] of [
    [5.4, 5.4, -1.9, 1.3],
    [2.8, 8, -2.5, 1],
    [6.4, 8.2, -1.7, 1.1],
  ]) {
    f.at(x, UP, z, a - Math.PI, () => {
      f.box([1.3 * s, 0.9 * s, 2 * s], [0, 0, 0], 'burnt', { plate: 0.9 });
      f.dyed(GOLD, () => {
        for (const k of [-0.7, 0.7]) f.box([1.36 * s, 0.94 * s, 0.14], [0, 0, k * s], 'sand');
        for (let i = 0; i < 46; i++) {
          const [p, q] = [r() - 0.5, r() - 0.5];
          f.at(
            p * 1.1 * s,
            (0.86 + 0.3 * (1 - 3 * (p * p + q * q))) * s,
            q * 1.8 * s,
            new THREE.Quaternion().setFromEuler(new THREE.Euler(r(), r() * 6, r())),
            () => f.shaft([0.13, 0.13, 0.03], [0, 0, 0], 'sand', { seg: 9, plate: 40 }),
          );
        }
        for (let i = 0; i < 26; i++) {
          const d = 0.8 + 1.5 * r() ** 1.6;
          f.at(-d * s, 0.02 + 0.02 * r(), (r() - 0.5) * 2.4 * s, r() * 6, () =>
            f.shaft([0.13, 0.13, 0.03], [0, 0, 0], 'sand', { seg: 9, plate: 40 }),
          );
        }
      });
      f.at(0.6 * s, 0.9 * s, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -0.5), () =>
        f.box([0.2, 1.2 * s, 2 * s], [0, 0, 0], 'burnt', { plate: 0.9 }),
      );
    });
    f.lamp(x - 0.6, UP + 1.6, z, 5, 1.2, 0);
  }
  barrel(f, 6.8, -8.2, UP);
  barrel(f, 5.4, -8.8, UP);
  barrel(f, 6.2, -8.4, UP + 1.9);
  // A great skull of the beast itself over the way in, its eyes lit.
  f.dyed(BONE, () => {
    f.turned(
      [
        [0.01, 0],
        [0.5, 0],
        [0.9, 0.7],
        [1.5, 1.7],
        [1.7, 2.6],
        [1.3, 3.4],
        [0.5, 3.8],
        [0.01, 3.8],
      ],
      [FRONT + 0.4, 9.6, 0],
      'sand',
      { seg: 20, plate: 40 },
    );
    for (const s of [-1, 1]) {
      const c = new THREE.CatmullRomCurve3([
        V(FRONT + 0.4, 12.2, s * 1.4),
        V(FRONT + 0.2, 12.8, s * 3),
        V(FRONT - 0.2, 14.4, s * 3.8),
      ]);
      for (let i = 0; i < 4; i++)
        f.pipe(
          Array.from(
            { length: 3 },
            (_, j) => c.getPoint((i + j / 2) / 4).toArray() as [number, number, number],
          ),
          0.34 - 0.07 * i,
          'sand',
          8,
        );
    }
    for (let i = 0; i < 6; i++)
      f.at(
        FRONT - 0.35,
        9.3,
        -0.5 + i * 0.2,
        new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI),
        () => f.shaft([0.09, 0.01, 0.55], [0, 0, 0], 'sand', { seg: 6 }),
      );
  });
  for (const s of [-1, 1]) {
    f.dyed('#0d0807', () =>
      f.add(new THREE.SphereGeometry(0.52, 14, 10).translate(FRONT - 0.72, 11.8, s * 0.7), 'iron'),
    );
    f.glowing('#ff5a1c', () =>
      f.add(new THREE.SphereGeometry(0.24, 12, 8).translate(FRONT - 1.16, 11.8, s * 0.72), 'neon'),
    );
  }
  f.lamp(FRONT - 1.6, 11.6, 0, 9, 1.6, 5);
  // Lamps of dull glass on chains from the spine.
  for (const [x, z] of [
    [-4.6, -4.4],
    [-4.6, 4.6],
    [1.6, 5],
  ]) {
    f.bar(V(x, 10, z), V(x, UP + 5.6, z), 0.04, 'iron', 3);
    f.shaft([0.3, 0.42, 0.7], [x, UP + 4.8, z], 'neon', { seg: 8 });
    f.shaft([0.46, 0.1, 0.3], [x, UP + 5.5, z], 'iron', { seg: 8 });
    f.lamp(x, UP + 5, z, 13, 1.9, 4);
  }
  f.at(-4.6, UP + 0.02, 0, 0.75, () => carpet(f, 6, 8.6, { seed: 9, design: 'garden' }));
}

const gold = { colour: '#c8922c', metal: 1, rough: 0.28 };
const pelt = { colour: '#4a3222', metal: 0, rough: 1, wood: -1 };
const steel = { colour: '#8a8172', metal: 1, rough: 0.3 };

function things(k: Kit) {
  // Fur over the seat and down the step: many short tufts, laid like shingles.
  const r = chance(77);
  const tuft = new THREE.ConeGeometry(0.034, 0.5, 4);
  for (let i = 0; i < (k.fine ? 2600 : 700); i++) {
    const [u, v] = [r(), r()];
    // Down the back, over the seat, over its edge and onto the step.
    const line = v * 5.4;
    const z = -2.4 + (u - 0.5) * 2.1;
    const at =
      line < 2.2
        ? [5.3, 3.6 - line, z, 0]
        : line < 3.8
          ? [5.3 - (line - 2.2), 1.86, z, 1]
          : [3.62 - (line - 3.8) * 0.3, 1.8 - (line - 3.8) * 0.8, z, 0];
    const m = new THREE.Matrix4()
      .makeRotationFromEuler(
        new THREE.Euler(
          (r() - 0.5) * 0.9,
          r() * 6,
          Math.PI - 0.45 - (at[3] ? 0.9 : 0) + (r() - 0.5) * 0.5,
        ),
      )
      .setPosition(at[0], at[1], at[2]);
    k.add(tuft, i % 4 ? pelt : { ...pelt, colour: '#6e4c30' }, m);
  }
  // A rack of blades and rays by the way in.
  const rack = inAt(k, place(-0.6, 0, -9.2, 0, 1.476));
  for (const y of [0.5, 1.3])
    rack.add(
      tube(0.03, 0.03, 2.4, 8).rotateZ(Math.PI / 2),
      { colour: '#4a2c18', metal: 0, rough: 0.6, wood: 1 },
      0,
      y,
    );
  for (const x of [-1.15, 1.15])
    rack.add(
      tube(0.045, 0.045, 1.5, 8),
      { colour: '#4a2c18', metal: 0, rough: 0.6, wood: 1 },
      x,
      0.75,
    );
  for (let i = 0; i < 6; i++) {
    const x = -0.9 + i * 0.36;
    const g = new THREE.CylinderGeometry(0.012, 0.045, 1.25, 4).scale(1, 1, 0.3);
    rack.put(g, steel, new THREE.Matrix4().makeRotationX(-0.12).setPosition(x, 1.1, 0.08));
    rack.add(hoop(0.09, 0.02, 14), gold, x, 0.46, 0.15);
    rack.add(
      tube(0.024, 0.024, 0.26, 8),
      { colour: '#2a1712', metal: 0, rough: 0.6, wood: -1 },
      x,
      0.33,
      0.16,
    );
  }
}

export const pirates: StationLook = {
  id: 'pirates',
  tones: { sand: '#a8906a', copper: '#5e3a26', burnt: '#3f2b20', iron: '#1e1613' },
  lights: { neon: ['#ffa040', 1.25], window: ['#ff9434', 0.9], deep: ['#ff4a14', 0.9] },
  bike: {
    id: 'bagger',
    coat: { ...OWN_COAT, main: '#231a16', second: '#b98a3c', pipes: 'dragon', finish: 'clean' },
  },
  build,
  things,
  people,
};
