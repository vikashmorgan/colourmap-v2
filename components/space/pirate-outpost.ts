/**
 * The pirates' outpost (docs/specs/drive-towns.md): what lives in a crack in the rocks. A supply pod
 * missed its landing long ago and jammed between two walls. Its parachute is the village's roof, its
 * hatches are the doors of the burrows, and its last tank is the well.
 */

import * as THREE from 'three';
import { inTown, OUTPOST } from '@/lib/art/faction-towns';
import { breath } from '@/lib/art/mars-breath';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { faceAt, HEARTH, laneAt, POD, ROCKS, WALL, wallAt } from '@/lib/art/outpost';
import { townBeat } from '@/lib/art/town-beat';
import { bakeLight, halos, type Spill } from './copper';
import { AIR, inAir } from './mars-air';
import { fires } from './mars-fire';
import { chance } from './mars-land';
import { BEDDED, marsRock } from './mars-rock';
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
} from './town-kit';

const RUST = ['#7d4527', '#6d3d26', '#8a5a3c', '#5c3222'];
const HULL = ['#b9a88e', '#a08a72', '#8d765f'];
const WINE = ['wine', 'burgundy', 'faded'] as const;
const LAMP = '#ff8a3c';
type R = () => number;
const pick = <T>(r: R, a: readonly T[]) => a[Math.floor(r() * a.length)];

/** Wears the smooth ridges into buttresses, hollows and broken edges: a lot on the outside, where the
 * wind gets at them, and a little on the walls you walk along. */
function weather(g: THREE.BufferGeometry, rows: number) {
  const [p, n] = [g.attributes.position, g.attributes.normal];
  const swell = (x: number, y: number, z: number) =>
    Math.sin(x * 0.33 + 1.7 * Math.sin(z * 0.21) + y * 0.09) * Math.cos(z * 0.29 + y * 0.13);
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const outside = Math.max(0, Math.min(1, ((i % rows) - 34) / 5));
    const end = Math.max(0, Math.min(1, (-84 - x) / 14));
    const wild = Math.max(outside, end) * Math.min(1, Math.max(0, y) / 4);
    const deep =
      wild *
        (2.1 * swell(x, y, z) +
          1.1 * swell(x * 2.3 + 9, y * 3, z * 2.3) -
          0.9 * Math.abs(swell(z, y * 5, x))) +
      0.32 * swell(x * 3.1, y * 6, z * 3.1) * Math.min(1, Math.max(0, y - 1));
    p.setXYZ(i, x + n.getX(i) * deep, y + n.getY(i) * deep, z + n.getZ(i) * deep);
  }
}

/** Broken blocks: each stone of each bed sits a little deeper in the wall than its neighbour, so that it
 * is a cliff and no bank of sand (asked 2026-12-27: "not just sand, but like proper rocky"). The walls
 * only ever give way, never lean in; where people live, over their doors. */
function broken(g: THREE.BufferGeometry, rows: number) {
  const { position: p, normal: n } = g.attributes;
  const rough = (a: number, b: number, c: number) => {
    const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return v - Math.floor(v);
  };
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    if (y < 0.3) continue;
    const side = i < p.count / 2 ? 0 : 1;
    const camp = Math.min(1, Math.max(0, (x + 34) / 6));
    const from = Math.min(1, Math.max(0, (y - 0.3 - camp * 7) / 2));
    const bed = Math.floor(y / 3.4 + 0.4 * Math.sin(x * 0.07));
    const stone = Math.floor(x / 5.2 + rough(bed, side, 1) * 3 + z * 0.02);
    // The crest is thin: pushed as deep as the wall, it would fold over itself and tear.
    const top = Math.min(1, Math.max(0.15, (36 - (i % rows)) / 8));
    const deep = -from * top * (1.9 * rough(stone, bed, side) ** 1.5 + 0.15 * rough(i, bed, 2));
    p.setXYZ(i, x + n.getX(i) * deep, y + n.getY(i) * deep * 0.4, z + n.getZ(i) * deep);
  }
}

/** Both ridges, lit by everything that burns between them; `to`: how far in (x). */
export function ridges(
  sun: THREE.Vector3,
  spills: Spill[],
  to: number = ROCKS.to,
): THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> {
  const r = chance(77);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const cols: number[] = [];
  // Finer where you walk close by.
  for (let x = ROCKS.from; x < to; x += x < 80 ? 1.5 : 4) cols.push(x);
  const rows: number[] = [];
  for (let u = 0; u <= WALL.length - 1; u += 0.5 * (u < 19 ? 1 : 0.5)) rows.push(u);
  for (const side of [-1, 1]) {
    const from = pos.length / 3;
    for (const x of cols)
      for (const u of rows) {
        const p = wallAt(x, side, u);
        const rough = u > 1 ? 0.5 : 0.15;
        pos.push(x + (r() - 0.5) * rough, p.y + (r() - 0.5) * rough, p.z + (r() - 0.5) * rough);
        uv.push(-(BEDDED + Math.max(0, p.y) * 3.2), Math.max(0.02, 0.95 - p.y * 0.4));
      }
    const n = rows.length;
    for (let i = 0; i < cols.length - 1; i++)
      for (let k = 0; k < n - 1; k++) {
        const [a, b, c, d] = [
          from + i * n + k,
          from + i * n + k + 1,
          from + (i + 1) * n + k,
          from + (i + 1) * n + k + 1,
        ];
        if (side > 0) idx.push(a, b, c, c, b, d);
        else idx.push(a, c, b, c, d, b);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  weather(g, rows.length);
  g.computeVertexNormals();
  broken(g, rows.length);
  g.computeVertexNormals();
  bakeLight(g, sun, [], spills);
  const stone = marsRock();
  stone.flatShading = true;
  const m = new THREE.Mesh(g, stone);
  m.userData.rock = true;
  return m;
}

/** The pod: nose down in one wall, its engine bell in the other, lit from inside and lived in. */
function pod(f: TownForge, r: R) {
  const { mid, half } = laneAt(POD.x);
  const [a, b] = [V(POD.x - 3, POD.low, mid - half - 3), V(POD.x + 4, POD.high, mid + half + 3)];
  const along = b.clone().sub(a);
  const long = along.length();
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), along.normalize());
  f.at(a.x, a.y, a.z, q, () => {
    const R = POD.r;
    f.dyed(HULL[0], () => {
      f.shaft([R * 0.55, R, 7], [0, 0, 0], 'sand', { seg: 24, plate: 2.2 });
      f.shaft([R, R, 11], [0, 7, 0], 'sand', { seg: 24, plate: 2.2 });
    });
    f.dyed(RUST[0], () => f.shaft([R * 0.97, R * 0.97, 1.6], [0, 18, 0], 'copper', { seg: 24 }));
    f.dyed(HULL[1], () =>
      f.shaft([R, R * 0.93, 12], [0, 19.6, 0], 'sand', { seg: 24, plate: 2.2 }),
    );
    f.dyed(RUST[1], () =>
      f.shaft([R * 0.5, R * 1.05, 7], [0, 32, 0], 'burnt', { seg: 20, plate: 2 }),
    );
    for (const y of [7, 12.4, 18, 19.6, 26, 31.6]) f.hoop(R * 1.01, 0.2, y, 'iron', 0, TAU, 28);
    // Patches where it tore, and rows of round windows with somebody's lamp behind them.
    for (let i = 0; i < 26; i++) {
      const t = r() * TAU;
      f.at(0, 7 + 23 * r(), 0, t, () =>
        f.dyed(pick(r, [...RUST, ...HULL]), () =>
          f.box([0.16, 1.2 + 2 * r(), 1 + 1.8 * r()], [R - 0.05, 0, 0], 'copper', { plate: 1.4 }),
        ),
      );
    }
    for (const [y, n] of [
      [10, 9],
      [15.4, 9],
      [23, 9],
      [28.6, 7],
    ])
      for (let i = 0; i < n; i++)
        f.at(0, y, 0, (i / n) * TAU + y, () => {
          f.add(
            new THREE.CircleGeometry(0.62, 14).rotateY(HALF).translate(R + 0.09, 0, 0),
            'window',
          );
          f.add(
            new THREE.TorusGeometry(0.72, 0.13, 6, 18).rotateY(HALF).translate(R + 0.06, 0, 0),
            'iron',
          );
        });
    // Its legs never touched the ground.
    f.round(
      3,
      () => {
        f.bar(V(R * 0.9, 20, 0), V(R + 6, 13, 0), 0.28, 'iron', 6);
        f.bar(V(R * 0.95, 14, 0), V(R + 6, 13, 0), 0.18, 'iron', 6);
        f.dyed(RUST[2], () => f.shaft([1.2, 0.9, 0.4], [R + 6, 12.8, 0], 'burnt', { seg: 10 }));
      },
      0.4,
    );
  });
  // The way up: a hatch in its belly, a ladder of cable and plate, and light falling out.
  const y = POD.low + (POD.high - POD.low) * 0.45 - POD.r;
  const x = POD.x - 2;
  f.shaft([1.5, 1.5, 0.3], [x, y - 0.1, mid - 1], 'neon', { seg: 18 });
  f.lamp(x, y - 1, mid - 1, 26, 2.6, 7);
  for (const s of [-0.55, 0.55])
    f.bar(V(x - 2.2, 0, mid - 1 + s), V(x, y, mid - 1 + s), 0.06, 'iron');
  for (let k = 0; k < 22; k++) {
    const u = k / 22;
    f.bar(
      V(x - 2.2 * (1 - u), y * u, mid - 1.6),
      V(x - 2.2 * (1 - u), y * u, mid - 0.4),
      0.07,
      'burnt',
    );
  }
}

/** Its parachute, pulled out of the cords and pegged to the walls: five gores, no two of one dye. */
function parachute(f: TownForge) {
  const { mid } = laneAt(POD.x);
  const top = V(POD.x - 8, POD.low + 3.4, mid - 1);
  const pegs = [
    V(27, 9.5, faceAt(27, 1, 9.5)),
    V(9, 12.5, faceAt(9, 1, 12.5)),
    V(-7, 9.2, faceAt(-7, 1, 9.2)),
    V(-6, 9.6, faceAt(-6, -1, 9.6)),
    V(8, 11, faceAt(8, -1, 11)),
    V(26, 10.4, faceAt(26, -1, 10.4)),
  ];
  for (const [i, dye] of (['burgundy', 'linen', null, 'wine', 'linen'] as const).entries()) {
    if (!dye) continue;
    const [p, q] = [pegs[i], pegs[i + 1]];
    f.sail(
      [top.clone().add(V(0, 0, 1.6 - i * 0.7)), top.clone().add(V(0, 0, 0.9 - i * 0.7)), q, p],
      1.7,
      dye,
    );
  }
  for (const p of pegs) f.cable(top.toArray(), p.toArray(), 1.1, 0.05);
}

/** A home dug into the rock, behind one of the pod's round hatches and a cloth. */
function burrow(f: TownForge, x: number, side: 1 | -1, r: R, up = 0) {
  const z = faceAt(x, side, up + 2.4) - side * 0.6;
  f.at(x, up, z, side * HALF, () => {
    const R = 2.3;
    const ring = (rad: number, t: number, out: number, paint: 'burnt' | 'iron') =>
      f.add(new THREE.TorusGeometry(rad, t, 8, 30).rotateY(HALF).translate(out, R - 0.2, 0), paint);
    f.dyed(pick(r, RUST), () => ring(R, 0.42, 0.1, 'burnt'));
    ring(R + 0.3, 0.12, 0.45, 'iron');
    f.add(new THREE.CircleGeometry(R, 26).rotateY(HALF).translate(-0.1, R - 0.2, 0), 'window');
    f.cloth(
      V(0.42, R * 1.86, -R * 0.75),
      V(0.42, R * 1.86, R * 0.3),
      R * 1.8,
      pick(r, WINE),
      x,
      0.4,
      {
        woven: true,
      },
    );
    // The hatch itself, swung open against the wall.
    f.at(0.5, 0, R + 0.5, -0.5, () =>
      f.dyed(pick(r, HULL), () =>
        f.add(
          new THREE.CylinderGeometry(R * 0.92, R * 0.92, 0.3, 24)
            .rotateZ(HALF)
            .translate(0, R - 0.1, R * 0.9),
          'sand',
        ),
      ),
    );
    f.lamp(1.2, R, 0, 13, 2.2, 3.6);
    f.box([1.6, 0.3, 3.2], [1, -0.05, 0], 'burnt', { plate: 1.2 });
  });
}

/** A roof of cloth from the rock to two crooked poles, with somebody's things under it. */
function awning(
  f: TownForge,
  x: number,
  side: 1 | -1,
  w: number,
  dye: (typeof WINE)[number],
  r: R,
) {
  const wall = (dx: number, y: number) => V(x + dx, y, faceAt(x + dx, side, y) - side * 0.3);
  const [a, b] = [wall(-w / 2, 6.4), wall(w / 2, 6 + r())];
  const pole = (p: THREE.Vector3, h: number) => V(p.x + (r() - 0.5) * 1.2, h, p.z - side * 5.6);
  const [c, d] = [pole(b, 4.3), pole(a, 4.7)];
  f.sail([a, b, c, d], 0.9, dye, { woven: true });
  for (const p of [c, d]) f.bar(V(p.x + 0.3, 0, p.z), p.clone().add(V(0, 0.4, 0)), 0.13, 'iron');
  crate(f, x - w * 0.25, a.z - side * 1.8, 1.5, r(), 0);
  crate(f, x - w * 0.22, a.z - side * 1.9, 1, r(), 1.5);
  barrel(f, x + w * 0.3, a.z - side * 1.7);
  f.bar(V(x, 5, a.z - side * 3.4), V(x, 3.9, a.z - side * 3.4), 0.03, 'iron');
  f.add(new THREE.SphereGeometry(0.2, 10, 8).translate(x, 3.7, a.z - side * 3.4), 'neon');
  f.lamp(x, 3.5, a.z - side * 3.4, 11, 1.8, 3);
}

function camp(f: TownForge, smoke: Smoke[]) {
  const r = chance(1964);
  pod(f, r);
  parachute(f);
  // The fire in its great bowl, and what people sit on.
  const { x, z } = HEARTH;
  f.at(x, 0, z, 0, () => {
    fireBowl(f, 0, 0, 0, 0, { r: 1.95, rim: 1.05, high: 5.8 });
    for (const [i, a] of [0.8, 1.9, 3.6, 4.7, 5.6].entries())
      f.at(Math.cos(a) * 5.4, 0, Math.sin(a) * 5.4, -a, () => {
        f.sail(
          [V(-1.1, 0.14, -1.7), V(1.1, 0.14, -1.7), V(1.1, 0.14, 1.7), V(-1.1, 0.14, 1.7)],
          0.02,
          WINE[i % 3],
          { loose: 0, woven: true },
        );
        if (i % 2) f.box([0.7, 0.7, 2.6], [1.5, 0, 0], 'burnt', { plate: 1.3 });
      });
  });
  smoke.push({ at: V(x, 7, z), wide: 2.4, high: 95 });
  burrow(f, -13, -1, r);
  burrow(f, 4, 1, r);
  burrow(f, 21, -1, r);
  burrow(f, 34, 1, r);
  awning(f, -4, 1, 8, 'burgundy', r);
  awning(f, 8, -1, 9, 'wine', r);
  awning(f, 20, 1, 8, 'faded', r);
  f.at(33, 0, laneAt(33).mid - 9, -2.2, () =>
    stall(f, 'burgundy', ['#c98a3a', '#7d9440', '#5c3222', '#b3a695'], 4),
  );
  // The well: the pod's last tank, dripping into a trough.
  f.at(-17, 0, faceAt(-17, 1, 3) - 2.4, 0.4, () => {
    f.round(4, () => f.bar(V(1.6, 0, 1.6), V(1.2, 3.4, 1.2), 0.14, 'iron'));
    f.dyed(HULL[2], () => f.shaft([1.7, 1.7, 3.6], [0, 3.2, 0], 'sand', { seg: 18, plate: 1.6 }));
    for (const y of [3.4, 5, 6.6]) f.hoop(1.74, 0.09, y, 'iron', 0, TAU, 20);
    f.pipe(
      [
        [1.2, 3.6, 0],
        [2.4, 3.4, 0],
        [2.4, 1.6, 0],
      ],
      0.12,
      'iron',
      6,
    );
    f.box([1.4, 0.7, 2.4], [2.5, 0, 0], 'burnt', { plate: 1.2 });
  });
  // The way in: sand-coloured rags over the crack, so from above there is only shadow.
  for (const [i, at] of [-58, -49, -40].entries()) {
    const [p, q] = [at - 3.4, at + 3.4];
    const y = 8.4 + 1.3 * (i % 2);
    f.sail(
      [
        V(p, y, faceAt(p, -1, y)),
        V(q, y + 0.8, faceAt(q, -1, y + 0.8)),
        V(q, y - 0.5, faceAt(q, 1, y - 0.5)),
        V(p, y + 0.6, faceAt(p, 1, y + 0.6)),
      ],
      1.3,
      i % 2 ? 'faded' : 'linen',
    );
  }
  for (const [at, side] of [
    [-61, 1],
    [-43, -1],
    [-28, 1],
  ] as const) {
    const w = faceAt(at, side, 3.6) - side * 0.7;
    f.bar(V(at, 4.2, w + side), V(at, 4.2, w), 0.07, 'iron');
    f.shaft([0.42, 0.1, 0.32], [at, 3.8, w], 'iron', { seg: 12 });
    f.add(new THREE.SphereGeometry(0.2, 10, 8).translate(at, 3.7, w), 'neon');
    f.lamp(at, 3.5, w, 15, 2.2, 3.6);
  }
  fireBowl(f, -31, laneAt(-31).mid - 2.6, 0, 1, { r: 1 });
  // Red rags on a wire down the last of the lane: their only flag.
  for (let k = 0; k < 9; k++) {
    const at = -30 + k * 1.5;
    const y = 10.5 - 1.2 * Math.sin((k / 8) * Math.PI);
    const c = laneAt(at).mid - 5 + k * 1.2;
    f.cloth(V(at, y, c), V(at + 0.9, y, c + 0.7), 1.2 + 0.8 * r(), WINE[k % 3], k, 0.6);
  }
}

/** The outpost as built, on the sand `floor` gives (world x, z). */
export function pirateOutpost(floor: (x: number, z: number) => number) {
  const T = OUTPOST;
  const base = floor(T.x, T.z);
  const f = new TownForge(
    { sand: '#b9a88e', copper: '#7d4527', burnt: '#4a3024', iron: '#231914' },
    { neon: [LAMP, 1.8], window: ['#f08a34', 0.95], deep: ['#8a3a12', 1] },
  );
  const smoke: Smoke[] = [];
  camp(f, smoke);
  const sun = V(...MARS_LIGHT).applyAxisAngle(V(0, 1, 0), -T.yaw);
  const works = f.finish(sun, [], f.spills, sheetSkin('outpost', '1.0, 0.42, 0.13'));
  works.add(
    ridges(
      sun,
      f.spills.map((s) => ({ ...s, power: s.power * 0.42 })),
    ),
  );
  works.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = o.receiveShadow = !o.userData.light;
    const m = o.material as THREE.Material;
    if (!m.userData.air) inAir(m, { key: 'outpost-light' });
  });
  const local = (x: number, z: number) => floor(...inTown(T, x, z)) - base;
  const lights = f.spills
    .filter((s) => s.at.y < 10)
    .map((s) => ({ x: s.at.x, z: s.at.z, r: s.reach * 0.8, power: 0.24 * s.power }));
  const g = new THREE.Group();
  g.add(
    works,
    clothOf(f),
    pools(lights, local, '#ff7a2c'),
    halos(f.spills, AIR.uAirT, LAMP),
    fires(f.burning),
    smokes(smoke, '#8a6a58', '#c87a44', 0.95),
  );
  g.position.set(T.x, base, T.z);
  g.rotation.y = T.yaw;
  // The fire is the light of the place: it falls on the cloth overhead and on everybody round it.
  const glow = new THREE.PointLight('#ff7a30', 1, 62, 1.35);
  glow.position.set(HEARTH.x, 4.6, HEARTH.z);
  g.add(glow);
  beating(g, (t) => townBeat('pirate', t) * 0.5 + 0.45);
  const lamps = g.userData.tick as (t: number) => void;
  g.userData.tick = (t: number) => {
    lamps(t);
    glow.intensity = 230 * (0.72 + 0.34 * breath(t) + 0.07 * Math.sin(t * 9.1) * Math.sin(t * 5.3));
  };
  return g;
}
