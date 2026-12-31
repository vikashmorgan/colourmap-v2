/**
 * What the miners left in the cave (docs/specs/drive-canyon-race.md, "Closer to his pictures"):
 * white capsules lying along the walls with gold light inside, six-wheeled rovers parked by them,
 * and small lamps on wires all along the ceiling. Asked 2026-12-27 with pictures of such a cave.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { BLACK } from '@/lib/art/space-canyon-dark';
import { orderAt } from '@/lib/art/space-canyon-frames';
import { CAVE, canyonHalf, HALL, SHACK, type Side } from '@/lib/art/space-canyon-land';
import { beside, settle, under, V } from './canyon-mine';
import { Forge, halos, type Tone } from './copper';
import { AIR } from './mars-air';
import { chance } from './mars-land';
import { later } from './slices';

const TAU = Math.PI * 2;
const ALONG = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2);
const AXLE = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2);

/** White paint, dusty and worn at the seams. */
export const WHITE: Record<Tone, string> = {
  sand: '#ded6c6',
  copper: '#bfb29c',
  burnt: '#7a6a58',
  iron: '#33291f',
};

/** Where each lies: metres along, side, how it is turned, how wide. */
export const CAPSULES: { s: number; side: Side; turn: number; r: number }[] = [
  { s: CAVE.from + 40, side: 1, turn: 0.18, r: 5.4 },
  { s: CAVE.from + 66, side: 1, turn: -0.1, r: 4.6 },
  { s: CAVE.from + 92, side: 1, turn: 0.3, r: 5 },
  { s: CAVE.from + 252, side: 1, turn: 0.12, r: 5.2 },
  { s: CAVE.from + 280, side: 1, turn: -0.22, r: 4.4 },
  { s: CAVE.from + 306, side: 1, turn: 0.1, r: 5.4 },
  { s: 5178, side: -1, turn: -0.15, r: 5 },
  { s: 5206, side: -1, turn: 0.2, r: 5.6 },
];

/** Where the rovers stand. */
export const ROVERS: { s: number; side: Side; out: number; turn: number }[] = [
  { s: CAVE.from + 116, side: 1, out: 6, turn: 0.5 },
  { s: CAVE.from + 232, side: 1, out: 6, turn: -0.4 },
  { s: 5232, side: -1, out: 6, turn: 0.7 },
  { s: 5240, side: 1, out: 7, turn: 2.6 },
  { s: SHACK.s - 58, side: SHACK.side, out: 9, turn: 0.9 },
];

/** One capsule along z, its round lit door toward -x: rings of white shell, dark between them. */
export function capsule(f: Forge, r: number, seed: number) {
  const long = r * 3.4;
  const n = 5;
  f.at(0, r * 0.82, -long / 2, ALONG, () => {
    f.shaft([r * 0.93, r * 0.93, long], [0, 0, 0], 'iron', { seg: 30 });
    for (let k = 0; k < n; k++) {
      const y = (k * long) / n + 0.25;
      const h = long / n - 0.5;
      f.turned(
        [
          [r * 0.93, y],
          [r, y + 0.25],
          [r, y + 0.25],
          [r, y + h - 0.25],
          [r, y + h - 0.25],
          [r * 0.93, y + h],
        ],
        [0, 0, 0],
        k % 2 ? 'copper' : 'sand',
        { seg: 34, plate: 3 },
      );
    }
    for (const k of [0, 1]) {
      // Its round ends, stepped, with a small window in each.
      const q = k ? 1 : -1;
      const y = k * long;
      const run: [number, number][] = [
        [r * 0.97, y],
        [r * 0.9, y + q * r * 0.24],
        [r * 0.66, y + q * r * 0.44],
        [r * 0.4, y + q * r * 0.52],
        [r * 0.4, y + q * r * 0.52],
        [r * 0.36, y + q * r * 0.44],
      ];
      f.turned(k ? run : [...run].reverse(), [0, 0, 0], 'sand', { seg: 34, plate: 3 });
      f.shaft([r * 0.36, r * 0.36, 0.3], [0, y + q * r * 0.45 - 0.15, 0], 'window', { seg: 20 });
      f.hoop(r * 0.4, 0.14, y + q * r * 0.52, 'burnt', 0, TAU, 22);
    }
  });
  // The way in: a thick white collar, and the gold room behind it.
  f.at(
    -r * 0.84,
    r * 0.86,
    0,
    new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2),
    () => {
      f.turned(
        [
          [r * 0.56, 0],
          [r * 0.56, r * 0.34],
          [r * 0.56, r * 0.34],
          [r * 0.72, r * 0.34],
          [r * 0.72, r * 0.34],
          [r * 0.78, -r * 0.2],
        ],
        [0, 0, 0],
        'sand',
        { seg: 32, plate: 2 },
      );
      f.shaft([r * 0.57, r * 0.57, 0.3], [0, r * 0.16, 0], 'window', { seg: 28 });
      f.hoop(r * 0.53, r * 0.035, r * 0.3, 'neon', 0, TAU, 32);
    },
  );
  // What stands in that room, dark against its light.
  const c = chance(seed);
  for (let k = 0; k < 3; k++)
    f.box([0.2, r * (0.3 + 0.4 * c()), r * 0.16], [-r * 1.05, r * 0.36, (k - 1) * r * 0.3], 'iron');
  f.lamp(-r * 1.7, r * 0.9, 0, r * 6.5, 1.8, r * 2.6);
  // Feet, pipes on its back, a step at the door.
  for (const z of [-long * 0.36, long * 0.36])
    f.box([r * 1.7, r * 0.5, 1.2], [0, -0.6, z], 'burnt', { taper: 0.8, plate: 2 });
  f.box([r * 0.7, 0.4, r * 1.1], [-r * 1.4, 0, 0], 'burnt', { plate: 2 });
  f.pipe(
    [
      [r * 0.3, r * 1.74, -long * 0.45],
      [r * 0.3, r * 1.9, -long * 0.3],
      [r * 0.3, r * 1.9, long * 0.3],
      [r * 0.5, r * 1.6, long * 0.48],
      [r * 1.1, r * 0.4, long * 0.54],
    ],
    0.26,
    'burnt',
    7,
  );
  f.box([1.6, 1, 2.4], [-r * 0.1, r * 1.78, long * 0.1], 'copper', { plate: 1 });
  f.bar(V(0.4, r * 1.7, -long * 0.2), V(0.4, r * 2.6, -long * 0.2), 0.12, 'iron');
}

/** A rover, its front along +z: six fat wheels on rocking arms, an open cab, lamps, a load behind. */
export function rover(f: Forge) {
  for (const x of [-2.1, 2.1]) {
    for (const z of [-3.2, 0, 3.2]) {
      f.at(x + (x > 0 ? 0.55 : -0.55), 1.15, z, AXLE, () => {
        f.turned(
          [
            [0.5, -0.55],
            [1, -0.55],
            [1.15, -0.3],
            [1.15, 0.3],
            [1, 0.55],
            [0.5, 0.55],
          ],
          [0, 0, 0],
          'iron',
          { seg: 18, plate: 1 },
        );
        f.shaft([0.55, 0.55, 0.7], [0, -0.35, 0], 'copper', { seg: 10 });
      });
      f.bar(V(x, 1.15, z), V(x * 0.8, 2.3, z * 0.55), 0.24, 'burnt');
    }
    f.bar(V(x * 0.8, 2.3, -2), V(x * 0.8, 2.3, 2), 0.3, 'burnt');
  }
  f.box([3, 0.7, 7.6], [0, 2, 0], 'burnt', { plate: 1.6 });
  f.box([2.9, 1.5, 2.4], [0, 2.7, 2.3], 'sand', { taper: 0.85, plate: 1.4 });
  f.box([2.4, 0.9, 0.2], [0, 3, 3.5], 'deep');
  for (const x of [-1.2, 1.2]) {
    f.bar(V(x, 2.7, 1), V(x, 5, 0.7), 0.13, 'iron');
    f.bar(V(x, 5, 0.7), V(x, 4.2, 3), 0.13, 'iron');
    f.box([0.5, 0.5, 0.3], [x, 2.4, 3.8], 'window');
  }
  f.box([2.7, 0.14, 2.6], [0, 4.9, -0.2], 'copper', { plate: 1 });
  f.box([1.8, 1.3, 0.5], [0, 2.7, 0.2], 'iron');
  // Its load: two flasks and a coil.
  for (const x of [-0.75, 0.75])
    f.at(x, 3.3, -3.6, ALONG, () =>
      f.shaft([0.62, 0.62, 2.6], [0, 0, 0], 'sand', { seg: 14, plate: 1 }),
    );
  f.bar(V(0.9, 5, -1.3), V(1.1, 7.6, -1.6), 0.07, 'iron');
  f.lamp(0, 2.8, 5.6, 14, 1, 4);
}

/** Small lamps on two wires along the ceiling, where no frames hold it, but not in the yellow hall. */
function lamps(f: Forge) {
  const every = 11;
  for (const u of [-0.2, 0.16])
    for (let s = CAVE.from + 12; s < BLACK.from; s += every) {
      if (s + every > HALL.from - 25 && s < HALL.to + 25) continue;
      // Where frames hold the roof the lamps hang on those, in rows.
      if (orderAt(s) > 0.5) continue;
      const [a, b] = [under(s, u, 2.2), under(s + every, u, 2.2)];
      f.cable(a, b, 1.1, 0.07);
      f.shaft([0.3, 0.42, 0.7], [a[0], a[1] - 0.9, a[2]], 'neon', { seg: 7 });
      if (Math.round(s / every) % 2) f.lamp(a[0], a[1] - 1, a[2], 13, 0.8, 3.4);
    }
}

export function capsulesView(): THREE.Group {
  const group = new THREE.Group();
  const spills: Forge['spills'] = [];
  const lot = (name: string, build: (f: Forge) => void) =>
    later(() => {
      const f = new Forge(false, WHITE);
      build(f);
      spills.push(...settle(group, f, name));
    });
  // Two halves of the cave, so only the near one is drawn.
  for (const near of [true, false])
    lot('capsules', (f) =>
      CAPSULES.forEach((c, i) => {
        if (c.s < HALL.from !== near) return;
        // Its door looks at the way.
        const turn = c.turn + (c.side < 0 ? Math.PI : 0);
        beside(f, c.s, c.side * (canyonHalf(c.s) + c.r + 4.5), -0.6, turn, () =>
          capsule(f, c.r, 70 + i),
        );
      }),
    );
  ROVERS.forEach((q) =>
    lot('rover', (f) =>
      beside(f, q.s, q.side * (canyonHalf(q.s) + q.out), 0, q.turn, () => rover(f)),
    ),
  );
  lot('ceiling', lamps);
  later(() => group.add(halos(spills, AIR.uAirT)));
  group.position.y = MARS_GROUND;
  return group;
}
