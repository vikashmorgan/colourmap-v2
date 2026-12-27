/**
 * Jack's house (docs/specs/drive-jack-lake.md): a round terrace on legs, a wide copper roof on slim
 * columns, golden juice running over and through it, his desk with the takings, and the jetty.
 * Everything that stands still is one drawing; the liquids and the glass are few.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  CHAIR,
  COLUMN,
  DECK,
  DESK,
  HOUSE,
  JETTY,
  jettyAt,
  sandAt,
  TANK,
  WALL,
} from '@/lib/art/jack-lake';
import { bend, hoop, Kit, place, ringOf, STUFF, TAU, tube, V } from './kit';
import { juice, tankWater } from './water';

/** Seconds, shared by everything that flows. */
export interface Clock {
  value: number;
}

const { y: Y, r: D } = DECK;
const TOP = Y + HOUSE.high;
/** The roof's line, from the eaves up to the lantern: how far out, how high over the ceiling. */
const ROOF: [number, number][] = [
  [HOUSE.eaves, 0],
  [HOUSE.eaves + 0.1, 0.3],
  [HOUSE.eaves - 0.5, 0.6],
  [12.4, 1.7],
  [9.4, 2.9],
  [6.1, 3.9],
  [2.8, 4.5],
  [2.5, 4.55],
];
const LANTERN = { y: TOP + 4.45, high: 3, r: 1.9 };

/** The same numbers every time. */
function lots(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function terrace(k: Kit, fine: boolean) {
  const round = fine ? 120 : 72;
  k.add(tube(D, D, 0.44, round), STUFF.wood, place(0, Y - 0.22, 0));
  k.add(hoop(D, 0.09, round), STUFF.brass, place(0, Y - 0.03, 0));
  k.add(hoop(D, 0.12, round), STUFF.brass, place(0, Y - 0.44, 0));
  k.add(hoop(D * 0.97, 0.26, round), STUFF.dark, place(0, Y - 0.56, 0));
  k.many(tube(0.34, 0.42, 6.4, 12), STUFF.post, [
    ...ringOf(16, D - 1.4, Y - 3.6),
    ...ringOf(8, 8, Y - 3.6),
  ]);
  k.many(tube(0.46, 0.46, 0.26, 12), STUFF.brass, ringOf(16, D - 1.4, 0.4));
  k.many(new THREE.SphereGeometry(0.085, 8, 6), STUFF.bulb, ringOf(72, D + 0.07, Y - 0.24));
  // A low rail, open where the jetty comes in.
  const gap = Math.asin((JETTY.wide / 2 + 0.1) / (D - 0.3));
  const rail = D - 0.3;
  const n = 44;
  const posts = Array.from({ length: n + 1 }, (_, i) => gap + (i / n) * (TAU - 2 * gap));
  k.many(
    tube(0.04, 0.055, 1.2, 6),
    STUFF.brass,
    posts.map((a) => place(Math.sin(a) * rail, Y + 0.6, Math.cos(a) * rail)),
  );
  for (const y of [0.6, 1.2]) {
    const arc = new THREE.TorusGeometry(rail, 0.045, 6, round, TAU - 2 * gap)
      .rotateX(Math.PI / 2)
      .rotateY(gap - Math.PI / 2 + (TAU - 2 * gap));
    k.add(arc, STUFF.brass, place(0, Y + y, 0));
  }
}

function jetty(k: Kit) {
  const half = JETTY.wide / 2;
  const plank = new THREE.BoxGeometry(JETTY.wide, 0.12, 0.62);
  for (let z = JETTY.from + 0.6; z < JETTY.to; z += 0.7)
    k.add(plank, STUFF.wood, place(Math.sin(z * 9) * 0.05, jettyAt(z) - 0.06, z));
  for (const s of [-1, 1]) {
    for (let z = JETTY.from + 9; z < JETTY.to - 3; z += 7) {
      const y = jettyAt(z);
      const foot = Math.min(-0.4, sandAt(s * half, z) - 0.5);
      k.add(tube(0.17, 0.2, y - foot + 0.5, 10), STUFF.post, place(s * half, (y + foot) / 2, z));
      k.add(tube(0.045, 0.07, 1.9, 8), STUFF.brass, place(s * half, y + 0.95, z));
      k.add(new THREE.SphereGeometry(0.13, 12, 8), STUFF.lamp, place(s * half, y + 2, z));
    }
    const side = Array.from({ length: 12 }, (_, i) => {
      const z = JETTY.from + 0.6 + (i / 11) * (JETTY.to - JETTY.from - 1.2);
      return V(s * (half - 0.15), jettyAt(z) - 0.22, z);
    });
    k.add(bend(side, 0.13, 1.6, 6), STUFF.dark);
  }
}

function roof(k: Kit, fine: boolean) {
  const round = fine ? 120 : 72;
  const { r: R, high, columns } = HOUSE;
  k.many(tube(0.14, 0.18, high, 12), STUFF.brass, ringOf(columns, R, Y + high / 2, 0.5));
  k.many(tube(0.32, 0.17, 0.45, 12), STUFF.brass, ringOf(columns, R, TOP - 0.25, 0.5));
  k.many(tube(0.24, 0.3, 0.3, 12), STUFF.dark, ringOf(columns, R, Y + 0.15, 0.5));
  k.add(hoop(R, 0.22, round), STUFF.brass, place(0, TOP, 0));
  k.add(hoop(R, 0.075, round), STUFF.brass, place(0, TOP - 1.7, 0));
  k.add(tube(HOUSE.eaves, HOUSE.eaves, 0.16, round), STUFF.wood, place(0, TOP + 0.05, 0));
  k.add(hoop(HOUSE.eaves + 0.08, 0.14, round), STUFF.brass, place(0, TOP + 0.18, 0));
  const line = new THREE.SplineCurve(ROOF.map(([a, b]) => new THREE.Vector2(a, b)));
  k.add(
    new THREE.LatheGeometry(line.getPoints(fine ? 36 : 20), round),
    STUFF.roof,
    place(0, TOP, 0),
  );
  const rib = new THREE.SplineCurve(ROOF.slice(1).map(([a, b]) => new THREE.Vector2(a, b)));
  const pts = rib.getPoints(10).map((p) => V(0, p.y + 0.03, p.x));
  k.many(bend(pts, 0.08, 0.7, 6), STUFF.brass, ringOf(24, 0, TOP));
  k.many(
    new THREE.SphereGeometry(0.1, 8, 6),
    STUFF.bulb,
    ringOf(60, HOUSE.eaves - 0.3, TOP - 0.12),
  );
  // The lantern: the top of the great column of juice.
  const { y, high: h, r } = LANTERN;
  k.many(tube(0.07, 0.07, h, 8), STUFF.brass, ringOf(10, r + 0.36, y + h / 2));
  for (const a of [0, h]) {
    k.add(tube(r + 0.55, r + 0.7, 0.34, 40), STUFF.dark, place(0, y + a, 0));
    k.add(hoop(r + 0.6, 0.09, 40), STUFF.brass, place(0, y + a + 0.2, 0));
  }
  const cap = new THREE.SphereGeometry(r + 0.55, 32, 10, 0, TAU, 0, Math.PI / 2).scale(1, 0.5, 1);
  k.add(cap, STUFF.roof, place(0, y + h + 0.16, 0));
  k.add(tube(0.03, 0.1, 2.2, 8), STUFF.brass, place(0, y + h + 2.2, 0));
}

/** The curved wooden wall behind his desk, in tall boards. */
function wall(k: Kit) {
  const boards = 36;
  const wide = (WALL.r * WALL.round * 2) / boards;
  for (let i = 0; i < boards; i++) {
    const a = Math.PI + ((i + 0.5) / boards - 0.5) * WALL.round * 2;
    const back = i % 2 ? 0 : 0.07;
    k.add(
      new THREE.BoxGeometry(wide * 0.97, HOUSE.high, 0.2).rotateZ(0),
      { ...STUFF.wall, colour: i % 3 ? '#4d220e' : '#5c2b13' },
      place(Math.sin(a) * (WALL.r + back), Y + HOUSE.high / 2, Math.cos(a) * (WALL.r + back), a),
    );
  }
}

const INGOT = () => {
  const s = new THREE.Shape(
    [
      [-0.16, 0],
      [0.16, 0],
      [0.115, 0.135],
      [-0.115, 0.135],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  return new THREE.ExtrudeGeometry(s, { depth: 0.56, bevelEnabled: false }).translate(0, 0, -0.28);
};

/** Gold bars crossed in layers, narrowing to the top. */
function pile(k: Kit, x: number, z: number, a: number, wide: number, tall: number) {
  const at: THREE.Matrix4[] = [];
  const home = place(x, Y + DESK.high, z, a);
  for (let l = 0; l < tall; l++) {
    const n = Math.max(1, wide - Math.floor(l * 0.8));
    for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * 0.36;
      at.push(
        home
          .clone()
          .multiply(place(l % 2 ? 0 : u, l * 0.14, l % 2 ? u : 0, l % 2 ? Math.PI / 2 : 0)),
      );
    }
  }
  k.many(INGOT(), STUFF.gold, at);
}

function money(k: Kit, x: number, z: number, a: number, nx: number, nz: number, tall: number) {
  const lot = lots(7 + Math.round(x * 100 + z * 10 + 500));
  const home = place(x, Y + DESK.high, z, a);
  const at: THREE.Matrix4[] = [];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const h = Math.max(1, tall - Math.floor(lot() * 2.4));
      for (let l = 0; l < h; l++)
        at.push(
          home
            .clone()
            .multiply(
              place(
                (i - (nx - 1) / 2) * 0.56 + (lot() - 0.5) * 0.04,
                0.056 + l * 0.114,
                (j - (nz - 1) / 2) * 0.28,
                (lot() - 0.5) * 0.12,
              ),
            ),
        );
    }
  k.many(new THREE.BoxGeometry(0.53, 0.108, 0.25), STUFF.note, at);
  k.many(new THREE.BoxGeometry(0.09, 0.113, 0.255), STUFF.band, at);
}

function crystals(
  k: Kit,
  x: number,
  z: number,
  size: number,
  stuff: keyof typeof STUFF,
  seed: number,
) {
  const lot = lots(seed);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    const r = i ? 0.1 + 0.035 * i : 0;
    const h = i ? 0.3 + lot() * 0.5 : 1.05;
    const w = i ? 0.06 + lot() * 0.05 : 0.13;
    const lean = new THREE.Matrix4()
      .makeRotationFromEuler(new THREE.Euler(Math.sin(a) * r * 1.8, a, -Math.cos(a) * r * 1.8))
      .setPosition(Math.cos(a) * r, 0, Math.sin(a) * r);
    const at = place(x, Y + DESK.high, z, 0, size).multiply(lean);
    for (const g of [
      tube(w, w * 0.8, h, 6).translate(0, h / 2, 0),
      new THREE.ConeGeometry(w, w * 2.1, 6).translate(0, h + w * 1.05, 0),
    ]) {
      // Every face of a crystal is flat.
      const flat = g.toNonIndexed();
      flat.computeVertexNormals();
      k.add(flat, STUFF[stuff], at);
    }
  }
}

function desk(k: Kit) {
  const { x, z, r, high } = DESK;
  const at = (y: number) => place(x, Y + y, z);
  k.add(tube(r, r, 0.22, 72), STUFF.wood, at(high - 0.11));
  k.add(tube(r * 0.9, r * 0.86, high - 0.2, 60), STUFF.wall, at((high - 0.2) / 2));
  for (const [y, w, t] of [
    [high - 0.02, r, 0.04],
    [high - 0.21, r, 0.045],
    [0.07, r * 0.88, 0.07],
  ])
    k.add(hoop(w, t, 80), STUFF.brass, at(y));
  k.add(hoop(r * 0.62, 0.014, 60), STUFF.brass, at(high + 0.002));
  pile(k, x - 1.2, z - 0.9, 0.3, 4, 5);
  pile(k, x + 1.05, z + 1.15, -0.5, 2, 2);
  money(k, x + 1.35, z - 0.85, 0.25, 2, 3, 6);
  money(k, x - 1.5, z + 0.75, -0.5, 2, 2, 4);
  crystals(k, x + 0.15, z - 1.5, 0.8, 'emerald', 14);
  crystals(k, x + 2.0, z + 0.3, 0.62, 'violet', 21);
  crystals(k, x - 0.55, z + 1.75, 0.5, 'amber', 33);
  const lot = lots(77);
  k.many(
    tube(0.07, 0.07, 0.016, 12),
    STUFF.gold,
    Array.from({ length: 34 }, () => {
      const [a, d] = [lot() * TAU, Math.sqrt(lot()) * r * 0.82];
      return place(x + Math.sin(a) * d, Y + high + 0.01, z + Math.cos(a) * d);
    }),
  );
}

function chair(k: Kit) {
  const at = (x: number, y: number, z: number, tilt = 0) =>
    place(CHAIR.x, Y, CHAIR.z).multiply(
      new THREE.Matrix4().makeRotationX(tilt).setPosition(x, y, z),
    );
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d, 2, 2, 2);
  k.add(box(2, 0.6, 1.7), STUFF.hide, at(0, 0.75, 0));
  k.add(box(2.3, 3, 0.5), STUFF.hide, at(0, 2.1, -0.85, -0.1));
  for (const s of [-1, 1]) {
    k.add(box(0.42, 1, 1.75), STUFF.hide, at(s * 1.08, 0.95, 0));
    k.add(tube(0.27, 0.27, 1.85, 16).rotateX(Math.PI / 2), STUFF.hide, at(s * 1.1, 1.5, 0));
    k.add(tube(0.2, 0.2, 0.04, 16).rotateX(Math.PI / 2), STUFF.brass, at(s * 1.1, 1.5, 0.94));
  }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 5; j++)
      k.add(
        new THREE.SphereGeometry(0.045, 8, 6),
        STUFF.brass,
        at((i - 1.5) * 0.46, 1.3 + j * 0.46, -0.52 - j * 0.046),
      );
}

/** The lines of the pipes: over the roof down into the lake, and along the wall behind his chair. */
function pipes(): { pts: THREE.Vector3[]; r: number }[] {
  const y = LANTERN.y;
  const over = (a: number) => ({
    r: 0.3,
    pts: [
      [2, y + 1.4],
      [4, y + 1.5],
      [7.8, TOP + 4.6],
      [12.4, TOP + 2.5],
      [15.2, TOP + 0.4],
      [15.7, TOP - 2],
      [15.7, Y + 0.5],
      [15.7, -2],
    ].map(([d, h]) => V(Math.sin(a) * d, h, Math.cos(a) * d)),
  });
  const r = WALL.r - 0.8;
  const inside = (y0: number, from: number, to: number) =>
    Array.from({ length: 9 }, (_, i) => {
      const a = Math.PI + from + ((to - from) * i) / 8;
      return V(Math.sin(a) * r, y0, Math.cos(a) * r);
    });
  const high = inside(Y + 5.2, -1.1, 1.1);
  const first = high[0].clone().setY(Y + 0.2);
  const last = high[8].clone().setY(Y + 0.2);
  return [
    over(1.12),
    over(-1.26),
    {
      r: 0.22,
      pts: [first, first.clone().setY(Y + 4.6), ...high, last.clone().setY(Y + 4.6), last],
    },
    { r: 0.17, pts: inside(Y + 3.9, -0.95, 0.35) },
  ];
}

export function jackHouse(skin: THREE.Material, clock: Clock, fine: boolean): THREE.Group {
  const group = new THREE.Group();
  const k = new Kit();
  terrace(k, fine);
  jetty(k);
  roof(k, fine);
  wall(k);
  desk(k);
  chair(k);

  const runs = pipes();
  for (const { pts, r } of runs) {
    const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const n = Math.round(c.getLength() / 2);
    for (let i = 0; i <= n; i++) {
      const turn = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), c.getTangentAt(i / n));
      const m = new THREE.Matrix4()
        .makeRotationFromQuaternion(turn)
        .setPosition(c.getPointAt(i / n));
      k.add(tube(r * 1.2, r * 1.2, r * 0.6, 14), STUFF.brass, m);
      for (const s of [-1, 1])
        k.add(
          hoop(r * 1.24, r * 0.12, 14),
          STUFF.brass,
          m.clone().multiply(place(0, s * r * 0.32, 0)),
        );
    }
  }
  const { x, z, r } = COLUMN;
  for (const y of [0.45, 2.5, 4.9]) {
    k.add(tube(r + 0.3, r + 0.3, 0.5, 32), STUFF.dark, place(x, Y + y, z));
    for (const s of [-1, 1])
      k.add(hoop(r + 0.32, 0.07, 32), STUFF.brass, place(x, Y + y + s * 0.26, z));
  }
  for (const y of [TANK.low - 0.2, TANK.high + 0.2]) {
    k.add(tube(TANK.r + 0.16, TANK.r + 0.16, 0.4, 40), STUFF.dark, place(TANK.x, Y + y, TANK.z));
    for (const s of [-1, 1])
      k.add(hoop(TANK.r + 0.18, 0.06, 48), STUFF.brass, place(TANK.x, Y + y + s * 0.2, TANK.z));
  }
  k.add(
    tube(TANK.r, TANK.r + 0.1, TANK.low, 40),
    STUFF.wall,
    place(TANK.x, Y + TANK.low / 2 - 0.2, TANK.z),
  );
  k.many(
    tube(0.1, 0.1, TANK.high - TANK.low, 8),
    STUFF.brass,
    ringOf(5, TANK.r + 0.05, Y + (TANK.low + TANK.high) / 2, 0.37).map((m) =>
      place(TANK.x, 0, TANK.z).multiply(m),
    ),
  );
  const house = new THREE.Mesh(k.done(), skin);
  house.name = 'house';
  group.add(house);

  // What flows.
  const flow = new THREE.Mesh(
    mergeGeometries(runs.map(({ pts, r: w }) => bend(pts, w, 0.4, fine ? 14 : 9))),
    juice(clock, true),
  );
  const lantern = tube(LANTERN.r, LANTERN.r, LANTERN.high, 36, true);
  const column = tube(r, r, HOUSE.high, 32, true);
  const up = new THREE.Mesh(
    mergeGeometries([
      lantern.translate(0, LANTERN.y + LANTERN.high / 2, 0),
      column.translate(x, Y + HOUSE.high / 2, z),
    ]),
    juice(clock, false),
  );
  const tank = new THREE.Mesh(
    tube(TANK.r - 0.05, TANK.r - 0.05, TANK.high - TANK.low, 40, true).translate(
      0,
      (TANK.low + TANK.high) / 2,
      0,
    ),
    tankWater(clock, TANK.low, TANK.high),
  );
  tank.position.set(TANK.x, Y, TANK.z);
  tank.name = 'tank';
  group.add(flow, up, tank);
  return group;
}
