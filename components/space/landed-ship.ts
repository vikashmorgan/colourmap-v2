/**
 * A landed mothership (docs/specs/drive-space.md, "Round 24"; plan: lib/art/mars-ships.ts): a worn
 * copper hull in overlapping curved layers, half sunk in the sand, a trench down its back, a ring
 * engine with the pulse still beating in it, and a town of flat domes grown along its decks.
 * Built with its prow along +z.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { type LandedShip, SHIP, SHIP_RING, shipWidth } from '@/lib/art/mars-ships';
import {
  bakeLight,
  copperSkin,
  Forge,
  halos,
  nearAndFar,
  type Paint,
  rockShape,
  rockSkin,
  type Shade,
} from './copper';
import {
  antennaMast,
  bandDome,
  cup,
  domeCluster,
  domeTower,
  eyeDome,
  porthole,
  portholeDome,
  stackDome,
  whips,
} from './flat-domes';
import { AIR, inAir } from './mars-air';
import { copperRing } from './mars-gates';
import { silos } from './outposts';

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/**
 * A skin drawn along the hull from z0 to z1: `side` is a line of [out, up] points, out as a part of
 * the hull's width there. Doubled points keep an edge hard. `s` is which side it is on.
 */
function layer(
  f: Forge,
  s: number,
  [z0, z1]: [number, number],
  side: [number, number][],
  paint: Paint,
  fixed = false,
) {
  const n = Math.max(3, Math.round((z1 - z0) / 14));
  const runs: [number, number][][] = [[]];
  side.forEach((p, i) => {
    const last = side[i - 1];
    if (last && last[0] === p[0] && last[1] === p[1]) runs.push([]);
    runs[runs.length - 1].push(p);
  });
  for (const run of runs) {
    if (run.length < 2) continue;
    const pos: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= n; i++) {
      const z = z0 + ((z1 - z0) * i) / n;
      const u = z / SHIP.long;
      const w = SHIP.wide * shipWidth(u);
      // The decks sweep down toward the prow.
      const low = u > 0.45 ? 1 - 0.45 * ((u - 0.45) / 0.55) ** 2 : 1;
      let up = 0;
      run.forEach(([x, y], k) => {
        if (k) up += Math.hypot((x - run[k - 1][0]) * (fixed ? 1 : w), y - run[k - 1][1]);
        pos.push(s * (fixed ? Math.min(x, w * 0.97) : x * w), y * low, z);
        uv.push(z / 9, up / 8);
      });
    }
    const m = run.length;
    for (let i = 0; i < n; i++)
      for (let k = 0; k < m - 1; k++) {
        const [a, b, c, d] = [i * m + k, i * m + k + 1, (i + 1) * m + k, (i + 1) * m + k + 1];
        if (s > 0) index.push(a, b, c, b, d, c);
        else index.push(a, c, b, b, c, d);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    f.add(g, paint);
  }
}

/** Points along the hull's edge, for a lip, a lamp row or a conduit to follow. */
const along = (
  s: number,
  part: number,
  y: number,
  z0: number,
  z1: number,
  n = 12,
): [number, number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const z = z0 + ((z1 - z0) * i) / n;
    const u = z / SHIP.long;
    const low = u > 0.45 ? 1 - 0.45 * ((u - 0.45) / 0.55) ** 2 : 1;
    return [s * SHIP.wide * shipWidth(u) * part, y * low, z];
  });

function hull(f: Forge) {
  const { half, floor } = SHIP.trench;
  const { deck, long } = SHIP;
  const end = long * 0.87;
  for (const s of [-1, 1]) {
    // Three layers, each lapping over the one below it.
    layer(
      f,
      s,
      [-long, end],
      [
        [1.02, -14],
        [1.0, 6],
        [0.985, 24],
      ],
      'burnt',
    );
    layer(
      f,
      s,
      [-long + 8, end],
      [
        [0.96, 21],
        [1.02, 22],
        [1.02, 22],
        [1.0, 34],
        [0.945, 45],
        [0.9, 49],
      ],
      'copper',
    );
    layer(
      f,
      s,
      [-long + 18, end],
      [
        [0.84, 46],
        [0.93, 47],
        [0.93, 47],
        [0.89, 56],
        [0.8, 62.5],
        [0.66, deck],
      ],
      'copper',
    );
    // The deck in to the trench, its lip, the wall down and the floor.
    layer(
      f,
      s,
      [-long + 18, end],
      [
        [SHIP.wide * 0.66, deck],
        [half + 5, deck],
        [half + 5, deck],
        [half + 4, deck + 2.5],
        [half, deck + 2.5],
        [half, deck + 2.5],
        [half, floor],
        [half, floor],
        [0, floor],
      ],
      'burnt',
      true,
    );
    f.pipe(along(s, 0.99, 21, -long + 6, end - 2), 1.3, 'sand', 6);
    f.pipe(along(s, 0.915, 46.4, -long + 16, end - 2), 1.3, 'sand', 6);
    f.pipe(along(s, 0.965, 45.6, -long + 10, end - 2), 0.7, 'neon', 5);
    // Bulkheads close both ends of each side.
    for (const z of [-long + 18, end]) {
      const w = SHIP.wide * shipWidth(z / long);
      const low = z > 0 ? 1 - 0.45 * ((z / long - 0.45) / 0.55) ** 2 : 1;
      const wall = new THREE.Shape(
        [
          [half, -14],
          [w * 1.01, -14],
          [w * 1.0, 24],
          [w * 1.0, 34],
          [w * 0.94, 46],
          [w * 0.88, 57],
          [w * 0.8, 62.5],
          [w * 0.66, deck],
          [half, deck],
        ].map(([x, y]) => new THREE.Vector2(s * Math.max(half, x), y * low)),
      );
      const g = new THREE.ShapeGeometry(wall);
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 9, uv.getY(i) / 8);
      if (z < 0) g.rotateY(Math.PI).scale(-1, 1, 1);
      g.translate(0, 0, z + Math.sign(z) * 0.5);
      f.add(g, 'burnt');
    }
    // Ribs over the shoulder, and round windows in the middle layer.
    for (let z = -200; z <= 150; z += 25) {
      const w = SHIP.wide * shipWidth(z / long);
      f.pipe(
        [
          [s * w * 1.02, 23, z],
          [s * w * 1.0, 35, z],
          [s * w * 0.93, 48, z],
          [s * w * 0.9, 56.5, z],
          [s * w * 0.8, 63.5, z],
          [s * w * 0.62, deck + 0.8, z],
        ],
        1.5,
        'sand',
        6,
      );
      if (z < 130) {
        const turn = s > 0 ? 0 : Math.PI;
        for (const dz of [8, 17]) f.at(s * w * 1.012, 30, z + dz, turn, () => porthole(f, 2.9));
        f.lamp(s * (w + 12), 30, z + 12, 46, 0.8, 0);
      }
    }
    // Lamps down the trench, so it shows as a lit street from the air.
    for (let z = -170; z <= 150; z += 40) {
      f.box([1, 1, 26], [s * (half - 1), floor + 18, z - 13], 'neon');
      f.lamp(s * (half - 10), floor + 18, z, 52, 1.2, 0);
    }
  }
  // Bridges over the trench, high enough to fly beneath.
  for (const z of [-60, 88]) {
    f.truss(V(-half - 14, deck + 22, z), V(half + 14, deck + 22, z), 9, 1.1, 'sand');
    for (const s of [-1, 1])
      f.shaft([9, 6.5, 26], [s * (half + 14), deck, z], 'copper', { seg: 18, plate: 5 });
  }
}

/** The stern: the ring engine you fly through, bells either side of it. */
function engine(f: Forge) {
  const { r, thick: t, y, z } = SHIP_RING;
  const R = r + t / 2;
  f.at(0, y, z, 0, () => {
    // The ring has cracked open in two places; the conduits still jump the gaps.
    for (const [a0, a1] of [
      [-0.5, 0.95],
      [1.12, 2.62],
      [2.75, TAU - 0.5],
    ] as [number, number][]) {
      copperRing(f, R, t * 0.46, 'copper', [a0, a1], 1.9);
      for (const s of [-1, 1]) {
        const lip = new THREE.TorusGeometry(R, t * 0.08, 6, 40, a1 - a0);
        lip.rotateZ(a0);
        lip.translate(0, 0, s * t * 0.84);
        f.add(lip, 'sand');
      }
    }
    // Round bands grip it, low and close, as a hoop grips a barrel.
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + 0.1;
      if (Math.abs(a - 1.03) < 0.12 || Math.abs(a - 2.68) < 0.12) continue;
      const band = new THREE.TorusGeometry(t * 0.49, t * 0.07, 6, 22);
      band.scale(1, 1.86, 1.6);
      // A torus lies across z: stand it square to the way the ring runs.
      band.rotateX(HALF);
      band.rotateZ(a);
      band.translate(Math.cos(a) * R, Math.sin(a) * R, 0);
      f.add(band, 'burnt');
    }
    for (const s of [-1, 1])
      f.conduit(
        Array.from({ length: 29 }, (_, i): [number, number, number] => {
          const a = -HALF + (i / 28) * TAU * 0.998;
          return [Math.cos(a) * (r + t * 0.2), Math.sin(a) * (r + t * 0.2), s * t * 0.9];
        }),
        1.7,
        { every: 26 },
      );
  });
  for (const s of [-1, 1]) {
    // Shoulders that hold the ring, and two bells each side.
    f.at(s * (r + t + 9), 40, z + 6, 0, () => {
      f.turned(Forge.curve(21, 1.5, 0, HALF, 9), [0, 20, 0], 'copper', { seg: 28, plate: 7 });
      f.shaft([25, 21, 34], [0, -14, 0], 'burnt', { seg: 28 });
      f.hoop(21.6, 0.8, 21, 'neon', 0, TAU, 32);
      f.round(6, () => f.lamp(28, 20, 0, 34, 0.7, 0));
    });
    for (const x of [58, 88])
      f.at(
        s * x,
        26,
        -SHIP.long + 6,
        new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -HALF),
        () => {
          f.turned(
            [
              [9, -14],
              [10, 0],
              [14, 16],
              [14, 16],
              [12.6, 16],
              [8, 2],
            ],
            [0, 0, 0],
            'iron',
            { seg: 26 },
          );
          f.hoop(14.2, 0.9, 15.6, 'sand', 0, TAU, 26);
          f.pane(8.6, 2.4, 24);
          f.lamp(0, 24, 0, 44, 1, 20);
        },
      );
  }
}

/** The town along its decks: which building stands where, by ship. */
function town(f: Forge, id: LandedShip['id']) {
  const d = SHIP.deck - 1;
  const put = (x: number, z: number, turn: number, build: () => void) => f.at(x, d, z, turn, build);
  if (id === 'gates') {
    put(82, -110, 0, () => stackDome(f, 33));
    put(74, -34, 0, () => portholeDome(f, 24, 14));
    put(76, 36, 0.4, () => domeTower(f, 27, 96));
    put(66, 104, 0, () => bandDome(f, 19));
    put(-80, -128, 0, () => bandDome(f, 26));
    put(-82, -58, Math.PI, () => eyeDome(f, 32));
    put(-74, 18, 0.3, () => silos(f, 9));
    put(-76, 82, 0, () => portholeDome(f, 26, 14));
    put(-62, 136, 0, () => bandDome(f, 14));
    put(-52, -92, 1, () => antennaMast(f, 74, 13));
    put(50, 74, 0, () => whips(f, 34));
    f.cable([-52, d + 60, -92], [-82, d + 26, -58], 5, 0.4);
    f.cable([-52, d + 60, -92], [82, d + 34, -110], 12, 0.4);
  } else {
    put(80, -96, 0.5, () => domeCluster(f, 24));
    put(78, 10, 0, () => eyeDome(f, 33));
    put(72, 92, 0, () => stackDome(f, 25));
    put(-80, -118, 0.4, () => domeTower(f, 30, 124));
    put(-80, -34, 0, () => portholeDome(f, 30, 16));
    put(-78, 44, 0, () => bandDome(f, 26));
    put(-68, 112, 0, () => portholeDome(f, 20, 12));
    put(50, 54, 2, () => antennaMast(f, 66, 13));
    put(-52, 78, 0, () => whips(f, 36));
    f.cable([50, d + 52, 54], [78, d + 24, 10], 5, 0.4);
    f.cable([-80, d + 108, -118], [-80, d + 20, -34], 9, 0.4);
  }
  // The bridge of the ship: a great barred window over the prow.
  f.at(0, 30, SHIP.long * 0.8, 0, () => {
    f.turned(Forge.curve(46, 0.62, 0, HALF, 10), [0, 0, 0], 'copper', { seg: 44, plate: 9 });
    f.round(14, () => f.rib(46.2, 0.8, 0.62, 0, 0, 'sand'));
    f.hoop(47, 1.4, 1, 'sand', 0, TAU, 48);
    const look = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -HALF, 0.8, 'YXZ'));
    f.at(0, 17, 38, look, () => {
      porthole(f, 11, true);
      f.lamp(16, 0, 0, 70, 2, 44);
    });
    f.at(-14, 25, -10, 0, () => cup(f, 9));
  });
}

/** Rock the hull ran aground on, glowing where it split; conduits feed the ship from it. */
const REEF: {
  at: [number, number, number];
  r: number;
  seed: number;
  cut: [number, number, number];
}[] = [
  { at: [136, 4, -40], r: 44, seed: 61, cut: [0.5, 0.7, 0.4] },
  { at: [150, 0, 28], r: 30, seed: 64, cut: [0.7, 0.6, -0.2] },
  { at: [-134, 2, 66], r: 38, seed: 67, cut: [-0.6, 0.7, 0.3] },
  { at: [-128, 0, -150], r: 27, seed: 71, cut: [-0.7, 0.5, -0.4] },
  { at: [96, 0, 176], r: 26, seed: 74, cut: [0.4, 0.6, 0.7] },
];

function works(f: Forge, plan: LandedShip) {
  hull(f);
  engine(f);
  town(f, plan.id);
  for (const [s, z] of [
    [1, -40],
    [-1, 66],
  ]) {
    const w = SHIP.wide * shipWidth(z / SHIP.long);
    for (const k of [0, 1]) {
      const to = z - 26 - k * 7;
      f.conduit(
        [
          [s * (w + 22), 34, z + k * 6],
          [s * (w + 6), 46, z - 10],
          [s * w * 0.9, 62, to],
          [s * (SHIP.trench.half + 12), SHIP.deck + 5, to],
          [s * (SHIP.trench.half + 9 + k * 5), SHIP.deck + 5, to - 60],
          [s * (SHIP.trench.half + 9 + k * 5), SHIP.deck + 5, -176],
          [s * (SHIP_RING.r - 4), SHIP_RING.y - 26, SHIP_RING.z + 20],
        ],
        1.7,
        { every: 24 },
      );
    }
  }
}

export function landedShip(plan: LandedShip): THREE.Group {
  const sun = V(...MARS_LIGHT).applyAxisAngle(V(0, 1, 0), -plan.yaw);
  const shades: Shade[] = [
    [80, SHIP.deck + 6, -100, 30],
    [-80, SHIP.deck + 6, -50, 30],
    [76, SHIP.deck + 6, 30, 26],
    [-76, SHIP.deck + 6, 82, 24],
  ];
  const group = new THREE.Group();
  const f = nearAndFar(
    (g) => works(g, plan),
    sun,
    shades,
    copperSkin(),
    V(0, 40, 0),
    SHIP.long,
    (m) => {
      if (!m.userData.air) inAir(m, { key: 'landed' });
    },
  );
  group.add(f.works);
  const rock = inAir(rockSkin(0x8f5636), { key: 'cliff' });
  rock.flatShading = true;
  const reef = REEF.map((b) => {
    const { geo, ore } = rockShape(
      {
        r: b.r,
        seed: b.seed,
        shape: [1.1, 0.95, 1.5],
        cuts: [{ n: V(...b.cut).normalize(), h: b.r * 0.62, ore: true }],
      },
      16,
      V(...b.at),
    );
    bakeLight(geo, sun, shades, f.spills, (i) => ore[i]);
    return geo;
  });
  const stone = new THREE.Mesh(mergeGeometries(reef) as THREE.BufferGeometry, rock);
  for (const g of reef) g.dispose();
  stone.userData.rock = true;
  group.add(stone, halos(f.spills, AIR.uAirT));
  group.position.set(plan.x, 0, plan.z);
  group.rotation.y = plan.yaw;
  group.scale.setScalar(plan.scale);
  group.userData.landed = plan.id;
  return group;
}
