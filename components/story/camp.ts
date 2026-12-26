/**
 * The camp of the lizard men (docs/specs/drive-story.md, "The camp"): one big fire, tents of old
 * cloth over the ribs of fallen ships, a ship's lamp in a broken ring on its mast, and your own wing
 * stood up against the wind.
 */

import * as THREE from 'three';
import { halos } from '@/components/space/copper';
import { AIR, inAir } from '@/components/space/mars-air';
import { fires } from '@/components/space/mars-fire';
import {
  barrel,
  beating,
  clothOf,
  crate,
  pools,
  sheetSkin,
  smokes,
  TAU,
  TownForge,
  V,
} from '@/components/space/town-kit';
import type { Post } from '@/lib/art/lizard-land';
import type { Vec2 } from '@/lib/art/lizard-ride';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { CAMP } from '@/lib/art/story';

type Floor = (x: number, z: number) => number;
type Cloth = 'burgundy' | 'wine' | 'madder' | 'faded' | 'linen';

const LAMP = '#ffab52';
const RIB = '#6f5a4a';
/** Round the fire, by the angle from it (0 toward the pirates' rocks, + to the east), all open to it.
 * The way in from the hollow, the way out to the rocks and the view to the mountain stay free. */
export const TENTS: { a: number; off: number; dyes: [Cloth, Cloth] }[] = [
  { a: -0.78, off: 14, dyes: ['burgundy', 'faded'] },
  { a: -1.66, off: 13, dyes: ['madder', 'wine'] },
  { a: -2.52, off: 14.5, dyes: ['linen', 'burgundy'] },
  { a: 0.72, off: 15.5, dyes: ['wine', 'madder'] },
];
/** Your wing, by the way in. */
const WING = { a: 1.98, off: 11.5 };
const MAST = { a: -0.34, off: 10 };
const FIRE_WIDE = 2.3;

const round = (a: number, off: number): Vec2 => [Math.sin(a) * off, Math.cos(a) * off];
/** The turn that makes a thing built along +x look at the fire. */
const inward = (a: number) => Math.atan2(Math.cos(a), -Math.sin(a));

/** What you cannot walk through. */
export function campPosts(): Post[] {
  const post = ([x, z]: Vec2, r: number) => ({ x: CAMP[0] + x, z: CAMP[1] + z, r });
  return [
    post([0, 0], FIRE_WIDE + 0.3),
    ...TENTS.map((t) => post(round(t.a, t.off + 1), 3.4)),
    post(round(WING.a, WING.off), 2.6),
    post(round(MAST.a, MAST.off), 0.4),
  ];
}

/** Three ribs of a ship, one behind the other, and cloth over them. */
function tent(f: TownForge, [over, front]: [Cloth, Cloth], seed: number) {
  const ribs = [
    { x: 2.6, w: 3.1, h: 4.1 },
    { x: 0, w: 2.9, h: 3.7 },
    { x: -2.7, w: 2.1, h: 2.5 },
  ];
  f.dyed(RIB, () => {
    for (const { x, w, h } of ribs)
      f.pipe(
        [
          [x, -0.4, -w],
          [x, h * 0.66, -w * 0.86],
          [x, h, 0],
          [x, h * 0.66, w * 0.86],
          [x, -0.4, w],
        ],
        0.13,
        'burnt',
        7,
      );
    f.bar(V(3.5, 4.12, 0), V(-3.4, 2.35, 0), 0.1, 'burnt', 6);
  });
  // Two sails a side, tied to the top rib and pegged out in the sand.
  for (const s of [-1, 1])
    for (const i of [0, 1]) {
      const [a, b] = [ribs[i], ribs[i + 1]];
      f.sail(
        [
          V(a.x + 0.35, a.h + 0.12, 0),
          V(b.x - 0.2, b.h + 0.12, 0),
          V(b.x - 0.2, 0.35, s * b.w * 1.28),
          V(a.x + 0.35, 0.35, s * a.w * 1.28),
        ],
        -0.42,
        i ? front : over,
        { torn: 0.35, woven: i === 0 },
      );
    }
  f.cloth(V(2.95, 4, -1.9), V(2.95, 4, 1.9), 0.95, front, seed, 0.8);
  // A lamp from a ship inside, and what they keep.
  f.bar(V(0.6, 3.75, 0), V(0.6, 2.75, 0), 0.03, 'iron');
  f.add(new THREE.SphereGeometry(0.17, 10, 8).translate(0.6, 2.6, 0), 'neon');
  f.lamp(0.6, 2.6, 0, 7, 1.3, 2.4);
  crate(f, -0.9, seed % 2 ? 1.2 : -1.2, 0.9, seed * 0.7);
  crate(f, -1.5, seed % 2 ? 0.1 : -0.1, 0.6, seed);
  if (seed % 2) barrel(f, 0.8, -2, -0.5);
}

/** The wing you lost in the crash, on its edge in the sand, with washing on it. */
function wing(f: TownForge) {
  f.at(0, 0, 0, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0, 0.12)), () => {
    f.dyed('#d9cfbd', () =>
      f.cut(
        [
          [-4.4, -0.6],
          [3.4, -0.6],
          [4.6, 1.2],
          [1.4, 5.2],
          [-0.6, 5.8],
          [-3.6, 2.1],
        ],
        0.24,
        0,
        'copper',
      ),
    );
    f.dyed('#7d3f22', () => {
      for (const [z, y, r] of [
        [-1.8, 1.6, 1],
        [1.2, 3, 0.85],
        [2.6, 0.9, 0.7],
      ] as const)
        for (const x of [-0.03, 0.25])
          f.cut(
            Array.from({ length: 11 }, (_, i): [number, number] => {
              const a = (i / 11) * TAU;
              const k = r * (0.8 + 0.25 * Math.sin(a * 3 + z));
              return [z + Math.cos(a) * k, y + Math.sin(a) * k * 0.7];
            }),
            0.02,
            x,
            'copper',
          );
    });
    for (const z of [-3, 2.8]) f.bar(V(-1.7, -0.4, z), V(0, 2.4, z * 0.8), 0.1, 'iron');
    f.cloth(V(0.4, 3.9, -2.1), V(0.4, 4.6, 1.3), 2.3, 'burgundy', 5, 0.5, { woven: true });
    f.cloth(V(0.42, 2.3, 1.5), V(0.42, 2.5, 3.4), 1.7, 'linen', 8, 0.7);
    f.cloth(V(-0.2, 3.5, -1.9), V(-0.2, 4.1, 1.5), 2.1, 'madder', 11, 0.6, { woven: true });
  });
}

/** A mast from a fallen ship: its lamp hangs in a ring that is broken, as the great one is. */
function mast(f: TownForge) {
  f.bar(V(0, -0.5, 0), V(0, 10.4, 0), 0.17, 'iron', 7);
  const ring = new THREE.TorusGeometry(1.25, 0.09, 6, 30, TAU * 0.8)
    .rotateZ(-0.9)
    .translate(0, 9.4, 0);
  f.dyed(RIB, () => f.add(ring, 'burnt'));
  f.add(new THREE.SphereGeometry(0.34, 12, 10).translate(0, 9.4, 0), 'neon');
  f.lamp(0, 9.4, 0, 12, 1.2, 4.6);
  f.cloth(V(0.1, 8, 0), V(1.7, 8, 0), 4.6, 'burgundy', 3, 0.6, { woven: true });
}

/** All of it, its middle where the fire is. */
export function campOf(floor: Floor): THREE.Group {
  const base = floor(...CAMP);
  const local: Floor = (x, z) => floor(CAMP[0] + x, CAMP[1] + z) - base;
  const f = new TownForge(
    { sand: '#cfc6b8', copper: '#8f5636', burnt: '#5d3a28', iron: '#2c1d15' },
    { neon: [LAMP, 1.7], window: ['#f09a3e', 1.05], deep: ['#8a4517', 0.9] },
  );
  const put = (a: number, off: number, build: () => void) => {
    const [x, z] = round(a, off);
    f.at(x, local(x, z), z, inward(a), build);
  };
  // The fire burns in the ring of a ship's engine.
  f.turned(
    [
      [1.75, -0.2],
      [2, 0.75],
      [2, 0.75],
      [2.3, 0.75],
      [2.3, 0.75],
      [2.35, -0.3],
    ],
    [0, 0, 0],
    'burnt',
    { seg: 30, plate: 1.4 },
  );
  f.round(12, () => f.box([0.3, 0.9, 0.36], [2.35, -0.2, 0], 'iron'));
  f.shaft([1.75, 1.75, 0.1], [0, 0.25, 0], 'neon', { seg: 24 });
  f.burn(0, 0.35, 0, 1.6, 6.2, 0);
  TENTS.forEach((t, i) => {
    put(t.a, t.off, () => tent(f, t.dyes, i + 1));
  });
  put(WING.a, WING.off, () => wing(f));
  put(MAST.a, MAST.off, () => mast(f));
  // Seats: tanks half sunk in the sand.
  for (const [a, off] of [
    [-1.2, 5.6],
    [1.3, 6.2],
  ])
    put(a, off, () => barrel(f, 0, 0, -1.15));

  const works = f.finish(V(...MARS_LIGHT), [], f.spills, sheetSkin('camp', '1.0, 0.45, 0.13'));
  works.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = o.receiveShadow = !o.userData.light;
    const m = o.material as THREE.Material;
    if (!m.userData.air) inAir(m, { key: 'camp-light' });
  });
  const lights = f.spills.map((s, i) => ({
    x: s.at.x,
    z: s.at.z,
    // The first is the fire's.
    r: i ? s.reach * 0.8 : 19,
    power: i ? 0.2 : 0.36,
  }));
  const g = new THREE.Group();
  g.add(
    works,
    clothOf(f),
    pools(lights, local, '#ff8a34'),
    halos(f.spills, AIR.uAirT, LAMP),
    smokes([{ at: V(0, 5, 0), wide: 1.1, high: 34 }], '#4a342e', '#8a5a3c', 0.3),
    fires(f.burning),
  );
  g.position.set(CAMP[0], base, CAMP[1]);
  beating(g, () => 1);
  return g;
}

/** The camp in the scene, with the light of its fire. */
export class Camp {
  readonly group = new THREE.Group();
  private light = new THREE.PointLight('#ff8238', 0, 46, 1.5);
  private place: THREE.Group;

  constructor(floor: Floor) {
    this.place = campOf(floor);
    this.light.position.set(CAMP[0], floor(...CAMP) + 3.4, CAMP[1]);
    this.group.add(this.place, this.light);
  }

  update(t: number, near: boolean) {
    this.place.visible = near;
    if (near) (this.place.userData.tick as (t: number) => void)(t);
    this.light.intensity = near ? 70 + 12 * Math.sin(t * 9) + 8 * Math.sin(t * 23) : 0;
  }

  dispose() {
    this.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) (m as THREE.Material).dispose();
    });
    this.light.dispose();
  }
}
