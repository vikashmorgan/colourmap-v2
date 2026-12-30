/**
 * The big cable car over the canyon race (docs/specs/drive-canyon-race.md, "The cable car"): a house
 * of old painted plates on each wall, two thick ropes between them, and one cabin longer than
 * three vans, that takes the communists' shift over the way. You see it as the mine throws you out.
 * Where it all is: lib/art/space-canyon-cable.ts.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import {
  CABIN,
  CABLE,
  CABLE_LONG,
  cabinAt,
  cableClock,
  houseAt,
  ROPE_UP,
  ropeAt,
  SEEN_AT,
} from '@/lib/art/space-canyon-cable';
import { canyonAt, type Side } from '@/lib/art/space-canyon-land';
import { CampForge, settleCamp } from './canyon-camp';
import { oldPaint, STAR_RED, star } from './canyon-commune';
import { beside, V } from './canyon-mine';
import { type Forge, halos } from './copper';
import { AIR } from './mars-air';
import { later } from './slices';

const HALF = Math.PI / 2;
/** Its first red, bleached by the sun, and the cream round its windows. */
const CABIN_RED = '#9c4a34';
const CREAM = '#c9b48c';

/** A house on the wall, its mouth toward the way (-x), its floor at y 0. */
function house(f: CampForge, seed: number) {
  const [w, h] = [22, 24];
  const x = -CABLE.reach + 1;
  // The floor on its struts, the hall, and the open mouth with light in it.
  f.box([44, 2.4, w + 6], [x + 21, -2.4, 0], 'iron', { plate: 4 });
  for (const z of [-w / 2, 0, w / 2])
    for (const [out, low] of [
      [x + 2, 30],
      [x + 10, 19],
    ])
      f.bar(V(out, -2, z), V(12, -low, z), 1.3, 'iron');
  f.box([36, h, 2.4], [x + 21, 0, -w / 2], 'burnt', { plate: 4 });
  f.box([36, h, 2.4], [x + 21, 0, w / 2], 'burnt', { plate: 4 });
  f.box([1, h - 1, w - 2], [x + 14, 0, 0], 'window');
  for (const z of [-6, 0, 6]) f.box([1.4, h, 0.9], [x + 13.4, 0, z], 'iron');
  f.box([40, 4, w + 4], [x + 21, h, 0], 'copper', { plate: 4 });
  f.box([30, 5, w * 0.7], [x + 23, h + 4, 0], 'burnt', { taper: 0.82, plate: 4 });
  f.dyed(CREAM, () => f.box([0.8, 2, w + 4.4], [x + 0.8, h + 1, 0], 'copper', { plate: 3 }));
  for (const z of [-w / 2 - 1.3, w / 2 + 1.3])
    for (let i = 0; i < 4; i++) f.box([3.2, 6, 0.4], [x + 9 + i * 6, 9, z], 'window');
  star(f, 4.6, x + 0.2, h + 9, 0);
  // The wheel the ropes run round, lying in the mouth, and the great one that turns it, on the wall.
  f.at(x + 9, ROPE_UP - 0.6, 0, 0, () => {
    f.hoop(CABLE.half, 0.7, 0, 'copper', 0, Math.PI * 2, 32);
    f.round(6, () => f.bar(V(0, 0, 0), V(CABLE.half, 0, 0), 0.4, 'iron'));
    f.shaft([1.1, 1.1, ROPE_UP], [0, -ROPE_UP + 1, 0], 'iron', { seg: 12 });
  });
  const upright = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);
  for (const k of [-1, 1])
    f.at(x + 15, h + 2, k * (w / 2 + 3), upright, () => {
      f.hoop(8, 0.8, 0, 'copper', 0, Math.PI * 2, 40);
      f.round(8, () => f.bar(V(0.6, 0, 0), V(8, 0, 0), 0.36, 'iron'));
      f.shaft([1.3, 1.3, 2.4], [0, -1.2, 0], 'iron', { seg: 14 });
    });
  // Red cloth down from the floor's edge, on both sides of the mouth.
  for (const k of [-1, 1])
    f.cloth(V(x - 0.6, 0, k * 8), V(x - 0.6, 0, k * 12), 17, 'madder', seed + k, 0.12, {
      loose: 0.3,
    });
  f.lamp(x - 3, h - 2, 0, 46, 2.4, 14);
  for (const k of [-1, 1]) f.lamp(x - 1, 1.5, k * 12, 20, 1.2, 6);
}

/** The cabin, hung from the ropes' height at y 0, long across the way (x). */
export function cabin(f: CampForge) {
  const { long, high, drop } = CABIN;
  const w = 11.5;
  const floor = -drop - high;
  // The carriage on both ropes, and the arms down to the roof.
  for (const z of [-CABLE.half, CABLE.half]) {
    f.box([22, 1.5, 1.1], [0, 0.5, z], 'iron', { plate: 3 });
    for (let i = 0; i < 6; i++)
      f.at(-9.2 + i * 3.7, 0.75, z, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF), () =>
        f.shaft([1, 1, 0.7], [0, -0.35, 0], 'copper', { seg: 12 }),
      );
    for (const x of [-8, 8]) f.bar(V(x, 0.6, z), V(x * 1.25, -drop + 0.4, z * 0.62), 0.6, 'iron');
  }
  for (const x of [-8, 8]) f.bar(V(x, 0.8, -CABLE.half), V(x, 0.8, CABLE.half), 0.7, 'iron');
  // The body: a red belly, a cream band of windows, a red roof, all of it round at both ends.
  const body = (len: number, y: number, h: number, wide: number, taper = 1) =>
    f.box([len, h, wide], [0, y, 0], 'copper', { plate: 3, taper });
  f.dyed(CABIN_RED, () => {
    body(long, floor, 4.6, w);
    body(long - 0.4, floor + 10.3, 2.7, w - 0.2, 0.92);
    for (const k of [-1, 1])
      f.box([1.8, 4.4, w * 0.72], [k * (long / 2 + 0.7), floor, 0], 'copper');
  });
  f.dyed(CREAM, () => {
    body(long - 0.6, floor + 4.6, 0.9, w + 0.3);
    body(long - 0.6, floor + 9.5, 0.9, w + 0.3);
  });
  f.box([long - 1.4, 4.1, w - 0.8], [0, floor + 5.45, 0], 'window');
  for (const z of [-w / 2, w / 2])
    for (let i = 0; i <= 11; i++)
      f.box([0.6, 4.4, 0.6], [(i / 11 - 0.5) * (long - 1.4), floor + 5.3, z * 0.96], 'iron');
  for (const k of [-1, 1])
    for (const z of [-4.6, 0, 4.6])
      f.box([0.6, 4.4, 0.6], [k * (long / 2 - 0.7), floor + 5.3, z], 'iron');
  f.box([long * 0.8, 0.7, w * 0.7], [0, floor - 0.7, 0], 'iron', { plate: 3 });
  // On the roof: a rail and what they take along. Under it: a line of red light.
  for (const [x, len, h] of [
    [-14, 6, 2.2],
    [-1, 7, 1.4],
    [14, 6, 2.6],
  ])
    f.box([len, h, 3.4], [x, -drop, 0], 'burnt', { plate: 1.6 });
  f.glowing(STAR_RED, () => {
    for (const z of [-w * 0.36, w * 0.36])
      f.box([long * 0.8, 0.25, 0.3], [0, floor - 0.9, z], 'neon');
  });
  for (const [z, turn] of [
    [w / 2 + 0.25, HALF],
    [-w / 2 - 0.25, -HALF],
  ])
    f.at(0, floor + 2.3, z, turn, () => star(f, 1.9, 0, 0, 0));
  for (const k of [-1, 1]) f.lamp(k * (long / 2 + 2), floor + 3.4, 0, 28, 1.5, 8);
}

export interface CableView {
  group: THREE.Group;
  /** `place` is how far round the loop you race, or null. */
  update(dt: number, place: number | null): void;
}

export function cableView(): CableView {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const spills: Forge['spills'] = [];
  later(() => {
    const f = new CampForge(oldPaint(4));
    for (const side of [1, -1] as Side[]) {
      const { off, up } = houseAt(side);
      beside(f, CABLE.s, off, up, side > 0 ? 0 : Math.PI, () => house(f, 40 + side), true);
    }
    for (const [k, t, low] of [
      [-CABLE.half, 0.34, 0],
      [CABLE.half, 0.34, 0],
      [0, 0.16, 0.8],
    ])
      f.pipe(
        Array.from({ length: 15 }, (_, i) => {
          const [x, y, z] = ropeAt(-0.04 + (i / 14) * 1.08, k);
          return [x, y - low, z];
        }),
        t,
        'iron',
        5,
      );
    spills.push(...settleCamp(group, f, 'cable'));
  });
  later(() => group.add(halos(spills, AIR.uAirT)));
  const car = new THREE.Group();
  group.add(car);
  later(() => {
    const f = new CampForge(oldPaint(1));
    cabin(f);
    const own = settleCamp(car, f, 'cabin');
    car.add(halos(own, AIR.uAirT));
  });
  car.rotation.order = 'YXZ';
  car.rotation.y = canyonAt(CABLE.s).yaw;
  let t = SEEN_AT;
  let was: number | null = null;
  const update = (dt: number, place: number | null) => {
    t = cableClock(t, dt, was, place);
    was = place;
    const u = cabinAt(t);
    const pace = (cabinAt(t + 0.1) - u) * 10 * CABLE_LONG;
    car.position.set(...ropeAt(u));
    // It swings a little along the way in the wind, and lags as it goes.
    car.rotation.x = 0.022 * Math.sin(t * 0.7) + 0.01 * Math.sin(t * 1.9);
    car.rotation.z = -0.004 * pace + 0.008 * Math.sin(t * 1.1);
  };
  update(0, null);
  return { group, update };
}
