/** The miners': a hole in the ground with a roof on it. A headframe of old beams, rails coming out of the
 * dark, a cart of glowing ore, lanterns, and the little ones helping Stoker with the bike. */

import * as THREE from 'three';
import { MINERS } from '@/components/canyon/miners';
import { buildStoker } from '@/components/canyon/stoker';
import { cart } from '@/components/insides/racer-parts';
import { box, inAt, lathe } from '@/components/jazz/furniture';
import { type Kit, place, tube } from '@/components/lake/kit';
import type { RobotChoice } from '@/components/mothership/rebel-robot';
import { smallRobot } from '@/components/small-robots/robot';
import { OWN_COAT } from '@/lib/art/bikes';
import { SMALL_ROBOTS } from '@/lib/art/small-robots';
import { type Spot, TALKER } from '@/lib/art/space-race-stations';
import type { CampForge } from '../canyon-camp';
import { chance } from '../mars-land';
import { barrel, crate, V } from '../town-kit';
import { AKIMBO, idle, type Person, robot, STAND } from './people';
import { BACK, deck, FRONT, HALF_WIDE, type StationLook, UP } from './plot';

type Small = (typeof SMALL_ROBOTS)[number]['id'];
/** A little one: waits, looks about, or goes to and fro between two places. */
const little = (id: Small, at: Spot, yaw: number, walk = 0, big = 1.25): Person => ({
  name: id,
  at,
  yaw,
  big,
  make: (env) => {
    const v = smallRobot(
      (SMALL_ROBOTS.find((r) => r.id === id) ?? SMALL_ROBOTS[0]).build,
      env,
      false,
    );
    const group = new THREE.Group();
    group.add(v.group);
    let gone = 0;
    return {
      group,
      update(t, _look, dt) {
        // Out for a while, a rest, and back again.
        const k = walk ? Math.sin(t * 0.32 + at[2]) : 0;
        const go =
          Math.min(1, Math.max(0, (Math.abs(Math.cos(t * 0.32 + at[2])) - 0.35) * 3)) *
          (walk ? 1 : 0);
        const to = Math.max(-0.8, Math.min(0.8, k * 1.2)) * walk;
        const speed = Math.abs(to - v.group.position.z) / Math.max(dt, 1e-3);
        gone += Math.min(speed, 1.2) * dt;
        if (walk) {
          v.group.rotation.y = Math.cos(t * 0.32 + at[2]) > 0 ? 0 : Math.PI;
          v.group.position.z = to;
        }
        v.show({ phase: gone * 1.6, speed: go * 0.6, go, t: t + at[0] });
      },
    };
  },
});

const M = MINERS as Record<keyof typeof MINERS, RobotChoice>;
const people: Person[] = [
  {
    name: 'lamp',
    at: TALKER.at,
    yaw: TALKER.yaw,
    make: robot(M.lamp, { pose: idle(STAND) }),
  },
  {
    name: 'stoker',
    at: [-1.9, UP, 3],
    yaw: -2.3,
    make: (env, fine) => {
      const v = buildStoker(env, fine);
      return {
        group: v.group,
        update: (t, look) => v.update(t, 0, (look ?? 0.25 * Math.sin(t * 0.7)) * 0.8),
      };
    },
  },
  {
    name: 'hardhat',
    at: [-7.4, UP, -6],
    yaw: -0.9,
    make: robot(M.hardhat, { pose: idle(AKIMBO, 3) }),
    curious: true,
  },
  {
    name: 'box',
    at: [2.2, UP, -6.4],
    yaw: -1.2,
    make: robot(M.box, { pose: idle(STAND, 6) }),
    curious: true,
    spare: true,
  },
  little('soot', [-3.2, UP, -1.9], -0.6),
  little('dibs', [-7.9, UP, -1.2], 1.1),
  little('tock', [-0.4, UP, -3.4], 0.4, 1.2),
  { ...little('grub', [0.6, UP, 7.4], -2.3, 1.5), spare: true },
  { ...little('lug', [-8, UP, 7.6], -1.4), spare: true },
  { ...little('wick', [3.6, UP, 0.6], -1.7, 1), spare: true },
];

function build(f: CampForge) {
  deck(f, 'burnt', 'iron', 1.3);
  // Planks, each as old as the next and none quite as long.
  const r = chance(5);
  for (let i = 0; i < 15; i++)
    f.box(
      [18.6 + r(), 0.12, 1.26],
      [0.3 * (r() - 0.5), UP - 0.02 + 0.03 * r(), -10.2 + i * 1.46],
      i % 3 ? 'copper' : 'burnt',
      { plate: 5 },
    );
  // A hill of spoil behind, the mouth of the mine in it, dark, with beams.
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    f.at(BACK + 0.4 + 1.6 * r(), UP + Math.sin(a) * 6.4, Math.cos(a) * 7.6, r() * 3, () =>
      f.shaft([4.2, 1.2, 4 + r()], [0, -3.6, 0], 'iron', { seg: 7, plate: 9 }),
    );
  }
  f.dyed('#060403', () => f.box([0.4, 6.6, 7], [BACK - 0.9, UP, 0], 'iron'));
  for (const s of [-1, 1]) {
    f.bar(V(BACK - 1.6, UP, s * 3.9), V(BACK - 1.6, UP + 6.9, s * 3.1), 0.75, 'copper');
    f.bar(V(BACK - 1.7, UP + 4.6, s * 3.4), V(BACK - 1.7, UP + 6.9, s * 1.4), 0.4, 'burnt');
  }
  f.box([1, 0.9, 9], [BACK - 1.6, UP + 6.7, 0], 'copper', { plate: 4 });
  for (const x of [1.6, 3.2]) {
    f.glowing('#ff7a22', () =>
      f.add(
        new THREE.SphereGeometry(0.16, 8, 6).translate(BACK - 0.6, UP + 1.6 + x, x - 2.4),
        'neon',
      ),
    );
  }
  // The headframe over it all: four legs, two wheels, the rope going down into the dark.
  const top = 15.5;
  for (const s of [-1, 1]) {
    f.bar(V(1.5, UP, s * 5.2), V(4.6, top, s * 1.7), 0.62, 'burnt');
    f.bar(V(BACK - 0.6, UP, s * 5.2), V(6.6, top, s * 1.7), 0.62, 'burnt');
    for (const [a, b] of [
      [0.24, 0.5],
      [0.5, 0.76],
    ])
      for (const [p, q] of [
        [a, b],
        [b, a],
      ])
        f.bar(
          V(1.5 + 3.1 * p, UP + (top - UP) * p, s * (5.2 - 3.5 * p)),
          V(BACK - 0.6 - 2.8 * q, UP + (top - UP) * q, s * (5.2 - 3.5 * q)),
          0.26,
          'iron',
        );
  }
  for (const [u, w] of [
    [0.36, 7.9],
    [0.68, 5.6],
  ])
    f.bar(
      V(1.5 + 3.1 * u, UP + (top - UP) * u, -w / 2),
      V(1.5 + 3.1 * u, UP + (top - UP) * u, w / 2),
      0.4,
      'burnt',
    );
  f.box([4.4, 0.4, 5.2], [5.6, top, 0], 'copper', { plate: 1.4 });
  for (const z of [-0.8, 0.8]) {
    f.at(
      5.6,
      top + 2.4,
      z,
      new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2),
      () => {
        f.hoop(2, 0.16, 0, 'iron', 0, Math.PI * 2, 34);
        f.hoop(1.84, 0.07, 0, 'sand', 0, Math.PI * 2, 34);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI;
          f.bar(
            V(Math.cos(a) * 1.9, 0, Math.sin(a) * 1.9),
            V(-Math.cos(a) * 1.9, 0, -Math.sin(a) * 1.9),
            0.09,
            'iron',
          );
        }
        f.shaft([0.3, 0.3, 0.7], [0, -0.35, 0], 'sand', { seg: 12 });
      },
    );
    f.bar(V(7.5, top + 2.2, z), V(BACK - 1.1, UP + 5.8, z), 0.06, 'iron', 4);
    f.bar(V(5.6, top, z + 0.5), V(5.6, top + 2.6, z + 0.4), 0.22, 'burnt');
  }
  // Patched tin over the left half, a hide over the right.
  for (let i = 0; i < 5; i++)
    f.at(
      -3.6 + 0.2 * r(),
      UP + 7.2 + 0.5 * r(),
      -9.3 + i * 1.9,
      new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2 - 0.16),
      () => f.sheet(1.95, 9.6, [0, -4.8, 0], i % 2 ? 'copper' : 'burnt', 0.5),
    );
  for (const x of [FRONT + 1.2, 0.8])
    for (const z of [-10, -3]) f.bar(V(x, 0, z), V(x, UP + (x < 0 ? 6.4 : 7.7), z), 0.26, 'burnt');
  f.sail(
    [
      V(FRONT + 1.4, UP + 5.4, 2.4),
      V(FRONT + 1.4, UP + 5.2, 10),
      V(3, UP + 8, 10),
      V(2.8, UP + 8.6, 2.2),
    ],
    1.1,
    'umber',
    { fine: 0.6, torn: 0.35 },
  );
  for (const [x, y, z] of [
    [FRONT + 1.4, UP + 5.3, 10],
    [FRONT + 1.4, UP + 5.5, 2.4],
    [3, UP + 8, 10],
  ])
    f.bar(V(x, 0, z), V(x, y + 0.4, z), 0.24, 'burnt');
  // Rails out of the mouth and past the bike.
  for (const s of [-1, 1]) f.box([14.4, 0.16, 0.14], [1.6, UP + 0.14, 7.2 + s * 0.72], 'sand');
  for (let i = 0; i < 13; i++) f.box([0.34, 0.14, 2.2], [-5 + i * 1.1, UP + 0.02, 7.2], 'burnt');
  // Lanterns everywhere: on the posts, on a rope, on the floor.
  const lantern = (x: number, y: number, z: number, power = 1.5) => {
    f.shaft([0.26, 0.26, 0.09], [x, y, z], 'iron', { seg: 10 });
    f.shaft([0.17, 0.17, 0.42], [x, y + 0.09, z], 'neon', { seg: 10 });
    f.shaft([0.28, 0.08, 0.24], [x, y + 0.51, z], 'iron', { seg: 10 });
    f.lamp(x, y + 0.3, z, 11, power, 2.8);
  };
  lantern(FRONT + 0.8, UP + 4.6, -10, 1.8);
  lantern(FRONT + 0.8, UP + 4.4, 2.4, 1.8);
  lantern(FRONT + 0.8, UP + 4.2, 10, 1.8);
  lantern(-7.4, UP, 9.2);
  lantern(1.8, UP + 1.9, -8.2);
  lantern(BACK - 2.6, UP + 4.8, 3.2, 2);
  lantern(BACK - 2.6, UP + 4.8, -3.2, 2);
  for (const z of [-7.4, -4.6, -1.8]) {
    f.bar(V(-3.6, UP + 7, z), V(-3.6, UP + 5, z), 0.03, 'iron', 3);
    lantern(-3.6, UP + 4.4, z, 1.6);
  }
  // Glowing ore: heaped by the mouth, and in the cart (things).
  const ore = (x: number, y: number, z: number, n: number, wide: number, big: number) => {
    for (let i = 0; i < n; i++) {
      const [a, d] = [r() * 6.3, Math.sqrt(r()) * wide];
      const s = big * (0.5 + r());
      f.at(
        x + Math.cos(a) * d,
        y + (wide - d) * 0.35,
        z + Math.sin(a) * d,
        new THREE.Quaternion().setFromEuler(
          new THREE.Euler((r() - 0.5) * 1.6, r() * 6, (r() - 0.5) * 1.6),
        ),
        () =>
          f.glowing(i % 3 ? '#ffb02a' : '#ff7414', () =>
            f.turned(
              [
                [0.01, 0],
                [0.32 * s, 0.2 * s],
                [0.26 * s, 1.2 * s],
                [0.01, 1.7 * s],
              ],
              [0, 0, 0],
              i % 4 ? 'neon' : 'sand',
              { seg: 6 },
            ),
          ),
      );
    }
  };
  ore(6.8, UP, -6.8, 22, 1.7, 0.75);
  f.lamp(6.4, UP + 1.6, -6.4, 11, 2.2, 7);
  ore(1.2, UP + 1.7, 7.2, 11, 0.75, 0.5);
  f.lamp(1.2, UP + 2.6, 7.2, 8, 1.6, 5);
  barrel(f, 0.2, -9.6, UP);
  barrel(f, 1.7, -9.8, UP);
  crate(f, -8.2, -8.8, 1.3, 0.4, UP);
  crate(f, -7, 9.4, 1.1, 0.2, UP);
  // Picks stuck in a beam by the way in.
  f.bar(V(FRONT + 0.7, UP + 1.3, -10), V(FRONT + 0.7, UP + 1.3, -6.6), 0.2, 'burnt');
  for (const z of [-9.4, -8.4, -7.4]) {
    f.bar(V(FRONT + 0.5, UP, z), V(FRONT + 0.75, UP + 2.4, z + 0.15), 0.08, 'copper', 6);
    f.pipe(
      [
        [FRONT + 0.75, UP + 2.05, z - 0.6],
        [FRONT + 0.76, UP + 2.42, z + 0.15],
        [FRONT + 0.75, UP + 2.05, z + 0.9],
      ],
      0.06,
      'sand',
      5,
    );
  }
  f.lamp(-2, UP + 5, 0, 16, 1, 0);
}

const iron = { colour: '#4a3a30', metal: 0.8, rough: 0.55 };
const wood = { colour: '#6b3e20', metal: 0, rough: 0.6, wood: 1 };

function things(k: Kit) {
  cart(k, place(1.2, 0.2, 7.2, Math.PI / 2, 1.9), 1, {
    colour: '#5a3a28',
    metal: 0.7,
    rough: 0.55,
  });
  // A bench of thick wood with an anvil and every spanner they own.
  const b = inAt(k, place(4.6, 0, -2.6, -1.4, 1.476));
  b.add(box(2.2, 0.12, 0.8), wood, 0, 0.8);
  for (const x of [-0.95, 0.95])
    for (const z of [-0.28, 0.28]) b.add(box(0.13, 0.76, 0.13), wood, x, 0.38, z);
  b.add(box(0.5, 0.12, 0.2), iron, -0.6, 1.08);
  b.add(box(0.26, 0.18, 0.14), iron, -0.6, 0.95);
  b.add(new THREE.ConeGeometry(0.09, 0.3, 10).rotateZ(Math.PI / 2), iron, -0.98, 1.08);
  for (let i = 0; i < 6; i++)
    b.add(
      box(0.05, 0.03, 0.3 + 0.05 * (i % 3)),
      iron,
      0.1 + i * 0.13,
      0.875,
      0.05,
      0.2 * Math.sin(i * 4),
    );
  b.add(
    lathe(
      [
        [0, 0],
        [0.1, 0],
        [0.12, 0.06],
        [0.12, 0.2],
        [0.05, 0.27],
        [0.05, 0.32],
        [0, 0.32],
      ],
      18,
    ),
    { colour: '#b9812f', metal: 1, rough: 0.4 },
    0.95,
    0.86,
    -0.2,
  );
  b.add(tube(0.012, 0.012, 0.2, 6).rotateZ(1), iron, 1.1, 1.05, -0.2);
}

export const miners: StationLook = {
  id: 'miners',
  tones: { sand: '#a08a68', copper: '#6d452a', burnt: '#4a3222', iron: '#2a1e18' },
  lights: { neon: ['#ffb347', 1.3], window: ['#ff9a34', 0.9], deep: ['#ff6a14', 0.9] },
  bike: {
    id: 'nomad',
    coat: { ...OWN_COAT, main: '#6b3a24', second: '#4c4038', nose: 'borer', finish: 'worn' },
  },
  build,
  things,
  people,
};
