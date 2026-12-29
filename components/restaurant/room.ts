/**
 * The mafia's restaurant (docs/specs/drive-mafia-restaurant.md): a long narrow room of dark wood and old
 * plaster, white cloths under low lamps, a street lamp through the blinds, and at the far end the table
 * of the Boss. The people are guests.ts; that all of it is a photograph is photograph.ts.
 */

import * as THREE from 'three';
import type { Bar } from '@/components/jazz/cellar';
import { ball, bottles, box, chair, LOOKS, lathe, stool } from '@/components/jazz/furniture';
import { type Hung, hang, photoSkin } from '@/components/jazz/photos';
import { beam, haze } from '@/components/jazz/skins';
import { bend, hoop, Kit, place, STUFF, skin, TAU, tube, V } from '@/components/lake/kit';
import {
  away,
  BOOKS,
  COUNTER,
  DOOR,
  HALL,
  HIS,
  KITCHEN,
  LAMPS,
  LEDGER,
  NICHE,
  STOOLS,
  TABLE_HIGH,
  TABLES,
  type Table,
  WAINSCOT,
  WINDOW,
} from '@/lib/art/mafia-restaurant';
import { linen, marble, plaster, shafts, street, tin, wisps } from './skins';
import * as ware from './tableware';

const { WARE } = ware;
const { half, high, from, to } = HALL;
const LEFT = Math.PI / 2;
const RIGHT = -Math.PI / 2;

/** A flat wall in its own metres: outline and holes, looking along +z of `at`. */
function wall(line: [number, number][], holes: [number, number][][], at: THREE.Matrix4) {
  const s = new THREE.Shape(line.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  return new THREE.ShapeGeometry(s, 24).applyMatrix4(at);
}
const square = (x0: number, x1: number, y0: number, y1: number): [number, number][] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
/** The mouth of the recess: straight sides, a flat arch. */
const mouth = (inset = 0): [number, number][] => {
  const w = NICHE.half + inset;
  const up = 2.05;
  const arch = Array.from({ length: 25 }, (_, i): [number, number] => {
    const a = (i / 24) * Math.PI;
    return [Math.cos(a) * w, up + Math.sin(a) * (NICHE.high - up + inset)];
  });
  return [[-w, 0], [w, 0], ...arch];
};

/** Raised panels of dark wood from x0 to x1 of a wall, with a rail over them. */
function panels(k: Kit, at: THREE.Matrix4, x0: number, x1: number, top = WAINSCOT) {
  const long = x1 - x0;
  const n = Math.max(1, Math.round(long / 0.62));
  const on = (x: number, y: number, z: number) => at.clone().multiply(place(x, y, z));
  k.add(box(long, top, 0.03), WARE.oak, on((x0 + x1) / 2, top / 2, 0.015));
  k.add(box(long, 0.16, 0.055), WARE.dark, on((x0 + x1) / 2, 0.08, 0.027));
  k.add(box(long, 0.05, 0.085), WARE.dark, on((x0 + x1) / 2, top, 0.042));
  k.add(box(long, 0.022, 0.06), WARE.dark, on((x0 + x1) / 2, top - 0.05, 0.03));
  const w = long / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w;
    const g = new THREE.CylinderGeometry(0.62, Math.SQRT1_2, 0.02, 4, 1)
      .rotateY(Math.PI / 4)
      .rotateX(Math.PI / 2)
      .scale(w - 0.13, top - 0.42, 1);
    k.add(g, WARE.oak, on(x, top / 2 + 0.05, 0.038));
    for (const s of [-1, 1]) {
      k.add(
        box(0.014, top - 0.38, 0.016),
        WARE.dark,
        on(x + s * (w / 2 - 0.05), top / 2 + 0.05, 0.035),
      );
      k.add(
        box(w - 0.1, 0.014, 0.016),
        WARE.dark,
        on(x, top / 2 + 0.05 + s * (top / 2 - 0.19), 0.035),
      );
    }
  }
}

function shell(add: (g: THREE.BufferGeometry, tint: 'wall' | 'tin' | 'floor') => void, k: Kit) {
  const long = to - from;
  const flat = (w: number, d: number) => {
    const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d);
    return g;
  };
  add(flat(half * 2, long).translate(0, 0, (from + to) / 2), 'floor');
  add(flat(NICHE.half * 2, NICHE.deep).translate(0, 0, from - NICHE.deep / 2), 'floor');
  add(
    flat(half * 2, long)
      .rotateX(Math.PI)
      .translate(0, high, (from + to) / 2),
    'tin',
  );
  for (const s of [-1, 1])
    add(
      wall(
        square(-long / 2, long / 2, 0, high),
        [],
        place(s * half, 0, (from + to) / 2, -s * LEFT),
      ),
      'wall',
    );
  add(wall(square(-half, half, 0, high), [mouth()], place(0, 0, from)), 'wall');
  add(wall(mouth(), [], place(0, 0, from - NICHE.deep)), 'wall');
  // The inside of the arch.
  const line = mouth().slice(1);
  const [at, uv, idx]: [number[], number[], number[]] = [[], [], []];
  let run = 0;
  [...line, [-NICHE.half, 0] as [number, number]].forEach(([x, y], i, all) => {
    if (i) run += Math.hypot(x - all[i - 1][0], y - all[i - 1][1]);
    for (const z of [0, -NICHE.deep]) {
      at.push(x, y, from + z);
      uv.push(z, run);
    }
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  add(g, 'wall');
  // The street wall, seen from inside; its x runs the other way.
  const w = WINDOW;
  add(
    wall(
      square(-half, half, 0, high),
      [
        square(-w.to, -w.from, w.sill, w.top),
        square(-DOOR.x - DOOR.half, -DOOR.x + DOOR.half, 0, DOOR.high),
      ],
      place(0, 0, to, Math.PI),
    ),
    'wall',
  );

  // Wood: beams, cornice, wainscot, the frame of the arch.
  for (let z = from + 1.5; z < to; z += 2.35)
    k.add(box(half * 2, 0.17, 0.2), WARE.dark, place(0, high - 0.085, z));
  for (const s of [-1, 1]) {
    k.add(
      box(0.12, 0.13, long),
      WARE.dark,
      place(s * (half - 0.06), high - 0.065, (from + to) / 2),
    );
    k.add(box(0.03, 0.05, long), WARE.dark, place(s * (half - 0.015), 2.72, (from + to) / 2));
  }
  panels(k, place(-half, 0, 0, LEFT), -to, -from);
  const kz = KITCHEN;
  panels(k, place(half, 0, 0, RIGHT), from, kz.z - kz.half - 0.12);
  panels(k, place(half, 0, 0, RIGHT), kz.z + kz.half + 0.12, to);
  panels(k, place(0, 0, from), -half, -NICHE.half - 0.1);
  panels(k, place(0, 0, from), NICHE.half + 0.1, half);
  panels(k, place(0, 0, to, Math.PI), -w.to - 0.06, half, w.sill - 0.02);
  const rim = mouth(0.05)
    .slice(1)
    .concat([[-NICHE.half - 0.05, 0]]);
  k.add(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        rim.map(([x, y]) => V(x, y, from + 0.02)),
        false,
        'chordal',
      ),
      120,
      0.065,
      8,
    ),
    WARE.dark,
  );
}

/** The bench of the Boss: buttoned leather round three sides of the recess. */
function throne(k: Kit) {
  const back = from - NICHE.deep + 0.12;
  const w = NICHE.half - 0.12;
  k.add(box(w * 2, 0.3, 0.75), WARE.dark, place(0, 0.15, back + 0.33));
  k.add(
    new THREE.CapsuleGeometry(0.1, w * 2 - 0.2, 8, 20).rotateZ(Math.PI / 2).scale(1, 0.95, 3.6),
    WARE.hide,
    place(0, 0.39, back + 0.34),
  );
  const n = 15;
  for (let i = 0; i < n; i++) {
    const x = -w + ((i + 0.5) / n) * w * 2;
    const g = new THREE.CapsuleGeometry((w / n) * 1.04, 0.78, 8, 14).scale(1, 1, 0.75);
    k.add(g, WARE.hide, place(x, 0.92, back));
    for (const y of [0.72, 1.06])
      k.add(ball(0.013, 10), STUFF.brass, place(x + w / n, y, back + 0.055));
  }
  k.add(box(w * 2 + 0.1, 0.07, 0.16), WARE.dark, place(0, 1.42, back));
}

function windowToStreet(k: Kit) {
  const { sill, top } = WINDOW;
  const [x0, x1] = [WINDOW.from, WINDOW.to];
  const mid = (x0 + x1) / 2;
  const wide = x1 - x0;
  for (const [x, y, w, h] of [
    [mid, sill - 0.03, wide + 0.3, 0.07],
    [mid, top + 0.05, wide + 0.24, 0.1],
    [x0 - 0.05, (sill + top) / 2, 0.1, top - sill],
    [x1 + 0.05, (sill + top) / 2, 0.1, top - sill],
    [mid, (sill + top) / 2, 0.06, top - sill],
  ])
    k.add(box(w, h, 0.14), WARE.dark, place(x, y, to));
  // The blinds: thin slats, tipped, on their tapes; one has slipped.
  const gaps: { x0: number; x1: number; y: number; z: number }[] = [];
  const step = 0.072;
  const slat = box(1, 0.004, 0.056);
  for (const [a, b] of [
    [x0 + 0.02, mid - 0.04],
    [mid + 0.04, x1 - 0.02],
  ]) {
    let i = 0;
    for (let y = top - 0.12; y > sill + 0.06; y -= step, i++) {
      const slip = a > mid && i === 17 ? 0.045 : 0;
      const m = new THREE.Matrix4()
        .makeRotationFromEuler(new THREE.Euler(0.5, 0, slip))
        .scale(V(b - a, 1, 1))
        .setPosition((a + b) / 2, y, to - 0.1);
      k.add(slat, WARE.oak, m);
      if (i % 2 === 0) gaps.push({ x0: a, x1: b, y: y - step / 2, z: to - 0.1 });
    }
    k.add(box(b - a, 0.06, 0.07), WARE.dark, place((a + b) / 2, top - 0.05, to - 0.1));
    for (const x of [a + 0.18, b - 0.18])
      k.add(box(0.02, top - sill - 0.1, 0.002), WARE.straw, place(x, (sill + top) / 2, to - 0.135));
  }
  // The door: a pane over a panel, half a curtain on a brass rod.
  const { x, half: h, high: t } = DOOR;
  for (const s of [-1, 1]) {
    k.add(box(0.1, t + 0.1, 0.16), WARE.dark, place(x + s * (h + 0.05), t / 2, to));
    k.add(box(0.12, t - 0.02, 0.05), WARE.oak, place(x + s * (h - 0.06), t / 2, to));
  }
  k.add(box(h * 2 + 0.3, 0.12, 0.16), WARE.dark, place(x, t + 0.06, to));
  k.add(box(h * 2, 0.9, 0.05), WARE.oak, place(x, 0.45, to));
  k.add(box(h * 2, 0.12, 0.05), WARE.oak, place(x, t - 0.07, to));
  k.add(
    tube(0.008, 0.008, h * 2 - 0.2, 8).rotateZ(Math.PI / 2),
    STUFF.brass,
    place(x, 1.62, to - 0.05),
  );
  k.add(ball(0.03, 16), STUFF.brass, place(x + h - 0.07, 1.02, to - 0.07));
  return gaps;
}

/** A small curtain that hangs in folds from a rod: `wide` by `long`, its own x and down. */
function curtain(wide: number, long: number, folds: number, deep: number) {
  const g = new THREE.PlaneGeometry(wide, long, folds * 10, 10).translate(0, -long / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / wide + 0.5;
    const d = -p.getY(i) / long;
    p.setZ(i, Math.sin(u * TAU * folds + Math.sin(u * 9)) * deep * (0.6 + 0.4 * d));
  }
  g.computeVertexNormals();
  return g;
}

function kitchenDoor(k: Kit) {
  const { z, half: h, high: t } = KITCHEN;
  const on = (x: number, y: number, d: number) => place(half, 0, z, RIGHT).multiply(place(x, y, d));
  for (const s of [-1, 1])
    k.add(box(0.11, t + 0.08, 0.1), WARE.dark, on(s * (h + 0.055), t / 2, 0.05));
  k.add(box(h * 2 + 0.3, 0.13, 0.12), WARE.dark, on(0, t + 0.06, 0.06));
  k.add(box(h * 2, t, 0.05), WARE.oak, on(0, t / 2, 0.03));
  k.add(box(0.012, t, 0.056), LOOKS.lacquer, on(0, t / 2, 0.032));
  for (const s of [-1, 1]) {
    k.add(new THREE.TorusGeometry(0.15, 0.018, 10, 40), STUFF.brass, on(s * 0.25, 1.58, 0.06));
    k.add(
      new THREE.CircleGeometry(0.148, 36),
      { colour: '#fff0d4', metal: 0, rough: 1, glow: 1.5, wood: -1 },
      on(s * 0.25, 1.58, 0.058),
    );
    k.add(box(0.2, 0.3, 0.004), STUFF.brass, on(s * 0.25, 0.24, 0.058));
    k.add(box(0.07, 0.24, 0.004), STUFF.brass, on(s * 0.06, 1.12, 0.058));
  }
}

/** The coffee machine: an upright boiler of brass with a dome, two arms and a gauge. */
function machine(k: Kit, at: THREE.Matrix4) {
  const add = (g: THREE.BufferGeometry, s: ware.Ware, x = 0, y = 0, z = 0) =>
    k.add(g, s, at.clone().multiply(place(x, y, z)));
  add(box(0.5, 0.05, 0.4), STUFF.brass, 0, 0.06);
  add(
    lathe(
      [
        [0, 1.02],
        [0.016, 1.0],
        [0.024, 0.965],
        [0.012, 0.94],
        [0.05, 0.915],
        [0.14, 0.86],
        [0.18, 0.77],
        [0.2, 0.765],
        [0.2, 0.735],
        [0.17, 0.73],
        [0.17, 0.2],
        [0.2, 0.18],
        [0.21, 0.09],
      ],
      44,
    ),
    { ...STUFF.brass, rough: 0.16, wood: -1 },
  );
  for (const y of [0.3, 0.52]) add(hoop(0.172, 0.009, 44), STUFF.gold, 0, y);
  add(tube(0.055, 0.055, 0.03, 24).rotateX(Math.PI / 2), STUFF.brass, 0, 0.62, 0.18);
  add(tube(0.046, 0.046, 0.004, 24).rotateX(Math.PI / 2), WARE.china, 0, 0.62, 0.197);
  add(box(0.004, 0.036, 0.003), WARE.ink, 0.008, 0.63, 0.201);
  for (const s of [-1, 1]) {
    add(tube(0.03, 0.035, 0.05, 18), LOOKS.chrome, s * 0.1, 0.37, 0.22);
    add(
      bend(
        [V(s * 0.1, 0.4, 0.22), V(s * 0.1, 0.42, 0.18), V(s * 0.09, 0.42, 0.12)],
        0.018,
        0.02,
        10,
      ),
      STUFF.brass,
    );
    add(tube(0.011, 0.014, 0.14, 12).rotateX(Math.PI / 2.2), WARE.ink, s * 0.1, 0.36, 0.31);
    add(
      bend(
        [V(s * 0.17, 0.45, 0.04), V(s * 0.25, 0.44, 0.08), V(s * 0.26, 0.24, 0.1)],
        0.007,
        0.02,
        8,
      ),
      LOOKS.chrome,
    );
  }
}

function counter(k: Kit, clear: Kit) {
  const { x, from: a, to: b, high: h, deep } = COUNTER;
  const mid = (a + b) / 2;
  const long = b - a;
  k.add(
    box(deep + 0.08, 0.06, long + 0.1),
    { ...WARE.china, colour: '#8f877a' },
    place(x, h - 0.03, mid),
  );
  k.add(box(deep - 0.1, h - 0.06, long - 0.04), WARE.dark, place(x, (h - 0.06) / 2, mid));
  panels(k, place(x - deep / 2 + 0.05, 0, mid, RIGHT), -long / 2 + 0.03, long / 2 - 0.03, h - 0.09);
  k.add(
    tube(0.02, 0.02, long, 12).rotateX(LEFT),
    STUFF.brass,
    place(x - deep / 2 - 0.1, 0.18, mid),
  );
  for (const z of STOOLS) stool(k, place(x - deep / 2 - 0.36, 0, z), 0.74, WARE.hide);
  // Behind it, up the wall: shelves of bottles between posts, a clock in the middle.
  const back = half - 0.15;
  k.add(box(0.36, 0.9, long), WARE.dark, place(back - 0.06, 0.45, mid));
  k.add(
    box(0.4, 0.04, long + 0.06),
    { ...WARE.china, colour: '#8f877a' },
    place(back - 0.06, 0.92, mid),
  );
  for (const [i, y] of [1.32, 1.68, 2.04].entries()) {
    k.add(box(0.2, 0.025, long), WARE.oak, place(back + 0.03, y, mid));
    for (const [j, z] of [a + long / 6, mid, b - long / 6].entries())
      if (i || j)
        bottles(
          k,
          place(back + 0.02, 0, z, RIGHT),
          long / 3 - 0.16,
          y + 0.013,
          7 + i * 5 + j * 11,
          0.03,
        );
  }
  for (let i = 0; i <= 3; i++)
    k.add(box(0.24, 1.62, 0.06), WARE.oak, place(back + 0.02, 1.72, a + (i / 3) * long));
  k.add(box(0.32, 0.11, long + 0.16), WARE.dark, place(back - 0.01, 2.56, mid));
  machine(k, place(x + 0.03, h, 2.55, RIGHT));
  for (let i = 0; i < 5; i++) {
    const at = place(x - 0.08 + (i % 2) * 0.11, h, 1.75 - i * 0.075);
    k.add(
      lathe(
        [
          [0, 0.004],
          [0.02, 0.004],
          [0.034, 0.045],
          [0.031, 0.045],
          [0.018, 0.008],
        ],
        20,
      ),
      WARE.china,
      at,
    );
  }
  // A till, all scrolls and keys.
  const till = place(x + 0.02, h, -1.15, RIGHT);
  const put = (g: THREE.BufferGeometry, s: ware.Ware, px: number, y: number, z: number, tip = 0) =>
    k.add(
      g,
      s,
      till.clone().multiply(new THREE.Matrix4().makeRotationX(tip).setPosition(px, y, z)),
    );
  put(box(0.42, 0.13, 0.36), STUFF.dark, 0, 0.065, 0);
  put(box(0.4, 0.26, 0.16), STUFF.dark, 0, 0.26, -0.09);
  put(box(0.32, 0.09, 0.05), STUFF.brass, 0, 0.42, -0.09);
  put(box(0.28, 0.06, 0.054), WARE.china, 0, 0.42, -0.088);
  for (let i = 0; i < 18; i++)
    put(
      tube(0.011, 0.011, 0.02, 12),
      WARE.china,
      -0.15 + (i % 6) * 0.06,
      0.16 + Math.floor(i / 6) * 0.035,
      0.09 - Math.floor(i / 6) * 0.045,
      0.5,
    );
  for (const z of [0.15, 0.32]) ware.wineGlass(k, clear, place(x - 0.1, h, z), z > 0.2 ? 0.6 : 0);
}

function telephone(k: Kit, at: THREE.Matrix4) {
  const add = (g: THREE.BufferGeometry, s: ware.Ware, x: number, y: number, z: number) =>
    k.add(g, s, at.clone().multiply(place(x, y, z)));
  add(box(0.22, 0.42, 0.12), WARE.oak, 0, 0, 0.06);
  add(box(0.26, 0.03, 0.17), WARE.dark, 0, -0.14, 0.085);
  for (const s of [-1, 1])
    add(ball(0.036, 18).scale(1, 1, 0.6), STUFF.brass, s * 0.045, 0.14, 0.125);
  add(
    bend([V(0, 0.0, 0.12), V(0, 0.02, 0.19), V(0, 0.04, 0.22)], 0.012, 0.02, 10),
    WARE.ink,
    0,
    0,
    0,
  );
  add(
    lathe(
      [
        [0.012, 0],
        [0.018, 0.02],
        [0.04, 0.06],
        [0.036, 0.06],
      ],
      22,
    ).rotateX(1.3),
    WARE.ink,
    0,
    0.04,
    0.21,
  );
  add(tube(0.017, 0.013, 0.13, 14), WARE.ink, -0.15, 0.0, 0.07);
  add(
    lathe(
      [
        [0.013, 0],
        [0.034, -0.05],
        [0.03, -0.05],
      ],
      20,
    ),
    WARE.ink,
    -0.15,
    -0.06,
    0.07,
  );
  add(
    bend(
      [V(-0.15, 0.065, 0.07), V(-0.2, -0.12, 0.09), V(-0.13, -0.33, 0.08), V(-0.05, -0.2, 0.06)],
      0.0045,
      0.02,
      7,
    ),
    WARE.ink,
    0,
    0,
    0,
  );
}

const hatLine: [number, number][] = [
  [0, 0.115],
  [0.05, 0.12],
  [0.088, 0.105],
  [0.1, 0.03],
  [0.103, 0.004],
  [0.175, 0.008],
  [0.178, 0.003],
  [0.1, -0.004],
];
export function hat(k: Kit, at: THREE.Matrix4) {
  k.add(lathe(hatLine, 44).scale(1, 1, 1.16), { ...WARE.ink, rough: 0.95 }, at);
  k.add(
    tube(0.1035, 0.105, 0.03, 44, true).scale(1, 1, 1.16),
    WARE.ink,
    at.clone().multiply(place(0, 0.022, 0)),
  );
}

/** Where they leave hats, coats, and what they came with. */
function coats(k: Kit) {
  const [x, z] = [half - 0.45, to - 0.55];
  k.add(tube(0.018, 0.022, 1.85, 14), WARE.dark, place(x, 0.92, z));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    k.add(
      bend(
        [
          V(x, 0.2, z),
          V(x + Math.sin(a) * 0.18, 0.16, z + Math.cos(a) * 0.18),
          V(x + Math.sin(a) * 0.27, 0, z + Math.cos(a) * 0.27),
        ],
        0.014,
        0.04,
        8,
      ),
      WARE.dark,
    );
    k.add(
      bend(
        [
          V(x, 1.66, z),
          V(x + Math.sin(a) * 0.12, 1.66, z + Math.cos(a) * 0.12),
          V(x + Math.sin(a) * 0.17, 1.76, z + Math.cos(a) * 0.17),
        ],
        0.011,
        0.03,
        8,
      ),
      WARE.dark,
    );
    if (i < 3)
      hat(
        k,
        new THREE.Matrix4()
          .makeRotationFromEuler(new THREE.Euler(0.4 * Math.cos(a), a, -0.4 * Math.sin(a)))
          .setPosition(x + Math.sin(a) * 0.15, 1.77, z + Math.cos(a) * 0.15),
      );
  }
  for (const a of [3.4, 5.0]) {
    const g = new THREE.CylinderGeometry(0.06, 0.19, 1.12, 60, 12, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const w = Math.atan2(p.getX(i), p.getZ(i));
      const d = 0.5 - p.getY(i) / 1.12;
      const r = 1 + 0.16 * d * Math.sin(w * 6 + a) + 0.5 * Math.exp(-(((d - 0.13) / 0.1) ** 2));
      p.setXYZ(i, p.getX(i) * r, p.getY(i), p.getZ(i) * r * 0.72);
    }
    g.computeVertexNormals();
    k.add(
      g,
      { colour: a > 4 ? '#2a241d' : '#0d0b0a', metal: 0, rough: 0.95, wood: -1 },
      place(x + Math.sin(a) * 0.17, 1.12, z + Math.cos(a) * 0.17, a),
    );
  }
}
/** A violin case standing on its end. Nobody here plays. */
export function violinCase(k: Kit, at: THREE.Matrix4) {
  const line: [number, number][] = [
    [0.0, 0],
    [0.12, 0.03],
    [0.135, 0.13],
    [0.105, 0.24],
    [0.115, 0.36],
    [0.075, 0.45],
    [0.05, 0.78],
    [0.0, 0.8],
  ];
  const c = new THREE.SplineCurve([
    ...line.map(([x, y]) => new THREE.Vector2(x, y)),
    ...line
      .slice(1, -1)
      .reverse()
      .map(([x, y]) => new THREE.Vector2(-x, y)),
    new THREE.Vector2(0, 0),
  ]);
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(c.getPoints(70)), {
    depth: 0.09,
    bevelSize: 0.012,
    bevelThickness: 0.014,
    bevelSegments: 3,
  });
  k.add(g, WARE.hide, at);
  const edge = c.getPoints(70).map((p) => V(p.x * 1.1, p.y * 1.01 - 0.004, 0.045));
  k.add(bend(edge, 0.004, 0.02, 6), STUFF.brass, at);
  for (const y of [0.12, 0.34])
    k.add(box(0.02, 0.035, 0.03), STUFF.brass, at.clone().multiply(place(0.128, y, 0.045)));
  k.add(
    bend(
      [V(0.125, 0.18, 0.045), V(0.165, 0.2, 0.045), V(0.165, 0.27, 0.045), V(0.122, 0.29, 0.045)],
      0.009,
      0.02,
      8,
    ),
    WARE.hide,
    at,
  );
}

function lamp(k: Kit, { x, y, z, r }: (typeof LAMPS)[number]) {
  k.add(tube(0.006, 0.006, high - y - 0.1, 6), WARE.ink, place(x, (high + y) / 2 + 0.05, z));
  k.add(
    lathe(
      [
        [r, 0],
        [r * 0.94, 0.045],
        [r * 0.6, 0.12],
        [r * 0.24, 0.17],
        [r * 0.2, 0.25],
        [0, 0.26],
      ],
      48,
    ),
    { colour: '#141210', metal: 0.4, rough: 0.28, wood: -1 },
    place(x, y, z),
  );
  k.add(
    lathe(
      [
        [r * 0.985, 0.002],
        [r * 0.92, 0.043],
        [r * 0.57, 0.115],
        [0, 0.15],
      ],
      48,
    ),
    { ...WARE.china, glow: 0.75 },
    place(x, y, z),
  );
  k.add(hoop(r, 0.005, 48), STUFF.brass, place(x, y, z));
  k.add(ball(0.045, 20), { ...STUFF.bulb, colour: '#fff0d2', glow: 6 }, place(x, y + 0.055, z));
}

/** Faces from the wall of the old days. */
const LEFT_WALL: Hung[] = [
  { of: 'captain', x: 5.6, y: 1.98, wide: 0.52 },
  { of: 'four', x: 4.85, y: 2.05, wide: 0.6, tilt: 0.02 },
  { of: 'fight', x: 3.3, y: 2.0, wide: 0.86, tilt: -0.015, wood: LOOKS.lacquer },
  { of: 'train', x: 2.4, y: 2.18, wide: 0.5 },
  { of: 'miners', x: 2.4, y: 1.7, wide: 0.5, tilt: 0.03 },
  { of: 'saxophone', x: 0.35, y: 1.98, wide: 0.78, tilt: 0.012 },
  { of: 'scavengers', x: -0.6, y: 2.12, wide: 0.56, tilt: -0.02 },
  { of: 'ring', x: -1.4, y: 1.95, wide: 0.6 },
  { of: 'clock', x: -3.2, y: 2.0, wide: 0.66, tilt: 0.02 },
];

function lay(k: Kit, clear: Kit, t: Table, nr: number) {
  const on = (a: number, d: number, side = 0) =>
    place(
      t.x + Math.sin(a) * d + Math.cos(a) * side,
      TABLE_HIGH,
      t.z + Math.cos(a) * d - Math.sin(a) * side,
      a,
    );
  for (const a of t.chairs)
    chair(
      k,
      place(t.x + Math.sin(a) * away(t), 0, t.z + Math.cos(a) * away(t), a + Math.PI),
      0.46,
      WARE.oak,
      WARE.hide,
    );
  if (nr === 3) {
    ware.stakes(k, place(t.x, TABLE_HIGH, t.z));
    ware.ashtray(k, on(1.4, 0.3));
    return;
  }
  const seats =
    t === HIS ? [...t.chairs, Math.PI] : nr === 1 ? [Math.PI] : nr === 2 ? [] : t.chairs;
  const d = t.r - (t === HIS ? 0.2 : 0.17);
  for (const a of seats) {
    if (t === HIS && a === BOOKS) {
      ware.ledger(k, on(a, away(t) - LEDGER.ahead));
      ware.wineGlass(k, clear, on(a - 0.5, t.r - 0.22), 0.5);
      continue;
    }
    ware.plate(k, on(a, d));
    // Yours is not in the room's one piece: you eat it.
    if (t !== HIS || a) ware.pasta(k, on(a, d), Math.round(a * 10) + 20 + nr, 0.75);
    ware.knife(k, on(a, d, 0.175));
    if ((a === 0 || a === Math.PI) && (t !== HIS || a)) ware.fork(k, on(a, d, -0.175));
    ware.wineGlass(
      k,
      clear,
      on(a + (t === HIS ? 0.36 : 0.5), t.r - 0.3 + (t === HIS ? 0 : 0.12)),
      0.35 + ((a * 7) % 0.4),
    );
  }
  if (t === HIS) {
    ware.candle(k, on(2.2, 0.2));
    ware.carafe(k, clear, on(-1.0, 0.24));
    ware.bread(k, on(0.9, 0.36));
    ware.ashtray(k, on(2.65, 0.52));
  } else if (nr === 2) {
    ware.candle(k, on(0.4, 0.2));
    ware.ashtray(k, on(2.4, 0.24));
    ware.wineGlass(k, clear, on(3.7, 0.24), 0.5);
    hat(k, on(1.2, 0.2));
  } else {
    ware.candle(k, on(1.57, 0.27));
    ware.bread(k, on(-1.57, 0.22));
  }
}

export interface RestaurantOpts {
  fine?: boolean;
  size?: number;
  lamps?: 'all' | 'few';
}

export function restaurant({ fine = true, size = 1, lamps = 'all' }: RestaurantOpts = {}): Bar {
  const group = new THREE.Group();
  group.scale.setScalar(size);
  const clock = { value: 0 };
  const wood = skin(null, fine);
  const mats: THREE.MeshStandardMaterial[] = [wood];
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, casts = true) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = casts;
    o.receiveShadow = true;
    group.add(o);
    return o;
  };
  const worn = (m: THREE.MeshStandardMaterial) => {
    mats.push(m);
    return m;
  };
  const k = new Kit(fine);
  const clear = new Kit(fine);
  const skins = { wall: worn(plaster()), tin: worn(tin()), floor: worn(marble()) };
  shell((g, s) => mesh(g, skins[s], s === 'wall'), k);
  throne(k);
  const gaps = windowToStreet(k);
  kitchenDoor(k);
  counter(k, clear);
  telephone(k, place(half, 1.52, KITCHEN.z - 1.25, RIGHT));
  coats(k);
  violinCase(
    k,
    new THREE.Matrix4()
      .makeRotationFromEuler(new THREE.Euler(-0.17, 0.35, 0))
      .setPosition(-2.15, 0.005, from + 0.32),
  );
  for (const l of LAMPS) lamp(k, l);
  const sheet = worn(linen());
  [HIS, ...TABLES].forEach((t, i) => {
    const nr = i - 1;
    mesh(cloth(t, nr), sheet).position.set(t.x, 0, t.z);
    k.add(
      tube(0.05, 0.05, TABLE_HIGH - 0.03, 12),
      WARE.dark,
      place(t.x, TABLE_HIGH / 2 - 0.02, t.z),
    );
    k.add(tube(0.2, 0.24, 0.04, 24), WARE.dark, place(t.x, 0.02, t.z));
    lay(k, clear, t, nr);
  });
  mesh(curtain(DOOR.half * 2 - 0.22, 0.72, 7, 0.018).translate(DOOR.x, 1.62, to - 0.05), sheet);
  const frames = new Kit(fine);
  mesh(
    hang(
      frames,
      place(-half + 0.02, 0, 0, LEFT),
      LEFT_WALL.map((h) => ({ ...h, wood: h.wood ?? WARE.dark })),
    ),
    worn(photoSkin()),
  );
  mesh(
    hang(frames, place(0, 0, from - NICHE.deep + 0.03), [
      { of: 'family', x: 0, y: 2.0, wide: 1.12, wood: { ...STUFF.dark, colour: '#6e5128' } },
    ]),
    worn(photoSkin()),
  );
  mesh(frames.done(), wood);
  mesh(k.done(), wood);
  const glass = worn(skin(null, false));
  glass.transparent = true;
  glass.opacity = 0.2;
  glass.depthWrite = false;
  mesh(clear.done(), glass, false).renderOrder = 3;

  // The street, and its lamp through the blinds.
  const out = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.4), street());
  out.position.set(-0.4, 1.7, to + 0.9);
  out.rotation.y = Math.PI;
  group.add(out);

  const fan = new Kit(fine);
  fan.add(
    lathe(
      [
        [0, -0.1],
        [0.08, -0.08],
        [0.1, 0],
        [0.06, 0.07],
        [0, 0.08],
      ],
      28,
    ),
    STUFF.dark,
  );
  for (let i = 0; i < 4; i++)
    fan.add(
      box(0.13, 0.012, 0.72).rotateZ(0.16).translate(0, 0, 0.5),
      WARE.oak,
      place(0, 0, 0, (i / 4) * TAU),
    );
  const blades = mesh(fan.done(), wood);
  blades.position.set(0.3, high - 0.55, 1.6);
  const rod = new THREE.Mesh(
    new Kit(fine).add(tube(0.014, 0.014, 0.5, 8), STUFF.dark).done(),
    wood,
  );
  rod.position.set(0.3, high - 0.27, 1.6);
  group.add(rod);

  const spot = (
    c: string,
    power: number,
    a: THREE.Vector3,
    b: THREE.Vector3,
    angle: number,
    soft: number,
    shade: number,
    near = 0.08,
  ) => {
    const l = new THREE.SpotLight(c, power * size ** 1.6, 26 * size, angle, soft, 1.6);
    l.position.copy(a);
    l.target.position.copy(b);
    if (shade) {
      l.castShadow = true;
      l.shadow.mapSize.set(shade, shade);
      l.shadow.bias = -0.0005;
      l.shadow.normalBias = 0.012 * size;
      l.shadow.radius = 3;
      l.shadow.camera.near = near * size;
    }
    group.add(l, l.target);
    return l;
  };
  const point = (c: string, power: number, x: number, y: number, z: number, reach: number) => {
    const l = new THREE.PointLight(c, power * size ** 1.7, reach * size, 1.7);
    l.position.set(x, y, z);
    group.add(l);
  };
  const WARM = '#ffe9cc';
  const all = lamps === 'all';
  LAMPS.forEach((l, i) => {
    spot(
      WARM,
      i ? 15 : 17,
      V(l.x, l.y + 0.03, l.z),
      V(l.x, 0, l.z),
      1.2,
      0.55,
      all ? (i ? 1024 : 2048) : 0,
    );
    // What the white cloth throws back up into their faces.
    if (all || !i) point(WARM, i ? 0.7 : 1.5, l.x, TABLE_HIGH + 0.25, l.z, 2.6);
    const cone = beam(l.r * 0.9, l.r + 1.15, 1.35, '#ffeccf', 0.075, clock);
    cone.position.set(l.x, l.y, l.z);
    group.add(cone);
  });
  // The street lamp.
  const [a, b] = [V(-4.7, 5.0, to + 5.2), V(-0.55, 0.45, 1.6)];
  spot('#fff3df', 620, a, b, 0.42, 0.3, all ? 2048 : 1024, 2);
  const way = V((WINDOW.from + WINDOW.to) / 2, 1.85, to).sub(a);
  group.add(shafts(gaps, way, 5.6, 0.1, clock));
  // The kitchen's light through its two round panes, and what comes back off the bottles.
  if (all)
    spot('#fff0d8', 22, V(half + 0.5, 2.0, KITCHEN.z), V(1.6, 0.4, KITCHEN.z + 0.3), 0.5, 0.8, 0);
  point(WARM, 5, half - 0.75, 2.45, 0.9, 4.2);
  point(WARM, 2.2, 0, 2.55, from - 0.35, 2.6);
  // A little from your side of the table, so that his face is a face.
  point(WARM, 1.5, 0.75, 1.75, HIS.z + 1.0, 2.6);
  if (all) point(WARM, 1.6, DOOR.x, 1.9, to - 0.6, 3);
  group.add(new THREE.HemisphereLight('#a59a88', '#4a443b', 0.55));
  group.add(
    haze(
      [
        { at: [0, 2.2, -5.0], wide: 6, high: 1.7, k: 0.05 },
        { at: [1, 2.4, -1.8], wide: 6, high: 1.6, k: 0.05 },
        { at: [-1.6, 2.2, 2.6], wide: 6, high: 1.8, k: 0.045 },
      ],
      '#ffe6c4',
      clock,
      size,
    ),
  );
  group.add(
    wisps(
      [
        { at: V(-0.5, 1.18, -6.36), high: 0.95, k: 0.42 },
        { at: V(TABLES[2].x + 0.21, TABLE_HIGH + 0.05, TABLES[2].z - 0.18), high: 1.3, k: 0.55 },
        { at: V(TABLES[3].x + 0.38, TABLE_HIGH + 0.05, TABLES[3].z + 0.05), high: 1.1, k: 0.4 },
      ],
      clock,
      size,
    ),
  );
  return {
    group,
    dress(env) {
      for (const m of mats) {
        m.envMap = env;
        m.needsUpdate = true;
      }
    },
    update(t) {
      clock.value = t;
      blades.rotation.y = t * 0.9;
    },
  };
}

const cloth = (t: Table, nr: number) =>
  t === HIS
    ? ware.cloth(t.r, TABLE_HIGH, 0.09, true, 1)
    : ware.cloth(t.r, TABLE_HIGH, t.round ? 0.34 : 0.36, t.round, nr * 1.7);
