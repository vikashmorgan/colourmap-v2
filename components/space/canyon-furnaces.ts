/**
 * The furnaces by the mouth of the old mine (docs/specs/drive-canyon-race.md, "Fire and pipelines"),
 * after Vikash's pictures of 2026-12-28: rusty bodies as tall as a house, chimneys in a row with fire
 * at their tops, great bent pipes over their heads, ladders, walks, and a shed where the metal runs
 * out. You fly out of the mine and they stand before you. Where: FURNACE_AT in
 * lib/art/space-canyon-pipes.ts. Each looks toward -x, the way.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { canyonEdge, FURNACES } from '@/lib/art/space-canyon-land';
import { FURNACE_AT } from '@/lib/art/space-canyon-pipes';
import { CampForge, settleCamp } from './canyon-camp';
import { beside, rail, V } from './canyon-mine';
import { type Forge, halos, type Tone } from './copper';
import { AIR } from './mars-air';
import { chance } from './mars-land';
import { later } from './slices';
import { type Smoke, smokes } from './town-kit';

const TAU = Math.PI * 2;
/** Soot and old iron, darker than the pipes. */
const SOOT: Record<Tone, string> = {
  sand: '#8a6a4c',
  copper: '#6e3d28',
  burnt: '#3f2820',
  iron: '#221a17',
};

/** One furnace: its body, its bent pipe, its stoves and its chimneys. */
function furnace(f: CampForge, k: number, seed: number, smoke: Smoke[]) {
  const c = chance(seed * 17);
  const h = 44 * k;
  const r = 7.6 * k;
  // The body: a wide hearth, a waist, a belly and a long neck, in courses of plates.
  f.dyed(['#6f4430', '#7d4a2c', '#5e4436'][seed % 3], () =>
    f.turned(
      [
        [r * 1.16, -8],
        [r * 1.16, h * 0.13],
        [r * 0.92, h * 0.17],
        [r * 1.1, h * 0.3],
        [r * 1.06, h * 0.36],
        [r * 0.74, h * 0.72],
        [r * 0.74, h * 0.8],
        [r * 0.5, h * 0.88],
        [r * 0.5, h],
        [0.01, h * 1.03],
      ],
      [0, 0, 0],
      'copper',
      { seg: 34, plate: 3 },
    ),
  );
  for (const [u, w] of [
    [0.13, 1.19],
    [0.31, 1.12],
    [0.46, 0.98],
    [0.6, 0.85],
    [0.73, 0.77],
    [0.8, 0.77],
  ])
    f.hoop(r * w, 0.32 * k, h * u, 'iron', 0, TAU, 36);
  // The ring that feeds it hot air, and its spokes.
  f.hoop(r * 1.55, 1.1 * k, h * 0.24, 'burnt', 0, TAU, 40);
  f.round(10, () => {
    f.bar(V(r * 1.5, h * 0.23, 0), V(r * 0.95, h * 0.16, 0), 0.8 * k, 'copper', 8);
    f.bar(V(r * 1.55, h * 0.24, 0), V(r * 1.6, -4, 0), 0.6 * k, 'iron');
  });
  // Walks round it with rails, and lamps on them.
  for (const [u, w] of [
    [0.37, 1.1],
    [0.8, 0.8],
  ]) {
    const [y, q] = [h * u, r * w + 2.2 * k];
    f.shaft([q, q, 0.4], [0, y, 0], 'burnt', { seg: 28, plate: 1.6 });
    for (const up of [1.3, 2.4]) f.hoop(q - 0.2, 0.09, y + up, 'iron', 0, TAU, 32);
    f.round(12, (i) => {
      f.bar(V(q - 0.2, y, 0), V(q - 0.2, y + 2.4, 0), 0.13, 'iron');
      f.bar(V(q - 0.3, y, 0), V(r * w, y - 3 * k, 0), 0.22, 'iron');
      if (i % 4 === 1) f.box([0.4, 0.8, 0.5], [q - 0.4, y + 2.4, 0], 'neon');
    });
    f.lamp(-q, y + 3, 0, 24, 1.5, 8);
  }
  // The great pipes off its top: up, over, and down in one bend to the ground on either side.
  // The middle one has both, the outer ones one each and a short stub that lets off steam.
  for (const side of seed === 4 ? [-1, 1] : seed === 3 ? [1] : [-1])
    f.dyed(side > 0 ? '#5a4034' : '#74402a', () =>
      f.pipe(
        [
          [0, h * 0.95, side * r * 0.3],
          [0.5, h * 1.16, side * r * 0.55],
          [1, h * 1.3, side * r * 1.1],
          [1, h * 1.2, side * r * 1.9],
          [0.6, h * 0.9, side * r * 2.25],
          [0, h * 0.4, side * r * 2.5],
          [-1, -6, side * r * 2.6],
        ],
        1.9 * k,
        'copper',
        14,
      ),
    );
  if (seed !== 4) {
    const side = seed === 3 ? -1 : 1;
    f.pipe(
      [
        [0, h * 0.95, side * r * 0.3],
        [0.3, h * 1.12, side * r * 0.6],
        [0.6, h * 1.2, side * r * 1],
        [0.8, h * 1.19, side * r * 1.5],
      ],
      1.5 * k,
      'burnt',
      12,
    );
    smoke.push({ at: f.where(0.8, h * 1.2, side * r * 1.6), wide: 4 * k, high: 24 * k });
  }
  // Tall stoves beside it with round heads.
  for (const [x, z, w, u] of [
    [r * 1.5, r * 2.1, 0.46, 0.68],
    [r * 1.7, -r * 2, 0.52, 0.6],
  ]) {
    f.dyed('#6a4a38', () =>
      f.turned(
        [
          [r * w, -8],
          [r * w, h * u],
          [r * w * 0.92, h * u + 1.6 * k],
          [r * w * 0.6, h * u + 3 * k],
          [0.01, h * u + 3.5 * k],
        ],
        [x, 0, z],
        'copper',
        { seg: 24, plate: 3 },
      ),
    );
    f.at(x, 0, z, 0, () => {
      for (const v of [0.2, 0.45, 0.8]) f.hoop(r * w * 1.03, 0.22, h * u * v, 'iron', 0, TAU, 24);
    });
  }
  // Chimneys, none as tall as the next; two of them burn off gas.
  const stacks = [
    [r * 2.1, r * 0.75, 1.9, 1.95],
    [r * 2.3, -r * 0.35, 1.6, 1.62],
    [r * 1.9, -r * 1.05, 1.3, 1.36],
  ];
  stacks.forEach(([x, z, w, u], i) => {
    const top = h * u;
    f.shaft([w * k * 1.25, w * k, top + 8], [x, -8, z], i % 2 ? 'burnt' : 'copper', {
      seg: 18,
      plate: 3,
    });
    f.at(x, 0, z, 0, () => {
      for (let y = 6; y < top; y += 9)
        f.hoop(w * k * (1.25 - (0.25 * y) / top) + 0.05, 0.16, y, 'iron', 0, TAU, 18);
      f.hoop(w * k * 1.12, 0.3, top - 0.4, 'iron', 0, TAU, 18);
    });
    for (const a of [0.6, 2.7, 4.8])
      f.bar(
        V(x, top * 0.8, z),
        V(x + Math.cos(a) * 13 * k, h * 0.4, z + Math.sin(a) * 13 * k),
        0.08,
        'iron',
        3,
      );
    if (i < 2) f.burn(x, top - 0.6, z, w * k * 0.95, (i ? 11 : 15) * k, seed + i);
    else smoke.push({ at: f.where(x, top, z), wide: 6 * k, high: 46 * k });
  });
  // The slope its ore goes up, a truss with a car on it.
  const [a, b] = [V(-r * 0.4, h * 0.98, 0), V(-r * 1.1, 1, r * 3.7)];
  f.truss(a, b, 3 * k, 0.34 * k, 'iron');
  const car = a.clone().lerp(b, 0.35 + 0.3 * c());
  f.box([2.6, 2.4, 3], [car.x, car.y + 1.2, car.z], 'burnt', { plate: 1.4 });
  // Its shed in front, the metal running out of the hearth in a glowing gutter.
  f.at(-r * 1.9, 0, -r * 0.4, 0, () => {
    const [w, t] = [r * 1.5, 8 * k];
    for (const x of [-w / 2, w / 2])
      for (const z of [-r, 0, r]) f.bar(V(x, -6, z), V(x, t, z), 0.6, 'iron');
    f.at(0, t + 0.4, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.16), () =>
      f.box([w * 1.2, 0.35, r * 2.5], [0, 0, 0], 'burnt', { plate: 2 }),
    );
    f.box([w * 1.1, 1, 1.5], [0, -0.3, 0], 'iron');
    f.box([w * 1.12, 0.5, 0.8], [0, 0.4, 0], 'neon');
    f.box([0.6, 3.4 * k, 3 * k], [w * 0.72, 0.4, 0], 'window');
    f.lamp(w * 0.2, 3, 0, 40, 3, 9);
    rail(f, -w * 0.62, 0, -r, -2);
  });
}

/** What ties them together: a long gantry, and the pipe behind them all. */
function gantry(f: CampForge) {
  const [s0, s1] = [FURNACES.from + 6, FURNACES.to - 8];
  const mid = (s0 + s1) / 2;
  const long = (s1 - s0) / 2;
  beside(f, mid, canyonEdge(mid) + 11, 0, 0, () => {
    // It climbs from one end to the other.
    const at = (z: number) => 13 + 5 * (z / long);
    f.truss(V(0, at(-long), -long), V(0, at(long), long), 3.4, 0.4, 'iron');
    for (let i = 0; i <= 4; i++) {
      const z = -long + (2 * long * i) / 4;
      for (const x of [-2.4, 2.4]) f.bar(V(x * 1.5, -8, z), V(x * 0.6, at(z), z), 0.55, 'burnt');
      f.bar(V(-3, 2, z), V(2, at(z) - 2, z), 0.28, 'iron');
      f.shaft([0.6, 0.4, 0.9], [0, at(z) - 3.4, z], 'neon', { seg: 9 });
      f.lamp(0, at(z) - 3, z, 22, 1.3, 7);
    }
    const y = at(long * 0.3) - 6;
    f.cable([0, y + 5, long * 0.3], [0, y, long * 0.3], 0, 0.14);
    f.shaft([1.7, 1.1, 2.6], [0, y - 2.4, long * 0.3], 'iron', { seg: 14, plate: 1.4 });
  });
}

export function furnacesView(): THREE.Group {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const spills: Forge['spills'] = [];
  const smoke: Smoke[] = [];
  const lot = (name: string, build: (f: CampForge) => void) =>
    later(() => {
      const f = new CampForge(SOOT);
      build(f);
      spills.push(...settleCamp(group, f, name));
    });
  for (const p of FURNACE_AT)
    lot('furnace', (f) =>
      beside(f, p.s, FURNACES.side * (canyonEdge(p.s) + p.out), 0, 0.1 * (p.seed - 4), () =>
        furnace(f, p.size, p.seed, smoke),
      ),
    );
  lot('gantry', gantry);
  later(() => group.add(smokes(smoke, '#6b5242', '#d9793a', 0.42)));
  later(() => group.add(halos(spills, AIR.uAirT)));
  return group;
}
