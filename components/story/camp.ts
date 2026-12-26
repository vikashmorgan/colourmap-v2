/**
 * The camp of the lizard men (docs/specs/drive-story.md, "The camp"): one big fire, domes of copper
 * crystal grown over frames from fallen ships and lit from inside, a ship's lamp in a broken ring on its mast, and your own wing
 * stood up against the wind.
 */

import * as THREE from 'three';
import { halos } from '@/components/space/copper';
import { type CrystalField, crystalField } from '@/components/space/crystal-land';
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
import { CRYSTAL_FOOT, type CrystalSpot } from '@/lib/art/space-crystals';
import { CAMP } from '@/lib/art/story';
import { crystalDomes, DOOR, type Dome, domeParts, hangingShards } from './crystal-dome';

type Floor = (x: number, z: number) => number;
type Cloth = 'burgundy' | 'wine' | 'madder' | 'faded' | 'linen';

const LAMP = '#ff9a45';
const RIB = '#6f5a4a';
const FRAME = '#8a4a26';

interface Home {
  /** Round the fire, by the angle from it (0 toward the pirates' rocks, + to the east), its door
   * open to it. */
  a: number;
  off: number;
  r: number;
  tall: number;
  fine: number;
  dyes: [Cloth, Cloth];
}
/** The chief's is the first, up against the rock. The way in from the hollow, the way out to the
 * rocks and the view to the mountain stay free. */
export const HOMES: Home[] = [
  { a: -0.8, off: 26, r: 10, tall: 1.12, fine: 3, dyes: ['burgundy', 'faded'] },
  { a: -1.62, off: 23, r: 5.6, tall: 1, fine: 2, dyes: ['madder', 'wine'] },
  { a: -2.24, off: 18.5, r: 4, tall: 1.05, fine: 1, dyes: ['linen', 'burgundy'] },
  { a: 0.62, off: 21, r: 4.8, tall: 1.02, fine: 2, dyes: ['wine', 'madder'] },
];
/** Crystal that grows wild round them: the angle, how far, how big, and how it leans outward. */
const WILD: [number, number, number, number][] = [
  [-1.2, 33, 9, 0.35],
  [-0.42, 33, 7, 0.3],
  [-1.24, 21.5, 3.2, 0.4],
  [-1.98, 26, 5.5, 0.35],
  [0.94, 27, 5, 0.45],
  [0.33, 26, 3, 0.4],
  [-2.78, 17, 2.4, 0.5],
  [2.2, 20, 3.4, 0.4],
];
/** Your wing, against the wind, beside the last door. */
const WING = { a: 1.05, off: 17 };
const MAST = { a: 2.38, off: 14 };
const FIRE_WIDE = 2.3;

const round = (a: number, off: number): Vec2 => [Math.sin(a) * off, Math.cos(a) * off];
/** The turn that makes a thing built along +x look at the fire. */
const inward = (a: number) => Math.atan2(Math.cos(a), -Math.sin(a));

/** You can walk into the chief's: its wall stands all round but for the door. */
function chiefsWall(): Vec2[] {
  const { a, off, r } = HOMES[0];
  const [x, z] = round(a, off);
  const n = 40;
  return Array.from({ length: n }, (_, i): [number, Vec2] => {
    // From the door, which looks back at the fire.
    const turn = (i / n) * TAU;
    return [
      Math.min(turn, TAU - turn),
      [x - Math.sin(a + turn) * r * 0.97, z - Math.cos(a + turn) * r * 0.97],
    ];
  })
    .filter(([turn]) => Math.sin(turn) * r > r * DOOR.wide + 0.4 || turn > 2)
    .map(([, at]) => at);
}

/** What you cannot walk through. */
export function campPosts(): Post[] {
  const post = ([x, z]: Vec2, r: number) => ({ x: CAMP[0] + x, z: CAMP[1] + z, r });
  return [
    post([0, 0], FIRE_WIDE + 0.3),
    ...HOMES.slice(1).map((t) => post(round(t.a, t.off), t.r + 0.5)),
    ...chiefsWall().map((at) => post(at, 0.9)),
    // His lamp and his seat.
    post(round(HOMES[0].a, HOMES[0].off), 1.4),
    post(round(HOMES[0].a, HOMES[0].off + 4.4), 2.6),
    ...WILD.map(([a, off, size]) => post(round(a, off), size * 0.45)),
    post(round(WING.a, WING.off), 2.6),
    post(round(MAST.a, MAST.off), 0.4),
  ];
}

const domeOf = (h: Home, i: number, floor: Floor): Dome => {
  const [x, z] = round(h.a, h.off);
  return { ...h, at: V(x, floor(x, z), z), turn: inward(h.a), seed: i + 2 };
};

/** What holds the crystal up, and how they live in it. */
function home(f: TownForge, h: Home, d: Dome) {
  const { r } = h;
  const thick = 0.05 + r * 0.008;
  f.dyed(FRAME, () => {
    for (const [a, b] of domeParts(d).edges) f.bar(a, b, thick, 'copper', 5);
  });
  // The door: the rim of a ship's engine, with light in its groove.
  const [w, high] = [r * DOOR.wide, r * DOOR.high * 1.12];
  const arch = (k: number, x: number): [number, number, number][] =>
    Array.from({ length: 9 }, (_, i) => {
      const u = (i / 8) * Math.PI;
      return [x, Math.sin(u) * high * k - 0.2, Math.cos(u) * w * 1.25 * k];
    });
  f.dyed(RIB, () => f.pipe(arch(1, r * 0.96), thick * 3.4, 'burnt', 8));
  f.pipe(arch(0.93, r * 1.0), thick * 0.9, 'neon', 6);
  // The floor, flush with the sand, and the lamp in the middle the crystal is lit by.
  f.shaft([r * 0.9, r * 0.86, 0.34], [0, -0.3, 0], 'burnt', { seg: 28, plate: 1.6 });
  f.hoop(r * 0.87, 0.05, 0.05, 'neon', 0, TAU, 40);
  f.lamp(0, r * 0.45, 0, r * 1.5, 1.5, 0);
  f.lamp(r * 1.15, r * 0.3, 0, r * 0.9, 1.1, 0);
  crate(f, -r * 0.3, r * 0.5, 0.9, r);
  barrel(f, -r * 0.2, -r * 0.55);
  // An awning out from the door, on two poles.
  const [x0, x1] = [r * 0.98, r * 0.98 + 2.2 + r * 0.16];
  for (const s of [-1, 1])
    f.bar(V(x1, -0.4, s * w * 1.4), V(x1, high * 0.92, s * w * 1.4), 0.08, 'iron', 6);
  f.sail(
    [
      V(x0, high * 1.12, -w * 1.1),
      V(x0, high * 1.12, w * 1.1),
      V(x1, high * 0.9, w * 1.4),
      V(x1, high * 0.9, -w * 1.4),
    ],
    0.35,
    h.dyes[0],
    { torn: 0.3, woven: true },
  );
}

/** The chief's seat: half a ship's ring behind a slab of crystal, up three steps. */
function seat(f: TownForge) {
  for (const i of [0, 1, 2])
    f.shaft([4.4 - i, 4.2 - i, 0.34], [-3.6, i * 0.34, 0], 'burnt', { seg: 22, plate: 1.2 });
  f.at(-5, 3.4, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2), () => {
    f.dyed(RIB, () => f.hoop(2.7, 0.22, 0, 'burnt', 0, TAU, 30));
    f.hoop(2.35, 0.06, -0.12, 'neon', 0, TAU, 30);
  });
  f.box([1.5, 0.9, 2.2], [-4, 1.2, 0], 'iron');
  f.cloth(V(-3.2, 2.15, -0.8), V(-3.2, 2.15, 0.8), 1.1, 'burgundy', 4, 0.5, { woven: true });
  for (const s of [-1, 1])
    f.cloth(V(-4.4, 6.4, s * 3.4), V(-3, 6.4, s * 4), 4.2, 'wine', 6, 0.5, { woven: true });
}

/** A vein of light in the sand from the fire to a door. */
function vein(f: TownForge, to: Vec2, floor: Floor) {
  const long = Math.hypot(...to);
  const [ux, uz] = [to[0] / long, to[1] / long];
  const n = Math.ceil(long / 1.6);
  const at = (i: number, side: number, up: number) => {
    const d = FIRE_WIDE + ((long - FIRE_WIDE) * i) / n;
    const bend = Math.sin((i / n) * Math.PI * 2) * 0.35 + side;
    const [x, z] = [ux * d - uz * bend, uz * d + ux * bend];
    return V(x, floor(x, z) + up, z);
  };
  for (let i = 0; i < n; i++) {
    f.bar(at(i, 0, 0.04), at(i + 1, 0, 0.04), 0.055, 'neon', 5);
  }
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
    { neon: [LAMP, 1.5], window: ['#f09a3e', 1.05], deep: ['#8a4517', 0.9] },
  );
  const put = (a: number, off: number, build: () => void) => {
    const [x, z] = round(a, off);
    f.at(x, local(x, z), z, inward(a), build);
  };
  // The fire burns in the ring of a ship's engine, a low one, with light in its rim.
  f.turned(
    [
      [1.75, -0.2],
      [1.95, 0.5],
      [1.95, 0.5],
      [2.3, 0.42],
      [2.3, 0.42],
      [2.6, -0.3],
    ],
    [0, 0, 0],
    'burnt',
    { seg: 36, plate: 1.4 },
  );
  f.hoop(2.14, 0.05, 0.47, 'neon', 0, TAU, 36);
  f.shaft([1.75, 1.75, 0.1], [0, 0.1, 0], 'deep', { seg: 24 });
  f.burn(0, 0.2, 0, 1.25, 5.4, 0);
  const domes = HOMES.map((h, i) => domeOf(h, i, local));
  HOMES.forEach((h, i) => {
    put(h.a, h.off, () => {
      home(f, h, domes[i]);
      if (!i) seat(f);
    });
    vein(f, round(h.a, h.off - h.r * 0.9), local);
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
    r: i ? s.reach * 1.1 : 15,
    power: i ? 0.26 : 0.24,
  }));
  const g = new THREE.Group();
  g.add(
    works,
    clothOf(f),
    pools(lights, local, '#ff7a2c'),
    halos(f.spills, AIR.uAirT, LAMP),
    smokes([{ at: V(0, 5, 0), wide: 0.9, high: 34 }], '#4a342e', '#8a5a3c', 0.3),
    fires(f.burning),
    crystalDomes(domes),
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
  private wild: CrystalField;
  private ring: THREE.Mesh;

  constructor(floor: Floor) {
    this.place = campOf(floor);
    this.light.position.set(CAMP[0], floor(...CAMP) + 3.4, CAMP[1]);
    // Copper crystal, the only kind that grows on Mars: round the domes, and one in each as its lamp.
    const grow = (a: number, off: number, size: number, lean: number, i: number): CrystalSpot => {
      const [x, z] = round(a, off);
      const y = floor(CAMP[0] + x, CAMP[1] + z) + size * (CRYSTAL_FOOT.spray ?? 0) * 0.8;
      return {
        shape: 'spray',
        look: 'copper-stone',
        at: [CAMP[0] + x, y, CAMP[1] + z],
        size,
        up: [Math.sin(a) * lean, 1, Math.cos(a) * lean],
        spin: i * 2.4,
      };
    };
    this.wild = crystalField(
      [
        ...WILD.map(([a, off, size, lean], i) => grow(a, off, size, lean, i)),
        ...HOMES.map((h, i) => grow(h.a, h.off, h.r * (i ? 0.42 : 0.24), 0, i + 9)),
        // And from every crown.
        ...HOMES.map((h, i) => {
          const s = grow(h.a, h.off, h.r * 0.92, 0, i + 20);
          s.at[1] += h.r * h.tall * 0.92;
          return s;
        }),
      ],
      { air: true },
    );
    // Shards hang over the chief's, in a ring that is never still.
    const chief = HOMES[0];
    const [cx, cz] = round(chief.a, chief.off);
    this.ring = hangingShards(16, chief.r * 0.62, 2.6);
    this.ring.position.set(
      CAMP[0] + cx,
      floor(CAMP[0] + cx, CAMP[1] + cz) + chief.r * chief.tall + 3.4,
      CAMP[1] + cz,
    );
    this.group.add(this.place, this.wild.group, this.ring, this.light);
  }

  update(t: number, near: boolean, eye: THREE.Camera) {
    for (const o of [this.place, this.wild.group, this.ring]) o.visible = near;
    if (near) {
      (this.place.userData.tick as (t: number) => void)(t);
      this.wild.update(t, eye);
      this.ring.rotation.set(0.14, t * 0.07, 0.1);
    }
    this.light.intensity = near ? 44 + 7 * Math.sin(t * 9) + 5 * Math.sin(t * 23) : 0;
  }

  dispose() {
    this.wild.dispose();
    this.group.remove(this.wild.group);
    this.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) (m as THREE.Material).dispose();
    });
    this.light.dispose();
  }
}
