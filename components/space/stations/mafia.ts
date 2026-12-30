/** The robot mafia's: an Italian garage of long ago. Striped awning, tiles like a chessboard, a table laid in
 * white, coffee always ready, and nobody asks what is in the violin case. */

import * as THREE from 'three';
import type { P3 } from '@/components/dali/solids';
import { ball, bottles, box, chair, inAt, lathe, tableLamp } from '@/components/jazz/furniture';
import { hoop, Kit, place, skin, tube } from '@/components/lake/kit';
import { Bodyguard, type Guard } from '@/components/mafia/bodyguards';
import { type Diner, diner, handOf } from '@/components/mafia/family';
import { GUNMAN_HAND, REACH } from '@/components/mafia/made-men';
import { posed, type Way } from '@/components/restaurant/guests';
import { hat, violinCase } from '@/components/restaurant/room';
import {
  bread,
  candle,
  cards,
  cigar,
  cloth,
  pasta,
  plate,
} from '@/components/restaurant/tableware';
import { V as V3 } from '@/components/tower/smith';
import { OWN_COAT } from '@/lib/art/bikes';
import { type Spot, TALKER } from '@/lib/art/space-race-stations';
import type { CampForge } from '../canyon-camp';
import { bulbs, V } from '../town-kit';
import type { Person } from './people';
import { BACK, deck, FRONT, hanging, type StationLook, UP } from './plot';

const guard = (who: Guard, at: Spot, yaw: number, from: number, spare = false): Person => ({
  name: who,
  at,
  yaw,
  spare,
  curious: true,
  // He is built 1.9 m tall already.
  big: 0.98,
  make: (env, fine) => {
    const g = new Bodyguard(who, env, fine ? 1 : 0.5, from);
    g.group.scale.setScalar(1.06);
    return { group: g.group, update: (t, look, dt) => g.update(t, look, dt) };
  },
});

/** One of the family: how he sits or stands at `t`, and what is in his right hand. */
const family =
  (
    who: Diner,
    way: (t: number) => Way,
    has?: (k: Kit) => void,
    turn: P3 = [0, 0, 0],
  ): Person['make'] =>
  (env, fine) => {
    const r = diner(who, env, fine ? 1 : 0.5);
    const own = new THREE.Group();
    own.add(r.group);
    let prop: THREE.Object3D | null = null;
    if (has) {
      const k = new Kit(fine);
      has(k);
      prop = new THREE.Mesh(k.done(), skin(env, fine));
      r.group.add(prop);
    }
    const reach = REACH * (who === 'boss' ? 1.5 : GUNMAN_HAND);
    let turned = 0;
    return {
      group: own,
      update(t, look, dt) {
        const w = way(t);
        turned +=
          ((look === null ? 0 : Math.max(-0.7, Math.min(0.7, look))) - turned) *
          Math.min(1, dt * 2.5);
        const [nod, side, tilt] = w.head ?? [0.05, 0, 0];
        r.pose(posed(who, { ...w, head: [nod, side + turned * 0.7, tilt] }));
        if (!prop) return;
        const hand = handOf(r, 1);
        prop.position.copy(V3(0, 0, reach).applyQuaternion(hand.quaternion).add(hand.position));
        prop.rotation.set(...turn, 'YXZ');
      },
    };
  };

/** The Boss tells the bike what he expects of it, his cigar going up and down. */
const boss = (t: number): Way => {
  const say = Math.max(0, Math.sin(t * 0.9)) * (0.6 + 0.4 * Math.sin(t * 3.1));
  return {
    seat: null,
    lean: 0.02 + 0.03 * say,
    twist: 0.05 * Math.sin(t * 0.5),
    head: [0.03 + 0.08 * say, 0.14 * Math.sin(t * 0.37), 0.04 * Math.sin(t * 0.6)],
    hands: [
      [0.3, 0.98, 0.3],
      [-0.32 - 0.06 * say, 1.2 + 0.24 * say, 0.42],
    ],
    grips: [null, [0.25, 0.75, 0.6]],
  };
};
const TABLE: P3 = [1.6, 0, -5.9];
const sits = (a: number): Pick<Person, 'at' | 'yaw'> => ({
  at: [TABLE[0] + Math.sin(a) * 1.25, UP, TABLE[2] + Math.cos(a) * 1.25],
  yaw: a + Math.PI,
});
const plays =
  (late: number) =>
  (t: number): Way => {
    const s = t + late;
    return {
      lean: 0.08 + 0.03 * Math.sin(s * 0.6),
      head: [0.16 + 0.05 * Math.sin(s * 0.9), 0.3 * Math.sin(s * 0.33), 0.03],
      hands: [
        [0.24, 0.84, 0.33],
        [-0.14, 1.0 + 0.05 * Math.max(0, Math.sin(s * 0.8)), 0.36],
      ],
      grips: [null, [0.6, 0.2, 0.7]],
    };
  };

const people: Person[] = [
  {
    name: 'boss',
    at: TALKER.at,
    yaw: TALKER.yaw,
    make: family('boss', boss, (k) => cigar(k, place(0.055, 0.035, 0.03, 0, 1.4))),
  },
  guard('hat', [-7.6, UP, -6], -0.9, 2),
  guard('broad', [-8, UP, 7.4], -1.7, 6),
  {
    name: 'waiter',
    at: [-1.9, UP, 3.4],
    yaw: -2.5,
    make: family(
      'waiter',
      (t) => ({
        seat: null,
        lean: 0.02,
        head: [0.05, 0.2 * Math.sin(t * 0.5), 0],
        hands: [
          [0.2, 1.02, 0.27],
          [-0.3, 1.24 + 0.012 * Math.sin(t * 1.4), 0.36],
        ],
        grips: [null, [0.2, 0.2, 1]],
      }),
      (k) => {
        plate(k, place(0, 0, 0.1));
        pasta(k, place(0, 0, 0.1), 5);
      },
    ),
  },
  {
    name: 'elder',
    ...sits(1.2),
    make: family('elder', plays(0), (k) => cards(k, place(0, 0.05, 0)), [-0.35, Math.PI, 0]),
    spare: true,
  },
  {
    name: 'vest',
    ...sits(-1.4),
    make: family('vest', plays(4), (k) => cards(k, place(0, 0.05, 0)), [-0.35, Math.PI, 0]),
    spare: true,
  },
  guard('suitcase', [4.6, UP, 1.2], -1.8, 11, true),
];

const RED = '#8e1c14';
const CREAM = '#d9c49a';

function build(f: CampForge) {
  deck(f, 'sand', 'copper', 2.4);
  // Tiles like a chessboard.
  const n = 13;
  const m = 14;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++)
      f.dyed((i + j) % 2 ? '#2a1a14' : CREAM, () =>
        f.box(
          [19.4 / n, 0.06, 21.4 / m],
          [-9.7 + ((i + 0.5) * 19.4) / n, UP - 0.02, -10.7 + ((j + 0.5) * 21.4) / m],
          'sand',
          { plate: 40 },
        ),
      );
  // A cream wall, green below, with a brass rail; two pilasters and a cornice.
  const H = 6.6;
  f.dyed('#c9ae80', () => f.box([0.7, H, 21], [BACK - 0.6, UP, 0], 'sand', { plate: 30 }));
  f.dyed('#23402f', () => f.box([0.16, 2.1, 21], [BACK - 1.02, UP, 0], 'sand', { plate: 1.4 }));
  f.dyed('#b98a3c', () => {
    f.box([0.24, 0.12, 21], [BACK - 1.06, UP + 2.1, 0], 'sand');
    f.box([1.2, 0.5, 21.6], [BACK - 0.8, UP + H, 0], 'sand', { plate: 30 });
  });
  f.dyed('#c9ae80', () =>
    f.box([10, H - 1.6, 0.5], [BACK - 5.4, UP, -10.6], 'sand', { plate: 30 }),
  );
  f.dyed('#23402f', () => f.box([10, 2.1, 0.14], [BACK - 5.4, UP, -10.3], 'sand', { plate: 1.4 }));
  // The awning: stripes of red and cream, scalloped at the front, on turned posts.
  const [x0, x1, y0, y1] = [BACK - 0.8, FRONT + 0.4, UP + H + 3.1, UP + 5.8];
  const stripes = 14;
  for (let i = 0; i < stripes; i++) {
    const w = 21.4 / stripes;
    const z = -10.7 + i * w;
    const dye = i % 2 ? 'cream' : 'scarlet';
    f.sail([V(x1, y1, z), V(x1, y1, z + w), V(x0, y0, z + w), V(x0, y0, z)], 0.35, dye, {
      fine: 0.4,
      loose: 0.4,
    });
    f.dyed(i % 2 ? CREAM : RED, () =>
      f.cut(
        Array.from({ length: 13 }, (_, k) => {
          const a = Math.PI + (k / 12) * Math.PI;
          return [z + w / 2 + (Math.cos(a) * w) / 2, y1 - 0.55 + (Math.sin(a) * w) / 2.4];
        }),
        0.07,
        x1 - 0.035,
        'sand',
      ),
    );
    f.dyed(i % 2 ? CREAM : RED, () =>
      f.box([0.07, 0.56, w], [x1, y1 - 0.56, z + w / 2], 'sand', { plate: 40 }),
    );
  }
  for (const z of [-10.4, -4.8, 4.8, 10.4]) {
    f.dyed('#23402f', () =>
      f.turned(
        [
          [0.01, 0],
          [0.42, 0],
          [0.42, 0.3],
          [0.24, 0.5],
          [0.2, 1.1],
          [0.27, 1.25],
          [0.17, 1.4],
          [0.14, 5.5],
          [0.26, 5.8],
          [0.01, 5.8],
        ],
        [x1 + 0.4, UP - 0.1, z],
        'sand',
        { seg: 14, plate: 40 },
      ),
    );
    f.dyed('#23402f', () => f.bar(V(x1 + 0.4, 0, z), V(x1 + 0.4, UP, z), 0.5, 'sand', 8));
  }
  // The number of their racer on the wall in lights: a nine in a ring.
  f.at(
    BACK - 1.1,
    UP + 4.7,
    0,
    new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2),
    () => {
      f.dyed(RED, () => f.shaft([2.1, 2.1, 0.18], [0, 0, 0], 'sand', { seg: 40, plate: 40 }));
      f.dyed('#d9c49a', () => f.shaft([1.7, 1.7, 0.24], [0, 0, 0], 'sand', { seg: 40, plate: 40 }));
      f.hoop(2.12, 0.08, 0.2, 'neon', 0, Math.PI * 2, 48);
    },
  );
  f.dyed('#1c120e', () => {
    const at = (a: number, r: number): [number, number, number] => [
      BACK - 1.42,
      UP + 5.15 + Math.sin(a) * r,
      Math.cos(a) * r,
    ];
    f.pipe(
      Array.from({ length: 17 }, (_, i) => at((i / 16) * Math.PI * 2, 0.55)),
      0.15,
      'iron',
      8,
    );
    f.pipe(
      [at(Math.PI, 0.55), [BACK - 1.42, UP + 4.2, -0.4], [BACK - 1.42, UP + 3.6, 0.2]].map(
        ([x, y, z]) => [x, y, -z],
      ) as [number, number, number][],
      0.15,
      'iron',
      8,
    );
  });
  f.lamp(BACK - 3, UP + 5, 0, 14, 1.7, 0);
  bulbs(f, [x1 + 0.2, y1 - 0.7, -10.6], [x1 + 0.2, y1 - 0.7, 0], 0.7);
  bulbs(f, [x1 + 0.2, y1 - 0.7, 0], [x1 + 0.2, y1 - 0.7, 10.6], 0.7);
  for (const z of [-4.6, 0.6, 5.6]) hanging(f, [-2.4, UP + 5, z], UP + 6.4, 13, 1.7, 'copper');
  hanging(f, [TABLE[0], UP + 3.7, TABLE[2]], UP + 6.6, 8, 1.6, 'burnt');
  // A red tool cabinet with brass handles, and tyres that nobody needs any more but that look right.
  f.dyed(RED, () => f.box([1.5, 2.7, 3.4], [6.9, UP, 7.6], 'copper', { plate: 40 }));
  for (let i = 0; i < 5; i++) {
    f.dyed('#5c100c', () => f.box([0.05, 0.05, 3.3], [6.13, UP + 0.5 + i * 0.5, 7.6], 'iron'));
    for (const z of [6.8, 8.4])
      f.dyed('#d9b060', () => f.box([0.1, 0.07, 0.6], [6.08, UP + 0.24 + i * 0.5, z], 'sand'));
  }
  for (let i = 0; i < 4; i++)
    f.at(-7.8, UP + 0.24 + i * 0.44, 9.5, 0, () =>
      f.hoop(0.66, 0.22, 0, i === 3 ? 'copper' : 'iron', 0, Math.PI * 2, 26),
    );
  // Lemon trees in pots on both sides of the ramp.
  for (const z of [-9.4, 6.2]
    .slice(0, 1)
    .concat(9.6)
    .map((q) => (q > 0 ? 4.9 : -4.9))) {
    f.dyed('#a5512a', () =>
      f.shaft([0.5, 0.72, 1], [FRONT + 0.9, UP, z], 'copper', { seg: 16, plate: 40 }),
    );
    f.bar(V(FRONT + 0.9, UP + 0.9, z), V(FRONT + 0.9, UP + 2.2, z), 0.12, 'burnt', 6);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const [dx, dy, dz] = [Math.cos(a) * 0.42, 0.3 * Math.sin(i * 1.9), Math.sin(a) * 0.42];
      f.dyed(i % 2 ? '#3d4a22' : '#2c3a1c', () =>
        f.add(
          new THREE.IcosahedronGeometry(0.48, 1).translate(
            FRONT + 0.9 + dx,
            UP + 2.65 + dy,
            z + dz,
          ),
          'copper',
        ),
      );
      f.dyed('#d99a1c', () =>
        f.add(
          new THREE.SphereGeometry(0.11, 8, 6).translate(
            FRONT + 0.9 + dx * 2,
            UP + 2.55 + dy,
            z + dz * 2,
          ),
          'sand',
        ),
      );
    }
  }
}

const brass = { colour: '#c08a34', metal: 1, rough: 0.24 };
const walnut = { colour: '#5a2c14', metal: 0, rough: 0.3, wood: 1 };
const chrome = { colour: '#c9b99f', metal: 1, rough: 0.12, wood: -1 };
const B = 1.476;

function things(k: Kit) {
  // The table, its cloth to the floor on one side, the game on it.
  const t = place(...TABLE, 0.3, B);
  const at = inAt(k, t);
  at.add(tube(0.05, 0.05, 0.7, 12), walnut, 0, 0.35);
  at.add(tube(0.6, 0.6, 0.03, 40), walnut, 0, 0.72);
  at.add(
    cloth(0.62, 0.745, 0.34, true, 3),
    { colour: '#d9ccb0', metal: 0, rough: 0.9, wood: -1 },
    0,
    0,
  );
  const on = (x: number, z: number, a = 0) => t.clone().multiply(place(x, 0.752, z, a));
  candle(k, on(0, 0));
  bread(k, on(0.22, -0.16));
  plate(k, on(-0.26, 0.2));
  pasta(k, on(-0.26, 0.2), 4);
  for (const a of [1.2, -1.4, 3])
    chair(
      k,
      place(TABLE[0] + Math.sin(a) * 1.25, 0, TABLE[2] + Math.cos(a) * 1.25, a + Math.PI, B),
    );
  hat(k, on(0.3, 0.24));
  // The bar: walnut, brass, an espresso machine with an eagle's shoulders, bottles behind.
  const bar = inAt(k, place(6.6, 0, -4.4, -Math.PI / 2, B));
  bar.add(box(4.4, 1.05, 0.6), walnut, 0, 0.525);
  bar.add(box(4.6, 0.06, 0.78), { colour: '#c9b48f', metal: 0, rough: 0.16, wood: -1 }, 0, 1.08);
  bar.add(tube(0.02, 0.02, 4.4, 10).rotateZ(Math.PI / 2), brass, 0, 0.2, 0.4);
  for (const x of [-1.6, -0.55, 0.55, 1.6])
    bar.add(
      box(0.9, 0.7, 0.03),
      { colour: '#3c1b0c', metal: 0, rough: 0.3, wood: 1 },
      x,
      0.55,
      0.31,
    );
  bar.add(tube(0.26, 0.26, 0.9, 28).rotateZ(Math.PI / 2), brass, 1.1, 1.52);
  for (const x of [0.62, 1.58]) bar.add(ball(0.26, 24), chrome, x, 1.52);
  bar.add(box(1, 0.12, 0.42), chrome, 1.1, 1.17);
  for (const x of [0.85, 1.35]) {
    bar.add(tube(0.03, 0.03, 0.16, 10), chrome, x, 1.32, 0.27);
    bar.add(
      tube(0.015, 0.02, 0.3, 8).rotateX(0.5),
      { colour: '#0a0806', metal: 0.2, rough: 0.2, wood: -1 },
      x,
      1.62,
      0.32,
    );
    bar.add(
      tube(0.035, 0.026, 0.05, 14),
      { colour: '#e0cfa8', metal: 0, rough: 0.3, wood: -1 },
      x,
      1.255,
      0.27,
    );
  }
  bar.add(ball(0.07, 12), brass, 1.1, 1.86);
  bar.add(hoop(0.2, 0.02, 30).rotateZ(0.0), brass, -1.4, 1.13);
  tableLamp(k, place(6.6, 1.1 * B, -7.2, 0, B));
  for (const y of [1.75, 2.2]) {
    const shelf = place(8.6, 0, -4.4, -Math.PI / 2, B);
    inAt(k, shelf).add(box(4.2, 0.04, 0.26), walnut, 0, y);
    bottles(k, shelf, 4, y + 0.02, 11 + y * 10);
  }
  // Cups they have won, and some they have only taken.
  const shelf = inAt(k, place(8.7, 0, 6.2, -Math.PI / 2, B));
  shelf.add(box(3, 0.05, 0.3), walnut, 0, 2.3);
  [0.34, 0.5, 0.62, 0.42].forEach((h, i) => {
    const line: [number, number][] = [
      [0, 0],
      [0.11, 0],
      [0.11, 0.06],
      [0.03, 0.1],
      [0.025, h * 0.4],
      [0.1, h * 0.52],
      [0.14, h * 0.8],
      [0.15, h],
      [0.13, h],
      [0.02, h * 0.55],
      [0, h * 0.55],
    ];
    shelf.add(lathe(line, 24), brass, -1.05 + i * 0.7, 2.325);
    for (const s of [-1, 1])
      shelf.add(
        new THREE.TorusGeometry(h * 0.16, 0.012, 6, 18),
        brass,
        -1.05 + i * 0.7 + s * 0.15,
        2.325 + h * 0.76,
      );
  });
  violinCase(k, place(5.7, 0, -1.2, 0.5, B));
}

export const mafia: StationLook = {
  id: 'mafia',
  tones: { sand: '#c4a878', copper: '#7a3a24', burnt: '#573220', iron: '#241814' },
  lights: { neon: ['#ffc06a', 1.2], window: ['#ffb860', 0.95], deep: ['#ff8a3a', 0.85] },
  bike: {
    id: 'speeder',
    coat: { ...OWN_COAT, main: '#8e1510', second: '#d3c4a5', finish: 'clean' },
  },
  build,
  things,
  people,
};
