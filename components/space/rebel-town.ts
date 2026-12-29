/**
 * The Rebel town (docs/specs/drive-towns.md): what is left of an old ship, and
 * the people who stayed. A street of patched huts, warm at every door, running into the low sun
 * under the ship's broken ring. Everything here has been mended. Nothing is pumped.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DRUMS, inTown, MARKET, MASTS, PUMPS, REBEL_TOWN, STEW } from '@/lib/art/faction-towns';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { BIKER_BAR, inward, LOUNGE, MIDDLE, RING, ringAt } from '@/lib/art/rebel-plan';
import { townBeat } from '@/lib/art/town-beat';
import { bikerDoor } from './biker-door';
import { halos, type Shade } from './copper';
import { electronicsShop } from './electronics-shop';
import { AIR, inAir } from './mars-air';
import { fires } from './mars-fire';
import { chance } from './mars-land';
import { hangar, jetHouse, jetTower, planeHouse, wingHouse } from './plane-houses';
import { fin, wing } from './plane-parts';
import { prayerPlaces } from './prayer-lights';
import { rebelShip } from './rebel-ship';
import { robotLounge } from './robot-lounge';
import {
  barrel,
  beating,
  clothOf,
  crate,
  fireBowl,
  HALF,
  pools,
  type Smoke,
  sheetSkin,
  smokes,
  stall,
  TAU,
  TownForge,
  V,
  wallLamp,
} from './town-kit';
import { chandelier, dustBeams } from './town-lights';
import { liquid, liquidWorks } from './town-liquid';
import { walls } from './town-walls';
import { dish, wires } from './town-wires';

const RUST = ['#9c5a34', '#7d4527', '#b0703f', '#8a5a3c', '#6d3d26', '#a8623a'];
const CHROME = ['#cfc6b8', '#b9b0a4', '#d8cdbb'];
const PAINT = ['#b98a3e', '#8c3a22', '#c9a36a', '#6f6a4c'];
/** All the flags in town are one red (asked 2026-12-27: "the flags above need to be only one color"). */
const RED = 'madder';
/** The tents and the shade between houses are beige and brown (asked 2026-12-27: "those tissue …
 * generally maybe beige, maybe brown"). */
const TENTS = ['beige', 'umber', 'linen'] as const;
/** Every house is one colour, and one in four is chrome. */
const HOUSES = ['#8f3f26', '#9c5a34', '#84412b', CHROME[1]] as const;
const LAMP = '#ff9440';
/** What is for sale. */
const GOODS = ['#b9793a', '#8c3a22', '#cfc6b8'] as const;
/** Half the street's width. */
const STREET = 10;

type R = () => number;
const pick = <T>(r: R, a: readonly T[]) => a[Math.floor(r() * a.length)];

/** A wall `w` wide and `h` high, facing +x at x: wide sheets, nearly all of one colour. */
function patched(f: TownForge, x: number, w: number, h: number, y: number, r: R, own?: string) {
  const base = own ?? pick(r, HOUSES);
  const n = Math.max(1, Math.round(w / (2.8 + r())));
  for (let i = 0; i < n; i++) {
    const wide = w / n;
    const off = x + 0.06 + 0.08 * (i % 2);
    // One sheet in ten was found somewhere else.
    f.dyed(r() < 0.1 ? CHROME[0] : base, () =>
      f.sheet(wide + 0.12, h, [off, y, -w / 2 + (i + 0.5) * wide], 'copper'),
    );
  }
}

/** A window with bars across it and a warm room behind. */
function pane(f: TownForge, x: number, y: number, z: number, w: number, h: number, lit = true) {
  f.box([0.16, h + 0.4, w + 0.4], [x, y - 0.2, z], 'iron');
  f.box([0.18, h, w], [x + 0.02, y, z], lit ? 'window' : 'iron');
  for (const k of [-1 / 6, 1 / 6]) f.box([0.24, h, 0.09], [x + 0.02, y, z + k * w], 'iron');
  f.box([0.24, 0.09, w], [x + 0.02, y + h * 0.5, z], 'iron');
  f.box([0.5, 0.12, w + 0.6], [x + 0.2, y - 0.3, z], 'burnt');
  if (lit) f.lamp(x + 1.2, y + h / 2, z, 7, 0.75, 0);
}

function porthole(f: TownForge, x: number, y: number, z: number, rad: number) {
  const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HALF);
  f.at(x, y, z, q, () => {
    f.dyed(CHROME[0], () =>
      f.shaft([rad * 1.3, rad * 1.22, 0.28], [0, -0.1, 0], 'sand', { seg: 24, plate: 2 }),
    );
    f.shaft([rad, rad, 0.1], [0, 0.14, 0], 'window', { seg: 24 });
    f.lamp(0, 1.4, 0, 8, 0.8, 0);
  });
}

function door(f: TownForge, x: number, z: number, r: R, open = r() < 0.5) {
  f.box([0.24, 4.5, 3], [x, 0, z], 'iron');
  f.box([0.26, 3.9, 2.2], [x + 0.03, 0.1, z], open ? 'window' : 'burnt', { plate: 1.6 });
  if (open) {
    // The door itself, folded back, and the light it lets out.
    f.at(x + 0.2, 0.1, z - 1.2, 0.5, () =>
      f.dyed(pick(r, PAINT), () => f.box([2, 3.8, 0.12], [1, 0, 0], 'copper', { plate: 1.5 })),
    );
    f.lamp(x + 2, 1.8, z, 11, 1.5, 0);
  }
  wallLamp(f, x + 0.1, 5, z);
}

/** A roof of tin sheets, sloping down toward +x and hanging over the edge. */
function tinRoof(f: TownForge, w: number, d: number, h: number, r: R, lift = 1.3) {
  const slope = Math.atan2(lift, d);
  const long = Math.hypot(lift, d) + 2;
  const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), HALF - slope);
  // (A sheet stands up facing +x: laid over, its length runs back along -x.)
  const own = pick(r, RUST);
  f.at(1.4, h - 0.45, 0, q, () => {
    for (let z = -w / 2 - 0.4; z < w / 2 + 0.2; z += 2.6)
      f.dyed(own, () =>
        f.sheet(2.75, long + 0.5 * r(), [0.03 * r(), -0.4 * r(), z + 1.3], 'copper', 0.7),
      );
  });
}

function stovepipe(f: TownForge, x: number, y: number, z: number, out: Smoke[]) {
  f.shaft([0.24, 0.24, 3.2], [x, y, z], 'iron', { seg: 10 });
  f.shaft([0.5, 0.08, 0.4], [x, y + 3.4, z], 'iron', { seg: 10 });
  out.push({ at: f.where(x, y + 3.6, z), wide: 0.8, high: 15 });
}

/** A hut with its front on +x at x 0 and its back at -d. */
function hut(f: TownForge, w: number, d: number, floors: number, r: R, smoke: Smoke[]) {
  const h = 5.4 * floors;
  f.dyed(RUST[4], () => f.box([d, h, w], [-d / 2, 0, 0], 'burnt', { plate: 3 }));
  const own = pick(r, HOUSES);
  patched(f, 0, w, h, 0, r, own);
  for (const s of [-1, 1]) f.at(-d / 2, 0, 0, s * HALF, () => patched(f, w / 2, d, h, 0, r, own));
  tinRoof(f, w, d, h + 0.9, r);
  const side = r() < 0.5 ? -1 : 1;
  door(f, 0.25, side * w * 0.24, r);
  if (r() < 0.45) porthole(f, 0.35, 2.7, -side * w * 0.24, 0.85);
  else pane(f, 0.3, 1.7, -side * w * 0.24, 2.6, 1.9, r() < 0.85);
  if (floors > 1) {
    // The upper floor steps out onto a balcony, with a rail and a lamp.
    const y = 5.6;
    f.box([2.6, 0.2, w * 0.96], [1.2, y, 0], 'burnt', { plate: 1.2 });
    for (const k of [-0.46, 0, 0.46]) {
      f.box([0.22, y, 0.22], [2.3, 0, k * w], 'iron');
      f.box([0.12, 1.7, 0.12], [2.4, y, k * w], 'iron');
    }
    for (const v of [0.85, 1.65])
      f.bar(V(2.4, y + v, -w * 0.47), V(2.4, y + v, w * 0.47), 0.07, 'iron');
    pane(f, 0.3, y + 1.5, -w * 0.22, 2.4, 2.1);
    pane(f, 0.3, y + 1.5, w * 0.22, 2.4, 2.1, r() < 0.6);
  } else if (r() < 0.75) {
    // A porch: a tin roof on two poles, a bench, and a lamp left on.
    const y = 4.75;
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -0.16);
    f.at(0.1, y + 0.4, 0, q, () =>
      f.dyed(pick(r, RUST), () =>
        f.box([3.8, 0.1, w * 0.9], [1.9, 0, 0], 'copper', { plate: 1.3 }),
      ),
    );
    for (const k of [-0.42, 0.42]) f.box([0.2, y - 0.25, 0.2], [3.5, 0, k * w], 'iron');
    f.box([0.9, 0.16, 2.6], [1.1, 1, -side * w * 0.24], 'burnt');
    for (const k of [-1, 1]) f.box([0.7, 1, 0.14], [1.1, 0, -side * w * 0.24 + k], 'iron');
  }
  if (r() < 0.7) stovepipe(f, -d * 0.6, h + 0.6, w * (r() - 0.5) * 0.6, smoke);
  if (r() < 0.6) antenna(f, -d * 0.3, h + 1, w * (r() - 0.5) * 0.7, 4 + 5 * r());
  for (let i = 0; i < 3; i++) {
    const z = (r() - 0.5) * w;
    if (Math.abs(z - side * w * 0.24) < 2.2) continue;
    if (r() < 0.5) barrel(f, 0.9 + r(), z);
    else crate(f, 1.1 + r(), z, 1 + 0.6 * r(), r() * 3);
  }
}

function antenna(f: TownForge, x: number, y: number, z: number, h: number) {
  f.bar(V(x, y - 1.5, z), V(x, y + h, z), 0.09, 'iron');
  for (const [k, l] of [
    [0.7, 1.5],
    [0.82, 1.1],
    [0.94, 0.7],
  ])
    f.bar(V(x, y + h * k, z - l), V(x, y + h * k, z + l), 0.05, 'iron');
}

/** A length of the old ship's hull, lying on its side and lived in: chrome, ribs, round windows. */
function hullHouse(f: TownForge, rad: number, long: number, r: R) {
  const lie = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);
  f.at(-rad, rad * 0.62, -long / 2, lie, () => {
    f.dyed(CHROME[0], () =>
      f.turned(
        [
          [rad * 0.5, -rad * 0.62],
          [rad * 0.86, -rad * 0.34],
          [rad, 0],
          [rad, 0],
          [rad, long],
          [rad, long],
          [rad * 0.9, long + 0.2],
          [0.01, long + 0.2],
        ],
        [0, 0, 0],
        'sand',
        { seg: 40, plate: 2.6 },
      ),
    );
    for (let u = 0; u <= long; u += long / 5) f.hoop(rad + 0.06, 0.16, u, 'burnt', 0, TAU, 40);
  });
  for (const k of [-0.32, 0.0, 0.32]) porthole(f, -rad + rad * 0.985, rad * 0.8, k * long, 0.85);
  f.at(-0.2, 0, long * 0.46, 0, () => door(f, 0, 0, r, true));
  // A greenhouse on its back: beans and tomatoes under old cockpit glass.
  f.at(-rad, rad * 1.5, -long * 0.18, 0, () => greenhouse(f, rad * 0.62));
}

/** Old cockpit glass over green things, lamplight inside. */
function greenhouse(f: TownForge, rad: number) {
  f.shaft([rad * 1.06, rad * 1.02, 1], [0, -0.3, 0], 'burnt', { seg: 28, plate: 1.6 });
  const g = chance(51);
  f.shaft([rad * 0.92, rad * 0.92, 0.2], [0, 0.72, 0], 'iron', { seg: 20 });
  for (let i = 0; i < 60; i++) {
    const [a, d] = [g() * TAU, Math.sqrt(g()) * rad * 0.82];
    const top = Math.sqrt(Math.max(0.1, 1 - (d / rad) ** 2)) * rad * 0.72;
    const h = top * (0.35 + 0.55 * g());
    f.dyed(pick(g, ['#5f7a33', '#7d9440', '#465f2a', '#93a04a']), () => {
      const leaf = new THREE.IcosahedronGeometry(0.34 + 0.4 * g(), 0);
      leaf.scale(1, 0.75, 1).translate(Math.cos(a) * d, 0.8 + h, Math.sin(a) * d);
      f.add(leaf, 'copper');
      f.bar(
        V(Math.cos(a) * d, 0.8, Math.sin(a) * d),
        V(Math.cos(a) * d, 0.8 + h, Math.sin(a) * d),
        0.07,
        'burnt',
      );
    });
  }
  f.lamp(0, rad * 0.6, 0, rad * 1.6, 2.6, rad * 2.6);
  f.round(10, () => f.rib(rad, 0.09, 0.86, 0.7, 0, 'sand'));
  for (const u of [0.35, 0.66])
    f.hoop(
      Math.cos(u * HALF) * rad,
      0.08,
      0.7 + Math.sin(u * HALF) * rad * 0.86,
      'sand',
      0,
      TAU,
      36,
    );
  f.userGlass.push({ at: f.where(0, 0.7, 0), r: rad });
}

/** The bar: a long tin barrel of a hall, open at the front, with the Rebels' sign in lamplight. */
function bar(f: TownForge, w: number, d: number, r: R, smoke: Smoke[]) {
  const rad = w / 2;
  const arch = (k: number): [number, number][] =>
    Array.from({ length: 25 }, (_, i): [number, number] => {
      const a = Math.PI * (i / 24);
      return [Math.cos(a) * rad * k, Math.sin(a) * rad * 0.92 * k + 0.6];
    });
  // The tin over it, in ribs.
  for (let i = 0; i < 9; i++) {
    const x = -(i / 9) * d;
    const run = arch(1);
    const g = new THREE.BufferGeometry();
    const [pos, uv, idx]: [number[], number[], number[]] = [[], [], []];
    const n = 8;
    for (let j = 0; j <= n; j++)
      run.forEach(([z, y], k) => {
        const swell = 1 + 0.012 * Math.sin((j / n) * TAU * 2);
        pos.push(x - (j / n) * (d / 9), 0.6 + (y - 0.6) * swell, z * swell);
        uv.push(j / n, k / 5);
      });
    for (let j = 0; j < n; j++)
      for (let k = 0; k < 24; k++) {
        const a = j * 25 + k;
        idx.push(a, a + 1, a + 25, a + 1, a + 26, a + 25);
      }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    // The same tin again, seen from inside.
    const within = g.clone();
    within.setIndex([...idx].reverse());
    within.computeVertexNormals();
    f.dyed(i % 4 === 1 ? CHROME[1] : RUST[i % 6], () => {
      f.add(g, 'copper');
      f.add(within.scale(1, 0.985, 0.985), 'copper');
    });
  }
  // The front: warm inside, dark posts, a counter with stools.
  const face = new THREE.Shape(arch(0.985).map(([z, y]) => new THREE.Vector2(-z, y)));
  face.lineTo(rad * 0.985, 0);
  face.lineTo(-rad * 0.985, 0);
  f.add(new THREE.ShapeGeometry(face).rotateY(HALF).translate(-d * 0.42, 0, 0), 'deep');
  const back = new THREE.Shape(arch(0.99).map(([z, y]) => new THREE.Vector2(-z, y)));
  f.add(new THREE.ShapeGeometry(back).rotateY(-HALF).translate(-d + 0.1, 0, 0), 'burnt');
  const rim = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(arch(1.0).map(([z, y]) => V(0.1, y, z))),
    60,
    0.24,
    6,
  );
  f.add(rim, 'iron');
  const tube = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(arch(0.95).map(([z, y]) => V(0.32, y, z))),
    60,
    0.075,
    6,
  );
  f.add(tube, 'neon');
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * (i / 8);
    f.lamp(1, Math.sin(a) * rad * 0.8, Math.cos(a) * rad * 0.8, 9, 0.7, 0);
  }
  f.box([1.2, 2, w * 0.56], [-3.4, 0, -w * 0.08], 'burnt', { plate: 1.4 });
  f.box([1.7, 0.16, w * 0.6], [-3.4, 2, -w * 0.08], 'sand', { plate: 1.4 });
  for (let i = 0; i < 5; i++) {
    const z = -w * 0.3 + i * w * 0.11;
    f.shaft([0.08, 0.08, 1.35], [-1.7, 0, z], 'iron', { seg: 8 });
    f.shaft([0.42, 0.46, 0.18], [-1.7, 1.35, z], 'burnt', { seg: 14 });
  }
  // Bottles along the back, with the light through them.
  for (let i = 0; i < 26; i++) {
    const z = -w * 0.3 + (i / 25) * w * 0.55;
    f.shaft(
      [0.13, 0.13, 0.55 + 0.35 * r()],
      [-d * 0.42 + 0.5, 3.2 + (i % 2) * 1.3, z],
      i % 5 ? 'neon' : 'burnt',
      { seg: 7 },
    );
  }
  for (const y of [3.1, 4.4]) f.box([0.6, 0.1, w * 0.6], [-d * 0.42 + 0.5, y, -w * 0.02], 'iron');
  for (const k of [-0.24, 0, 0.24]) {
    f.bar(V(-2.6, 7.6, k * w), V(-2.6, 5.4, k * w), 0.04, 'iron');
    f.shaft([0.62, 0.1, 0.42], [-2.6, 5.1, k * w], 'iron', { seg: 14 });
    f.add(new THREE.SphereGeometry(0.24, 10, 8).translate(-2.6, 5.05, k * w), 'neon');
    f.lamp(-2.6, 4.9, k * w, 12, 1.6, 4.5);
  }
  // Two chairs and a table outside. One is always kept for somebody.
  for (const [x, z, t] of [
    [4.2, w * 0.36, 0.4],
    [6, w * 0.24, -2.4],
  ])
    chair(f, x, z, t);
  f.shaft([0.1, 0.1, 1.3], [5.1, 0, w * 0.31], 'iron', { seg: 8 });
  f.shaft([0.95, 0.95, 0.1], [5.1, 1.3, w * 0.31], 'burnt', { seg: 18 });
  f.shaft([0.1, 0.08, 0.4], [5.2, 1.4, w * 0.31], 'neon', { seg: 8 });
  f.lamp(5.2, 1.9, w * 0.31, 7, 0.9, 1.8);
  stovepipe(f, -d * 0.6, rad * 0.92, -rad * 0.4, smoke);
  // A plane's tail still stands on its back.
  fin(f, -d * 0.6, rad * 0.98, 0, 10);
  for (const s of [-1, 1])
    wing(
      f,
      { at: V(-d * 0.52, rad * 1.02, s * 0.3), back: V(-4.4, 0, 0), thick: 0.4 },
      { at: V(-d * 0.72, rad * 1.3, s * 7.5), back: V(-2.4, 0, 0), thick: 0.16 },
      [5, 6],
    );
  // The sign: the ring, the small sun, the tilted orbit.
  f.at(0.7, rad * 0.92 + 3.7, 0, 0, () => {
    const up = (g: THREE.BufferGeometry) => f.add(g.rotateY(HALF), 'neon');
    up(new THREE.TorusGeometry(2.3, 0.09, 6, 48));
    up(new THREE.TorusGeometry(0.7, 0.09, 6, 28));
    up(new THREE.TorusGeometry(3, 0.07, 6, 60).scale(1, 0.3, 1).rotateZ(-0.45));
    f.lamp(1.6, 0, 0, 13, 1, 9);
    for (const k of [-1.6, 1.6]) f.bar(V(-0.3, -4, k), V(-0.3, 1.6, k), 0.12, 'iron');
  });
}

function chair(f: TownForge, x: number, z: number, turn: number) {
  f.at(x, 0, z, turn, () => {
    f.box([0.95, 0.1, 0.95], [0, 0.95, 0], 'burnt', { plate: 1 });
    f.box([0.1, 1.3, 0.95], [-0.45, 1.05, 0], 'burnt', { plate: 1 });
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        f.bar(V(a * 0.42, 0, b * 0.42), V(a * 0.4, 0.96, b * 0.4), 0.06, 'iron');
  });
}

/** A water tank on legs, ringed with bands, its ladder up one side. */
function waterTower(f: TownForge, h: number) {
  f.round(4, () => f.bar(V(3.6, 0, 0), V(2.7, h, 0), 0.24, 'iron'), 0.4);
  f.round(
    4,
    () => {
      f.bar(V(3.4, h * 0.2, 0), V(0, h * 0.62, 2.9), 0.09, 'iron');
      f.bar(V(0, h * 0.2, 3.4), V(2.9, h * 0.62, 0), 0.09, 'iron');
    },
    0.4,
  );
  f.shaft([3.9, 3.9, 0.3], [0, h, 0], 'burnt', { seg: 28 });
  f.dyed(RUST[2], () => f.shaft([3.4, 3.4, 6], [0, h + 0.3, 0], 'copper', { seg: 32, plate: 1.9 }));
  for (const v of [0.5, 2.3, 4.1, 5.9]) f.hoop(3.45, 0.09, h + v, 'iron', 0, TAU, 32);
  f.dyed(CHROME[1], () => f.shaft([3.7, 0.3, 2], [0, h + 6.3, 0], 'sand', { seg: 32, plate: 2 }));
  for (const s of [-0.4, 0.4]) f.bar(V(3.7, 0, s), V(3.55, h + 6, s), 0.06, 'iron');
  for (let y = 0.6; y < h + 6; y += 0.75) f.bar(V(3.65, y, -0.4), V(3.65, y, 0.4), 0.05, 'iron');
  f.lamp(0, h - 0.8, 0, 13, 1.3, 5);
  f.add(new THREE.SphereGeometry(0.26, 10, 8).translate(0, h - 0.6, 0), 'neon');
}

/** A lean-to of tôle on crooked posts, facing +x: a counter in front, somebody's bed behind. */
function shelter(f: TownForge, w: number, r: R) {
  const d = 5 + 1.6 * r();
  const [front, back] = [4.9 + 0.8 * r(), 3.6];
  for (const k of [-0.5, 0.5]) {
    f.bar(V(0.2, 0, k * w), V(0.1 + 0.4 * (r() - 0.5), front, k * w), 0.13, 'iron');
    f.bar(V(-d, 0, k * w), V(-d, back, k * w), 0.13, 'iron');
  }
  f.at(-d, 0, 0, 0, () => patched(f, 0, w, back - 0.2, 0, r));
  if (r() < 0.6)
    f.at(-d / 2, 0, 0, r() < 0.5 ? HALF : -HALF, () => patched(f, w / 2, d * 0.8, 3.4, 0, r));
  const slope = Math.atan2(front - back, d);
  const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), HALF + slope);
  for (let z = -w / 2 - 0.3; z < w / 2; z += 1.9) {
    if (r() < 0.12) continue;
    f.at(1.2 + 0.5 * r(), front + 0.42 + 0.08 * r(), z + 1, q, () =>
      f.dyed(r() < 0.72 ? pick(r, RUST) : pick(r, CHROME), () =>
        f.sheet(2.1, d + 2 + r(), [0, 0, 0], 'copper', 0.6),
      ),
    );
  }
  // Tyres and stones up there, so the wind leaves it alone.
  for (let i = 0; i < 2; i++)
    f.at(-1.5 - 2 * r(), front + 0.25 - 0.3 * i, (r() - 0.5) * w * 0.7, 0, () =>
      f.hoop(0.55, 0.2, 0.2, 'iron', 0, TAU, 14),
    );
  f.box([1.1, 1.3, w * 0.72], [-0.3, 0, 0], 'burnt', { plate: 1.2 });
  goods(f, w * 0.68, -0.3, 1.3, r);
  f.bar(V(-0.4, front - 0.1, 0), V(-0.4, 3.9, 0), 0.03, 'iron');
  f.shaft([0.46, 0.08, 0.3], [-0.4, 3.62, 0], 'iron', { seg: 12 });
  f.add(new THREE.SphereGeometry(0.19, 10, 8).translate(-0.4, 3.58, 0), 'neon');
  f.lamp(-0.3, 3.3, 0, 11, 1.9, 3.4);
}

/** What lies on a counter: jars, tins, tomatoes, a coil, somebody's engine. */
function goods(f: TownForge, w: number, x: number, y: number, r: R) {
  for (let z = -w / 2; z < w / 2; z += 0.36 + 0.3 * r()) {
    const s = 0.2 + 0.24 * r();
    const at = [x + (r() - 0.5) * 0.6, y, z] as [number, number, number];
    f.dyed(pick(r, ['#c98a3a', '#7d9440', '#8c3a22', '#cfc6b8', '#a8623a']), () => {
      if (r() < 0.45) f.shaft([s * 0.6, s * 0.5, s * 1.9], at, 'copper', { seg: 9 });
      else if (r() < 0.6) f.box([s * 1.3, s, s * 1.5], at, 'copper');
      else
        f.add(
          new THREE.SphereGeometry(s * 0.6, 9, 7).translate(at[0], at[1] + s * 0.5, at[2]),
          'copper',
        );
    });
  }
}

/**
 * The market under the ship (asked 2026-12-26: "this market with … those cloth on the roofs. And or
 * like tôle … this feeling of old survival shelter"). Nothing in it was made to be here: the square
 * is the ship's own cargo hatch, lying where it fell, and the roofs are its skin and its sails.
 */
/** The ways into the square, as turns round it: from the street, the desert and the ship. */
const WAYS = [Math.PI, 0, -1.9];

function market(f: TownForge, r: R) {
  f.at(MARKET.x, 0, MARKET.z, 0, () => {
    // The hatch: dark plates, a worn rim, the hinge it was torn from. Fights are held on it.
    const R0 = MARKET.floor + 0.8;
    f.dyed('#4a372c', () =>
      f.shaft([R0, R0 - 0.2, 0.28], [0, -0.1, 0], 'burnt', { seg: 48, plate: 3 }),
    );
    for (const [rad, t] of [
      [R0, 0.2],
      [9.2, 0.07],
      [3.4, 0.07],
    ])
      f.hoop(rad, t, 0.2, 'iron', 0, TAU, 60);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      f.bar(
        V(Math.cos(a) * 3.4, 0.17, Math.sin(a) * 3.4),
        V(Math.cos(a) * R0, 0.17, Math.sin(a) * R0),
        0.06,
        'iron',
      );
      f.at(Math.cos(a) * (R0 + 0.5), 0, Math.sin(a) * (R0 + 0.5), -a, () =>
        f.dyed(RUST[i % 6], () => f.box([1.1, 0.5, 1.5], [0, 0, 0], 'copper')),
      );
    }
    // Two broken rings of traders, open to the street, the desert and the ship's stairs.
    const gap = (a: number) =>
      WAYS.some((g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < (g ? 0.24 : 0.55));
    const masts: THREE.Vector3[] = [];
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * TAU + 0.1;
      if (gap(a)) continue;
      const rad = 26 + 1.5 * r();
      f.at(Math.cos(a) * rad, 0, Math.sin(a) * rad, Math.PI - a + (r() - 0.5) * 0.25, () => {
        if (i % 3) shelter(f, 6.4 + 1.6 * r(), r);
        else stall(f, TENTS[i % 3], GOODS, i * 7 + 3);
      });
      const [mx, mz] = [Math.cos(a + 0.18) * 24.4, Math.sin(a + 0.18) * 24.4];
      const h = 8 + 3.6 * r();
      f.bar(V(mx, 0, mz), V(mx * 1.02, h, mz * 1.02), 0.15, 'iron');
      masts.push(V(mx * 1.02, h, mz * 1.02));
    }
    // Cloth from mast to mast and back over the alley: big pieces, no two at one height.
    masts.forEach((m, i) => {
      const n = masts[(i + 1) % masts.length];
      if (i % 3 === 2 || m.distanceTo(n) > 13) return;
      const out = (v: THREE.Vector3, k: number, y: number) => V(v.x * k, y, v.z * k);
      f.sail(
        [
          out(m, 1.0, m.y - 0.3),
          out(n, 1.0, n.y - 0.3),
          out(n, 1.5, 5.6 + r()),
          out(m, 1.52, 5.4 + r()),
        ],
        1.2 + r(),
        TENTS[i % 3],
      );
    });
    for (const [i, m] of masts.entries()) {
      if (i % 2)
        f.cloth(
          V(m.x * 1.005, m.y - 0.4, m.z * 1.005),
          V(m.x * 1.005 + 0.4, m.y - 0.4, m.z * 1.005 + 1.4),
          4 + 2 * r(),
          RED,
          i,
          0.4,
        );
    }
    // A pair of fires at each way in: the square is framed by them from wherever you come.
    for (const [i, g] of WAYS.entries())
      for (const s of [-1, 1])
        fireBowl(f, Math.cos(g + s * 0.21) * 23.2, Math.sin(g + s * 0.21) * 23.2, 0, i * 0.5);
    // Rugs, baskets and water jars at the edge of the square, low enough to see over.
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU;
      if (gap(a)) continue;
      const rad = 19 + 2.4 * r();
      f.at(Math.cos(a) * rad, 0, Math.sin(a) * rad, -a + 0.4 * (r() - 0.5), () => {
        f.sail(
          [V(-1.3, 0.14, -1.9), V(1.3, 0.14, -1.9), V(1.3, 0.14, 1.9), V(-1.3, 0.14, 1.9)],
          0.02,
          RED,
          { loose: 0, woven: true },
        );
        for (let k = 0; k < 5; k++)
          f.dyed(pick(r, RUST), () =>
            f.shaft(
              [0.26, 0.16 + 0.1 * r(), 0.4 + 0.3 * r()],
              [r() * 1.8 - 0.9, 0.1, r() * 3 - 1.5],
              'copper',
              { seg: 10 },
            ),
          );
      });
    }
  });
}

/** An old racer up on blocks under a tin roof, somebody always working on it. */
function workshop(f: TownForge, r: R) {
  const [w, d, h] = [17, 13, 7.4];
  for (const x of [0, -d])
    for (const k of [-0.48, 0, 0.48]) f.box([0.34, h, 0.34], [x, 0, k * w], 'iron');
  f.at(-d, 0, 0, 0, () => patched(f, 0, w, h, 0, r));
  f.at(-d / 2, 0, 0, HALF, () => patched(f, w / 2, d, h, 0, r));
  // Its roof is a wing, laid across from wall to wall.
  wing(
    f,
    { at: V(3, h + 0.9, -w * 0.62), back: V(-d - 5, 0.7, 0), thick: 0.6 },
    { at: V(1.6, h + 1.5, w * 0.68), back: V(-d - 1, 0.5, 0), thick: 0.34 },
    [9, 8],
  );
  f.at(-d * 0.5, 1.9, 0.4, 0.5, () => {
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HALF);
    f.dyed(CHROME[2], () =>
      f.at(-4.4, 0, 0, q, () =>
        f.turned(
          [
            [0.5, 0],
            [1.05, 1.2],
            [1.2, 4],
            [0.7, 8],
            [0.05, 10],
          ],
          [0, 0, 0],
          'sand',
          { seg: 24, plate: 1.7 },
        ),
      ),
    );
    for (const s of [-1, 1])
      f.dyed(PAINT[1], () =>
        f.at(-1.6, -0.1, 0, 0, () =>
          f.box([2.6, 0.18, 3.2], [0, 0, s * 2.3], 'copper', { taper: 0.9, plate: 1.4 }),
        ),
      );
    f.shaft([0.5, 0.42, 0.7], [-0.2, 0.8, 0], 'window', { seg: 14 });
  });
  for (const x of [-2.4, 1.6]) f.box([1.2, 1.1, 2.4], [-d * 0.5 + x, 0, 0.4 - x * 0.5], 'burnt');
  for (const k of [-0.3, 0.3]) {
    f.bar(V(-3, h, k * w), V(-3, h - 1.4, k * w), 0.04, 'iron');
    f.shaft([0.8, 0.14, 0.5], [-3, h - 1.9, k * w], 'iron', { seg: 14 });
    f.add(new THREE.SphereGeometry(0.3, 10, 8).translate(-3, h - 1.95, k * w), 'neon');
    f.lamp(-3, h - 2.3, k * w, 15, 2.2, 5);
  }
  for (let i = 0; i < 5; i++) barrel(f, -1 - r() * 2, w * 0.3 + i * 1.35 - 1.5);
}

/** Small square flags on one line that hangs deep between two masts, as on a mountain pass. */
function flags(f: TownForge, a: THREE.Vector3, b: THREE.Vector3, sag: number) {
  const on = (u: number) =>
    a
      .clone()
      .lerp(b, u)
      .add(V(0, -sag * 4 * u * (1 - u), 0));
  f.cable([a.x, a.y, a.z], [b.x, b.y, b.z], sag, 0.03);
  const n = Math.round(a.distanceTo(b) / 1.02);
  for (let i = 1; i < n - 1; i++)
    f.cloth(on(i / n), on((i + 0.74) / n), 0.72 + 0.08 * (i % 3), RED, i + a.x, 0.25, {
      fine: 0.2,
      loose: 0.8,
    });
}

/** The stew: a black pot on three legs over a fire, its rim 1.25 m up. */
function stew(f: TownForge, x: number, z: number, smoke: Smoke[]) {
  f.at(x, 0, z, 0, () => {
    f.turned(
      [
        [0.3, 0.45],
        [0.72, 0.6],
        [0.82, 0.95],
        [0.7, 1.25],
        [0.62, 1.25],
        [0.66, 1.1],
      ],
      [0, 0, 0],
      'iron',
      { seg: 22 },
    );
    f.dyed('#a8552a', () => f.shaft([0.66, 0.66, 0.04], [0, 1.08, 0], 'copper', { seg: 20 }));
    f.round(3, () => f.bar(V(1.15, 0, 0), V(0, 3.3, 0), 0.07, 'iron'), 0.5);
    f.bar(V(0, 3.2, 0), V(0, 1.3, 0), 0.03, 'iron');
    fireBowl(f, 0, 0, 0, 0, { r: 0.8, rim: 0.34, high: 1.1, legs: false });
    smoke.push({ at: f.where(0, 1.4, 0), wide: 0.7, high: 7 });
  });
}

/** The old pump: a fat pipe out of the ground with a valve to turn (1.75 m up, facing +z), a boiler
 * that steams, and a rod going up and down (pumping). */
function pump(f: TownForge, x: number, z: number, smoke: Smoke[]) {
  f.at(x, 0, z, 0, () => {
    f.pipe(
      [
        [-1.9, 0, -0.5],
        [-1.9, 1.75, -0.5],
        [0, 1.75, 0],
        [1.4, 1.75, -0.3],
      ],
      0.26,
      'copper',
      12,
    );
    const face = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);
    f.at(0, 1.75, 0.3, face, () => {
      f.dyed('#8c3a22', () => f.hoop(0.42, 0.06, 0, 'copper', 0, TAU, 24));
      f.round(4, () => f.bar(V(0, 0, 0), V(0.42, 0, 0), 0.04, 'iron'));
    });
    f.shaft([0.95, 0.95, 2.9], [2, 0, -0.6], 'copper', { seg: 22, plate: 1.6 });
    for (const y of [0.1, 1.4, 2.8])
      f.at(2, 0, -0.6, 0, () => f.hoop(0.98, 0.07, y, 'iron', 0, TAU, 22));
    f.shaft([0.3, 0.24, 2.4], [2.4, 2.9, -0.9], 'iron', { seg: 10 });
    f.shaft([0.42, 0.42, 1.7], [1.7, 2.9, -0.3], 'burnt', { seg: 14 });
    f.box([0.3, 0.3, 0.05], [2, 1.4, 0.36], 'window');
    f.lamp(2, 1.6, 0.8, 7, 1, 1.6);
    smoke.push({ at: f.where(2.4, 5.4, -0.9), wide: 0.9, high: 12 });
  });
}

/** The pumps' rods, each with a crosshead on top: what goes up and down. */
function pumping(): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({
    color: CHROME[0],
    roughness: 0.4,
    metalness: 0.7,
  });
  inAir(metal, { key: 'pump-rod' });
  const rod = mergeGeometries([
    new THREE.CylinderGeometry(0.17, 0.17, 2.6, 14),
    new THREE.BoxGeometry(1.5, 0.34, 0.34).translate(0, 1.3, 0),
  ]) as THREE.BufferGeometry;
  for (const p of PUMPS) {
    const m = new THREE.Mesh(rod, metal);
    m.position.set(p.x + 1.7, 4.6, p.z - 0.3);
    m.castShadow = true;
    m.name = 'rod';
    g.add(m);
  }
  return g;
}

/** The whole street. */
function town(f: TownForge, smoke: Smoke[]) {
  const r = chance(1949);
  walls(f);
  rebelShip(f);
  market(f, chance(606));
  // Every house is built facing +x, then turned: along the street to the street, else to the middle.
  const lots = chance(77);
  const row = (side: 1 | -1, plan: [number, number, (w: number) => void][]) => {
    for (const [x, w, build] of plan)
      f.at(x, 0, side * (STREET + 0.4 + 1.3 * lots()), side * HALF + (lots() - 0.5) * 0.09, () =>
        build(w),
      );
  };
  const ring = (rad: number, plan: [number, number, (w: number) => void][]) => {
    for (const [deg, w, build] of plan) {
      const [x, z] = ringAt(rad + 1.6 * lots(), deg);
      f.at(x, 0, z, inward(deg) + (lots() - 0.5) * 0.07, () => build(w));
    }
  };
  // Pieces of planes and ships to live in, and one square shack to remember them by.
  const h = (d: number, floors: number) => (w: number) => hut(f, w, d, floors, r, smoke);
  const shed = (d: number, top: 'fin' | 'wing' | 'bare') => (w: number) =>
    hangar(f, w, d, top, r, smoke);
  const jet = (w: number) => jetHouse(f, w, r, smoke);
  const tower = (w: number) => jetTower(f, w, r);
  const under = (d: number) => (w: number) => wingHouse(f, w, d, r, smoke);
  // The street, from the gate to the square.
  row(1, [
    [-83, 11, jet],
    [-68.9, 13, shed(13, 'fin')],
    [-49.2, 20, (w) => bar(f, w, 24, r, smoke)],
  ]);
  row(-1, [
    [-82, 14, shed(13, 'wing')],
    [-64.1, 19, (w) => hullHouse(f, 5.8, w, r)],
    [-46, 12, jet],
  ]);
  // The first ring, round the square. Two gaps in the north have stairs in them; the one in the south
  // is the tented way to the lounge.
  ring(RING.first, [
    // On a step, clear of the sand.
    [114, 14, () => f.at(0, 0.12, 0, 0, () => electronicsShop(f, smoke))],
    [152, 11, tower],
    [204, 14, under(10)],
    [232, 17, () => workshop(f, r)],
    [253, 11, tower],
    [279, 24, (w) => planeHouse(f, w, smoke)],
    [312, 13, jet],
    [331, 13, shed(12, 'fin')],
  ]);
  // The second ring, over the lane.
  ring(RING.second, [
    [249, 13, shed(13, 'bare')],
    [262, 11, jet],
    [277, 14, under(10)],
    [291, 13, shed(14, 'fin')],
    [303, 12, jet],
    [162, 12, under(9)],
    [196, 12, h(9, 1)],
  ]);
  const by = (deg: number, rad: number, build: () => void) => {
    const [x, z] = ringAt(rad, deg);
    f.at(x, 0, z, inward(deg), build);
  };
  by(242, 72, () => waterTower(f, 15));
  by(168, 100, () => greenhouse(f, 7));
  by(161, 102, () => greenhouse(f, 5.4));
  by(200, 100, () => dish(f, 6, 13));
  by(LOUNGE.deg, LOUNGE.rad, () => robotLounge(f, smoke));
  by(BIKER_BAR.deg, BIKER_BAR.rad, () => bikerDoor(f));
  liquidWorks(f, smoke);
  prayerPlaces(f);
  wires(f);
  square(f);
  tents(f);
  // Down the street a line of small flags crosses over and back from mast to mast.
  const mast = (i: number, side: number) => V(MASTS.from + i * MASTS.step, 10.8, side * MASTS.out);
  for (let i = 0; i <= MASTS.n; i++) {
    for (const s of [-1, 1]) f.bar(mast(i, s).setY(0), mast(i, s).add(V(0, 0.3, 0)), 0.13, 'iron');
    if (i === MASTS.n) break;
    const s = i % 2 ? 1 : -1;
    flags(f, mast(i, s), mast(i + 1, -s), 3.4);
  }
  // One lamp over the street, half way: the next one you see is the chandelier in the ship.
  const [a, b] = [V(-60, 10.8, -MASTS.out), V(-60, 10.8, MASTS.out)];
  f.cable([a.x, a.y, a.z], [b.x, b.y, b.z], 1.2, 0.05);
  f.at(-60, 7.4, 0, 0, () => chandelier(f, 1.5, 2.2));
  // The market, down both sides of the street, and bowls of fire to stand round.
  for (const [i, [x, s]] of (
    [
      [-58, -1],
      [-74, 1],
    ] as const
  ).entries())
    f.at(x, 0, s * 6.6, s * HALF, () => stall(f, TENTS[i], GOODS, i * 7 + 2));
  for (const { x, z } of DRUMS) fireBowl(f, x, z, 0, x * 0.02, { r: 0.85, rim: 1.25, high: 2.9 });
  stew(f, STEW.x, STEW.z, smoke);
  for (const p of PUMPS) pump(f, p.x, p.z, smoke);
  // Bowls of fire either side of the gate, and a wide one out on the sand, for whoever comes late.
  for (const s of [-1, 1]) fireBowl(f, -119, s * 8.6, 0, s * 0.4, { r: 1.75, rim: 2.1, high: 8 });
  fireBowl(f, -138, -15, 0, 0, { r: 1.5, rim: 0.95, high: 6.4 });
  // Two long banners in the Rebels' colours.
  for (const [x, z] of [
    [-99, 12.2],
    [62, -14],
  ]) {
    f.bar(V(x, 0, z), V(x, 13, z), 0.16, 'iron');
    f.bar(V(x, 12.6, z), V(x + 2.6, 12.6, z), 0.08, 'iron');
    f.cloth(V(x + 0.15, 12.5, z), V(x + 2.5, 12.5, z), 8.4, RED, x, 0.3, { woven: true });
  }
}

/** The square: two half moons of hull plates, the street running between them, and lines of small flags
 * from the tall wing out to a ring of masts. */
function square(f: TownForge) {
  const tone = ['#6f5a49', '#7c6452', '#665243'];
  for (const [from, to] of [
    [22, 158],
    [202, 338],
  ])
    for (const [k, [inner, outer]] of [
      [21.5, 25.6],
      [26, 30.6],
      [31, RING.square - 0.6],
    ].entries()) {
      const n = Math.round(((to - from) / 180) * 9) + k * 3;
      for (let i = 0; i < n; i++) {
        const deg = from + ((i + 0.5) * (to - from)) / n;
        const mid = (inner + outer) / 2;
        const [x, z] = ringAt(mid, deg);
        const wide = ((((to - from) / n) * Math.PI) / 180) * mid * 0.985;
        f.at(x, 0, z, inward(deg), () =>
          f.dyed(tone[(i * 2 + k) % 3], () =>
            f.box([outer - inner, 0.2, wide], [0, -0.06, 0], 'burnt', { plate: 2.6 }),
          ),
        );
      }
    }
  for (const deg of [32, 62, 92, 129, 150, 210, 238, 266, 294, 322]) {
    const [x, z] = ringAt(RING.square, deg);
    f.bar(V(x, 0, z), V(x, 9.4, z), 0.15, 'iron');
    const side = deg < 180 ? 1 : -1;
    flags(f, V(MIDDLE.x - 1, 34, MIDDLE.z + side * 2.4), V(x, 9.2, z), 5);
  }
}

/** Stretched cloth between the houses, over every way through, and a half ring of it over the square. */
function tents(f: TownForge) {
  const at = (r: number, deg: number, y: number) => {
    const [x, z] = ringAt(r, deg);
    return V(x, y, z);
  };
  const over = (r0: number, r1: number, d0: number, d1: number, y: number, i: number) => {
    f.sail(
      [at(r0, d0, y + 1.2), at(r0, d1, y - 0.7), at(r1, d1, y + 0.7), at(r1, d0, y - 0.9)],
      1.3,
      TENTS[i % 3],
    );
    for (const [r, d, h] of [
      [r0, d0, 1.2],
      [r0, d1, -0.7],
      [r1, d1, 0.7],
      [r1, d0, -0.9],
    ])
      f.bar(at(r, d, -0.6), at(r, d, y + h + 0.2), 0.12, 'iron');
  };
  // The way to the lounge, the ways to the stairs, and the way round behind the last house.
  over(41, 52, 125, 142, 8.6, 0);
  over(53.5, 64, 127, 141, 7.6, 1);
  over(41, 49, 214.6, 220, 8.4, 1);
  over(41, 49, 296.8, 302.4, 8.4, 0);
  over(41, 50, 162, 172, 8.8, 2);
  // Shade over the south half of the square, where people sit, and none before the electronics shop.
  over(27, 36.4, 83, 101, 6.6, 0);
  over(26, 35.4, 127, 146, 7.4, 1);
  // Over the lane, between the first ring and the second.
  over(54, 72, 244, 254, 9.4, 2);
  over(55, 73, 284, 293, 9, 1);
  // And over the street.
  for (const [i, [x, y, w]] of (
    [
      [-74, 8.8, 11],
      [-38, 9, 12],
    ] as const
  ).entries())
    f.sail(
      [
        V(x - w / 2, y + 0.6, -STREET - 0.6),
        V(x + w / 2, y - 0.6, -STREET - 0.4),
        V(x + w / 2 - 2, y + 1.2, 1.5 + i),
        V(x - w / 2 + 1, y + 0.4, 3 - i),
      ],
      1.5,
      TENTS[i + 1],
    );
}

/** The town as built, on the sand `floor` gives (world x, z). */
export function rebelTown(floor: (x: number, z: number) => number) {
  const T = REBEL_TOWN;
  const base = floor(T.x, T.z);
  const f = new TownForge(
    { sand: '#cfc6b8', copper: '#9c5a34', burnt: '#5d3a28', iron: '#2c1d15' },
    { neon: [LAMP, 1.7], window: ['#f09a3e', 1.05], deep: ['#8a4517', 0.9] },
  );
  const smoke: Smoke[] = [];
  town(f, smoke);
  const sun = V(...MARS_LIGHT).applyAxisAngle(V(0, 1, 0), -T.yaw);
  const shades: Shade[] = [];
  const works = f.finish(sun, shades, f.spills, sheetSkin('rust', '1.0, 0.45, 0.13'));
  works.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = o.receiveShadow = !o.userData.light;
    const m = o.material as THREE.Material;
    if (!m.userData.air) inAir(m, { key: 'rebel-light' });
  });
  const g = new THREE.Group();
  const local = (x: number, z: number) => floor(...inTown(T, x, z)) - base;
  const lights = f.spills
    .filter((s) => s.at.y < 9)
    .map((s) => ({
      x: s.at.x,
      z: s.at.z,
      r: s.reach * 0.95,
      power: (0.34 * s.power) / (1 + s.at.y * 0.12),
    }));
  g.add(
    works,
    clothOf(f),
    pools(lights, local, '#ff8a34'),
    halos(f.spills, AIR.uAirT, LAMP),
    smokes(smoke, '#5a4038', '#8a5a3c', 0.34),
    glass(f.userGlass),
    fires(f.burning),
    dustBeams(f.beams),
    ...f.alive,
  );
  const red = liquid();
  g.add(red);
  g.position.set(T.x, base, T.z);
  g.rotation.y = T.yaw;
  const rods = pumping();
  g.add(rods);
  beating(g, (t) => townBeat('rebel', t));
  const lamps = g.userData.tick as (t: number) => void;
  g.userData.tick = (t: number) => {
    lamps(t);
    red.userData.tick(t);
    // Up slowly on the steam, and down with a knock.
    rods.children.forEach((o, i) => {
      const k = (t * 0.42 + i * 0.37) % 1;
      o.position.y =
        4.6 + 1.3 * (k < 0.7 ? Math.sin((k / 0.7) * HALF) : 1 - ((k - 0.7) / 0.3) ** 2);
    });
  };
  return g;
}

/** The greenhouses' glass: nearly clear, with the sky along its edges and a warm breath inside. */
function glass(domes: { at: THREE.Vector3; r: number }[]): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffcf8a',
    emissive: '#c8701c',
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.1,
    depthWrite: false,
  });
  inAir(mat, { key: 'greenhouse' });
  for (const { at, r } of domes) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(r * 0.985, 32, 14, 0, TAU, 0, HALF).scale(1, 0.86, 1),
      mat,
    );
    m.position.copy(at);
    m.renderOrder = 4;
    g.add(m);
  }
  return g;
}
