/**
 * The old radio tower (docs/specs/drive-radio-tower.md), "old abandoned radio tower with like a big
 * satellite dish" (asked 2026-12-26). A tall waist of straight bars crossing, leaning since the great
 * storm, with the dish that once listened for ships on its head. The robots have lit a fire inside
 * its legs, hung a red light where the dish hears, and walled the mountain top with its own plates.
 */

import * as THREE from 'three';
import { halos, type Shade, type Spill } from '@/components/space/copper';
import { AIR, inAir } from '@/components/space/mars-air';
import { fires } from '@/components/space/mars-fire';
import { chance } from '@/components/space/mars-land';
import {
  barrel,
  clothOf,
  crate,
  fireBowl,
  type Pool,
  pools,
  type Smoke,
  sheetSkin,
  smokes,
  TAU,
  TownForge,
  V,
} from '@/components/space/town-kit';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import {
  DISH,
  LOOKOUT,
  lean,
  PATH,
  PEAK,
  pathAt,
  peakHeight,
  TOWER,
  towerWide,
} from '@/lib/art/radio-tower';
import { MARS_GROUND } from '@/lib/art/space';

const CREAM = ['#b39a72', '#a88f69', '#bda67f', '#9d8460'];
const OXIDE = '#7a2c1c';
const RUST = ['#7d4527', '#6d3d26', '#8a4f2e'];
const TONES = { sand: '#b39a72', copper: '#7d4527', burnt: '#4d3022', iron: '#2f211a' };
const LIGHTS = {
  neon: ['#ff2408', 1.7],
  window: ['#f09a3e', 1.0],
  deep: ['#c03a12', 1.0],
} as const;
const forge = () =>
  new TownForge(TONES, {
    neon: [...LIGHTS.neon],
    window: [...LIGHTS.window],
    deep: [...LIGHTS.deep],
  });

/** A point on the tower's skin at height y and angle a, `out` metres off it. */
const skin = (y: number, a: number, out = 0) => {
  const [lx, lz] = lean(y);
  const r = towerWide(y) + out;
  return V(lx + Math.cos(a) * r, y, lz + Math.sin(a) * r);
};

function lattice(f: TownForge) {
  const levels = [0, 6, 12, 19, 27, 33, 39, 46, 53, 59, 65, 71, 78];
  const n = 20;
  // The bars run straight from foot to head: each family turns as it climbs.
  const turn = (y: number) => 1.9 * (y / TOWER.high);
  levels.slice(1).forEach((y1, k) => {
    const y0 = levels[k];
    for (let i = 0; i < n; i++)
      for (const s of [1, -1]) {
        const a = (i / n) * TAU;
        const p = skin(y0, a + s * turn(y0));
        const q = skin(y1, a + s * turn(y1));
        // What the storm took: one torn flank, high on the side away from the sun.
        const gone = y0 > 32 && y0 < 60 && (i * 7 + k * 3 + (s > 0 ? 1 : 0)) % 11 === 0;
        if (gone) continue;
        f.bar(p, q, y0 < 27 ? 0.56 : 0.42, i % 7 === 3 ? 'copper' : 'iron', 5);
      }
    const [lx, lz] = lean(y1);
    f.at(lx, 0, lz, 0, () =>
      f.hoop(towerWide(y1), y1 % 27 ? 0.26 : 0.4, y1, k % 3 ? 'copper' : 'iron', 0, TAU, 40),
    );
  });
  // Feet of poured stone, half under the sand.
  for (let i = 0; i < 10; i++) {
    const p = skin(0, (i / 10) * TAU);
    f.dyed('#6b5138', () =>
      f.shaft([1.9, 1.3, 2], [p.x, -0.9, p.z], 'burnt', { seg: 8, plate: 2 }),
    );
  }
}

/** The stair: a post up the middle with steps wound round it. */
function stair(f: TownForge) {
  const steps = 190;
  const rail: [number, number, number][] = [];
  for (let i = 0; i < steps; i++) {
    const y = 6 + (i / steps) * (TOWER.high - 6);
    const a = i * 0.27;
    const [lx, lz] = lean(y);
    f.at(lx, y, lz, -a, () => f.box([2.6, 0.12, 0.9], [2.1, 0, 0], i % 9 ? 'iron' : 'copper'));
    if (i % 3 === 0) {
      rail.push([lx + Math.cos(a) * 3.4, y + 1.6, lz + Math.sin(a) * 3.4]);
      f.bar(
        V(lx + Math.cos(a) * 3.4, y, lz + Math.sin(a) * 3.4),
        V(...rail[rail.length - 1]),
        0.07,
        'iron',
      );
    }
  }
  for (let i = 0; i + 8 < rail.length; i += 8) f.pipe(rail.slice(i, i + 9), 0.08, 'copper', 5);
  const [a, b] = [lean(5), lean(TOWER.high)];
  f.bar(V(a[0], 5, a[1]), V(b[0], TOWER.high, b[1]), 0.9, 'iron', 8);
}

/** A round floor hung on the tower, with a rail; `open` leaves a gap in it toward an angle. */
function deck(f: TownForge, y: number, wide: number, open?: number) {
  const [lx, lz] = lean(y);
  const r0 = towerWide(y) - 1.6;
  const r1 = towerWide(y) + wide;
  f.at(lx, y, lz, 0, () => {
    f.turned(
      [
        [r0, 0],
        [r1, 0],
        [r1, 0],
        [r1, 0.34],
        [r1, 0.34],
        [r0, 0.34],
        [r0, 0.34],
        [r0, 0],
      ],
      [0, -0.34, 0],
      'burnt',
      { seg: 40, plate: 2.6 },
    );
    f.hoop(r1, 0.17, -0.16, 'copper', 0, TAU, 48);
    const n = Math.round(r1 * 2.2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      if (
        open !== undefined &&
        Math.abs(Math.atan2(Math.sin(a - open), Math.cos(a - open))) < 2.2 / r1
      )
        continue;
      f.bar(
        V(Math.cos(a) * r1, 0, Math.sin(a) * r1),
        V(Math.cos(a) * r1, 1.75, Math.sin(a) * r1),
        0.09,
        'iron',
      );
    }
    const gap = open === undefined ? 0.5 : 2.4 / r1;
    for (const h of [0.95, 1.75])
      f.hoop(r1, 0.06, h, 'copper', (open ?? 2.1) + gap, TAU - 2 * gap, 60);
    // Struts under it, back to the waist.
    f.round(12, () => f.bar(V(r1 - 0.3, -0.3, 0), V(towerWide(y - 6) + 0.1, -6, 0), 0.2, 'iron'));
  });
}

function cabin(f: TownForge, y: number, a: number, w: number, d: number) {
  const [lx, lz] = lean(y);
  f.at(lx, y, lz, -a, () => {
    const x = towerWide(y) + 0.6;
    const h = 4.7;
    f.dyed(CREAM[1], () => f.box([d, h, w], [x + d / 2, 0, 0], 'sand', { plate: 2.2 }));
    f.dyed(OXIDE, () => f.box([d + 0.1, 0.7, w + 0.1], [x + d / 2, 0.7, 0], 'sand', { plate: 3 }));
    f.box([d + 1.3, 0.3, w + 1.3], [x + d / 2 + 0.2, h, 0], 'copper', { plate: 2 });
    f.box([d + 0.4, 0.5, w + 0.4], [x + d / 2, -0.5, 0], 'iron');
    for (let i = 0; i < 4; i++) {
      const z = -w / 2 + (w * (i + 0.5)) / 4;
      const dead = i === 2;
      f.box([0.14, 2, w / 4 - 0.4], [x + d + 0.02, 1.9, z], dead ? 'iron' : 'window');
      f.box([0.2, 0.1, w / 4], [x + d + 0.05, 2.9, z], 'iron');
      f.box([0.22, 2.2, 0.14], [x + d + 0.05, 1.8, z + w / 8], 'iron');
    }
    f.lamp(x + d + 2, 2.6, 0, 11, 1.1, 0);
    for (const z of [-1, 1])
      f.bar(V(x + d - 0.4, -0.4, (z * w) / 2.4), V(x - 0.4, -7.5, (z * w) / 3), 0.32, 'iron');
    for (let i = 0; i < 3; i++)
      f.bar(
        V(x + 1 + i * 1.6, h + 0.3, -w * 0.3),
        V(x + 0.6 + i * 1.9, h + 4.5 + i * 1.7, -w * 0.3 - 0.6),
        0.09,
        'iron',
      );
  });
}

/** The gangway: out over the drop, rising a little, its end with no rail. */
function gangway(f: TownForge) {
  const { y, from, long, way } = LOOKOUT;
  const [lx, lz] = lean(y);
  f.at(lx, y, lz, -way, () => {
    const up = (x: number) => 2.6 * ((x - from) / long) ** 1.7;
    const n = 26;
    for (let i = 0; i < n; i++) {
      const x = from + ((i + 0.5) / n) * long;
      if (i === 17) continue;
      f.box(
        [long / n - 0.12, 0.14, 3 + 0.25 * Math.sin(i * 2.7)],
        [x, up(x), 0.08 * Math.sin(i * 5)],
        i % 5 === 2 ? 'copper' : 'burnt',
        { plate: 1.3 },
      );
    }
    const line = (z: number, h: number, x1 = from + long): [number, number, number][] =>
      Array.from({ length: 9 }, (_, i) => {
        const x = from + ((x1 - from) * i) / 8;
        return [x, up(x) + h, z];
      });
    for (const z of [-1.55, 1.55]) {
      f.pipe(line(z, -0.16), 0.17, 'iron', 6);
      f.pipe(line(z, 1.7, from + long * (z > 0 ? 0.62 : 0.8)), 0.06, 'copper', 5);
      for (let i = 0; i <= 9; i++) {
        const x = from + i * (z > 0 ? 2.3 : 2.95);
        f.bar(V(x, up(x), z), V(x + 0.06, up(x) + 1.7, z), 0.08, 'iron');
      }
      // Long struts leaning back to the waist.
      f.bar(
        V(from + long * 0.72, up(from + long * 0.72) - 0.2, z),
        V(5.4, -21, z * 1.6),
        0.36,
        'iron',
      );
      f.bar(
        V(from + long * 0.38, up(from + long * 0.38) - 0.2, z),
        V(5.6, -12, z * 1.6),
        0.26,
        'iron',
      );
      f.bar(
        V(from + long * 0.38, up(from + long * 0.38) - 0.2, z),
        V(from + long * 0.42, -7.8, z * 1.2),
        0.16,
        'iron',
      );
    }
    f.at(from + long + 1.6, up(from + long), 0, 0, () => {
      f.turned(
        [
          [0.01, 0],
          [3.1, 0],
          [3.1, 0],
          [3.1, 0.24],
          [3.1, 0.24],
          [0.01, 0.24],
        ],
        [0, -0.1, 0],
        'burnt',
        { seg: 28, plate: 1.5 },
      );
      f.hoop(3.1, 0.13, 0.02, 'copper', 0, TAU, 34);
      f.bar(V(-1.2, 0, 2.7), V(-1.5, 3.5, 2.9), 0.1, 'iron');
      f.add(new THREE.SphereGeometry(0.2, 12, 9).translate(-1.5, 3.55, 2.9), 'window');
      f.lamp(-1.5, 3.3, 2.9, 8, 1.2, 2);
    });
  });
}

/** The needle behind the dish: its top snapped over and hanging by its own bars. */
function mast(f: TownForge) {
  const [lx, lz] = lean(TOWER.high);
  const foot = V(lx + 1, TOWER.high, lz - 7);
  const knee = V(lx + 4.5, 133, lz - 11);
  const tip = V(lx + 19, 122, lz - 17);
  f.truss(foot, knee, 2, 0.26, 'iron');
  f.truss(knee, tip, 1.5, 0.2, 'copper');
  for (let i = 1; i < 6; i++) {
    const p = foot.clone().lerp(knee, i / 6);
    f.bar(p.clone().add(V(-2.6, 0, 1.4)), p.clone().add(V(2.6, 0, -1.4)), 0.12, 'copper');
  }
  f.add(new THREE.SphereGeometry(0.55, 14, 10).translate(knee.x, knee.y + 0.8, knee.z), 'neon');
  f.lamp(knee.x, knee.y + 0.8, knee.z, 14, 1.4, 16, 2.6);
  // Stays: from the needle to the mountain's edge.
  for (const [a, u] of [
    [2.5, 0.86],
    [3.9, 0.9],
    [5.9, 0.8],
    [0.9, 0.7],
  ] as const) {
    const p = foot.clone().lerp(knee, u);
    f.cable([p.x, p.y, p.z], [Math.cos(a) * 41, 0.4, Math.sin(a) * 41], 5, 0.09);
    f.box([2, 1.4, 2], [Math.cos(a) * 41, -0.4, Math.sin(a) * 41], 'burnt', { plate: 1 });
  }
}

/** The arms that hold the dish, bowed like horns. */
function yoke(f: TownForge) {
  const way = V(...DISH.way).normalize();
  const side = V(0, 1, 0).cross(way).normalize();
  const c = V(...DISH.at).addScaledVector(way, -5);
  const [lx, lz] = lean(TOWER.high);
  f.at(lx, TOWER.high, lz, 0, () =>
    f.shaft([6.4, 5, 5.5], [0, 0, 0], 'burnt', { seg: 20, plate: 2 }),
  );
  f.at(lx, TOWER.high + 5.5, lz, 0, () => {
    f.shaft([5.6, 5.6, 1], [0, 0, 0], 'iron', { seg: 30 });
    f.round(16, () => f.box([0.5, 0.7, 0.5], [5.7, 0.1, 0], 'copper'));
  });
  for (const s of [1, -1]) {
    const hub = c.clone().addScaledVector(side, s * 10.5);
    for (const o of [-1.6, 1.6]) {
      const a = V(lx, TOWER.high + 5.6, lz)
        .addScaledVector(side, s * 4)
        .addScaledVector(way, o)
        .setY(TOWER.high + 5.6);
      const m = a
        .clone()
        .lerp(hub, 0.5)
        .addScaledVector(side, s * 3.6);
      f.pipe(
        [
          a.toArray(),
          m.toArray(),
          hub
            .clone()
            .addScaledVector(way, o * 0.3)
            .toArray(),
        ] as [number, number, number][],
        0.62,
        'iron',
        9,
      );
    }
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), side);
    f.at(hub.x, hub.y, hub.z, q, () => {
      f.shaft([2.4, 2.4, 1.8], [0, -0.9, 0], 'copper', { seg: 26, plate: 1.6 });
      f.shaft([1.3, 1.3, 2.4], [0, -1.2, 0], 'iron', { seg: 20 });
    });
  }
}

/** The dish, looking along +y from its own middle. */
function dish(f: TownForge) {
  const { r: R, deep } = DISH;
  const bowl = (r: number) => (deep * r * r) / (R * R);
  const rings = [3, 9, 15, 21, 27.5, R];
  const n = 32;
  const r = chance(77);
  // Panels: most still hold, some hang, and one great bite is gone.
  for (let j = 0; j + 1 < rings.length; j++)
    for (let i = 0; i < n; i++) {
      if (j < 2 && i % 2) continue;
      const span = j < 2 ? 2 : 1;
      const mid = ((i + span / 2) / n) * TAU;
      const bite = Math.abs(Math.atan2(Math.sin(mid - 2.2), Math.cos(mid - 2.2)));
      const k = r();
      const lost = (j === 4 && bite < 0.42) || (j === 3 && bite < 0.24) || (j > 1 && k < 0.085);
      if (lost) continue;
      const droop = j > 1 && k > 0.95 ? 0.9 : 0;
      const shade = r();
      const colour =
        shade < 0.09
          ? OXIDE
          : shade < 0.24
            ? RUST[Math.floor(r() * 3)]
            : CREAM[Math.floor(r() * 4)];
      f.dyed(colour, () =>
        panel(
          f,
          (i / n) * TAU + 0.012,
          ((i + span) / n) * TAU - 0.012,
          rings[j] + 0.08,
          rings[j + 1] - 0.08,
          bowl,
          droop,
        ),
      );
    }
  // Ribs behind, deep at the hub and fine at the rim, and hoops across them.
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * TAU;
    const at = (q: number, back: number) => V(Math.cos(a) * q, bowl(q) - back, Math.sin(a) * q);
    const long = i % 2 ? rings : [3, 9, 15, 21, 27.5, R + 0.5];
    if (i % 2 && i % 4 !== 1) continue;
    for (let k = 0; k + 1 < long.length; k++) {
      const [q0, q1] = [long[k], long[k + 1]];
      const back = (q: number) => 0.35 + 4.2 * Math.max(0, 1 - q / R) ** 1.3;
      f.bar(at(q0, 0.25), at(q1, 0.25), 0.24, 'iron');
      f.bar(at(q0, back(q0)), at(q1, back(q1)), 0.26, 'copper');
      f.bar(at(q0, back(q0)), at(q1, 0.25), 0.13, 'iron');
      f.bar(at(q1, back(q1)), at(q1, 0.25), 0.13, 'iron');
    }
  }
  for (const q of rings.slice(1))
    f.hoop(q, q === R ? 0.36 : 0.17, bowl(q) - 0.25, q === R ? 'copper' : 'iron', 0, TAU, 96);
  for (const q of [9, 15, 21])
    f.hoop(q, 0.16, bowl(q) - 0.35 - 4.2 * Math.max(0, 1 - q / R) ** 1.3, 'copper', 0, TAU, 64);
  f.shaft([4.2, 3.2, 5], [0, -5.6, 0], 'burnt', { seg: 24, plate: 1.6 });
  // Four legs to where the dish hears, and what the robots hung there.
  const focus = 25;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.5;
    f.truss(
      V(Math.cos(a) * 21, bowl(21), Math.sin(a) * 21),
      V(Math.cos(a) * 1.4, focus, Math.sin(a) * 1.4),
      0.85,
      0.13,
      'iron',
    );
  }
  f.shaft([1.9, 2.3, 3], [0, focus - 0.2, 0], 'burnt', { seg: 18, plate: 1.2 });
  f.shaft([2.3, 0.5, 1.6], [0, focus + 2.8, 0], 'copper', { seg: 18, plate: 1.2 });
  f.add(new THREE.SphereGeometry(1.5, 24, 16).translate(0, focus - 0.9, 0), 'neon');
  for (const [q, h] of [
    [2.3, -0.4],
    [2.7, -1.2],
    [2.2, -2],
  ])
    f.hoop(q, 0.13, focus + h, 'copper', 0.4, 5.2, 34);
  f.round(7, (i) =>
    f.bar(V(1.9, focus + 0.8, 0), V(4.6 + (i % 3), focus + 3.4 + (i % 2) * 2, 0), 0.12, 'iron'),
  );
  f.lamp(0, focus - 1.2, 0, 26, 2.6, 24);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.2;
    const q = 14 + (i % 3) * 6;
    f.cable(
      [Math.cos(a) * 1.8, focus, Math.sin(a) * 1.8],
      [Math.cos(a) * q, bowl(q) + 0.2, Math.sin(a) * q],
      2.4,
      0.11,
    );
  }
}

/** One bent plate of the bowl between two angles and two radii, as good from behind. */
function panel(
  f: TownForge,
  a0: number,
  a1: number,
  r0: number,
  r1: number,
  bowl: (r: number) => number,
  droop: number,
) {
  const N = 4;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const back = (N + 1) * (N + 1);
  for (const s of [1, 0])
    for (let j = 0; j <= N; j++)
      for (let i = 0; i <= N; i++) {
        const a = a0 + ((a1 - a0) * i) / N;
        const q = r0 + ((r1 - r0) * j) / N;
        pos.push(
          Math.cos(a) * q,
          bowl(q) + (s ? 0.06 : -0.06) - droop * (j / N) ** 1.5 * (1 + i / N),
          Math.sin(a) * q,
        );
        uv.push(0.02 + (0.96 * i) / N, 0.02 + (0.96 * j) / N);
      }
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = j * (N + 1) + i;
      idx.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
      const b = back + k;
      idx.push(b, b + 1, b + N + 1, b + N + 1, b + 1, b + N + 2);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  f.add(g, 'sand');
}

/** The robots' fort round the tower's feet. */
function fort(f: TownForge, floor: (x: number, z: number) => number) {
  const r = chance(41);
  const gate = PATH.from + PATH.turns * TAU;
  // A wall of the dish's lost plates, stood on end and leaning out, open at the gate and to the view.
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * TAU;
    const off = Math.abs(Math.atan2(Math.sin(a - gate), Math.cos(a - gate)));
    if (off < 0.2 || (i * 7) % 10 < 2) continue;
    const q = 40 + 1.6 * Math.sin(i * 2.1);
    const [x, z] = [Math.cos(a) * q, Math.sin(a) * q];
    const h = 3.4 + 3.8 * r();
    const w = 4 + 1.8 * r();
    f.at(x, floor(x, z) - 0.5, z, -a, () => {
      const tilt = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(0.12 * (r() - 0.5), 0, -0.12 - 0.22 * r()),
      );
      f.at(0, 0, 0, tilt, () => {
        f.dyed(r() < 0.18 ? OXIDE : r() < 0.4 ? RUST[1] : CREAM[Math.floor(r() * 4)], () =>
          f.cut(
            [
              [-w / 2, 0],
              [w / 2, 0],
              [w * 0.62, h * 0.9],
              [w * 0.2, h],
              [-w * 0.1, h * 0.86],
              [-w * 0.6, h * 1.04],
            ],
            0.16,
            0,
            'sand',
          ),
        );
        for (const s of [-1, 1])
          f.bar(V(-0.1, 0, s * w * 0.3), V(-0.1, h * 1.12, s * w * 0.4), 0.2, 'iron');
      });
      f.bar(V(-3.2, 0.3, 0), V(-0.2, h * 0.72, 0), 0.2, 'iron');
    });
  }
  // The gate: two horns bent from the dish's rim, with fire at their feet.
  f.at(Math.cos(gate) * 41, PEAK_TOP(floor, gate), Math.sin(gate) * 41, -gate, () => {
    for (const s of [-1, 1]) {
      f.pipe(
        [
          [0, -1, s * 5.6],
          [0.6, 5, s * 7],
          [0.3, 10.5, s * 5.6],
          [-0.6, 14.5, s * 1.6],
        ],
        0.44,
        'iron',
        9,
      );
      f.pipe(
        [
          [0.9, -1, s * 5.9],
          [1.5, 5, s * 7.5],
          [1.2, 9.6, s * 6.4],
        ],
        0.24,
        'copper',
        7,
      );
      fireBowl(f, 3.6, s * 8.4, 0, s * 0.5);
      for (let k = 0; k < 3; k++)
        f.bar(V(0.4, 3 + k * 2.6, s * 6.6), V(3, 4.6 + k * 2.8, s * (9.4 + k * 0.3)), 0.16, 'iron');
    }
    f.cable([-0.6, 14.3, -1.6], [-0.6, 14.3, 1.6], 0.6, 0.1);
    f.bar(V(-0.6, 14, 0), V(-0.6, 12.4, 0), 0.08, 'iron');
    f.add(new THREE.SphereGeometry(0.55, 14, 10).translate(-0.6, 12, 0), 'neon');
    f.lamp(-0.6, 12, 0, 12, 1.6, 7);
  });
  // The fire inside the tower's own legs.
  f.at(0, 0, 0, 0, () => {
    f.round(15, (i) =>
      f.box([1.3, 0.9 + 0.3 * (i % 3), 1.7], [6.2, -0.3, 0], 'burnt', { plate: 1 }),
    );
    f.round(9, (i) => f.bar(V(4.4, 0, 0), V(0.3, 5.4 + (i % 3), 0.6), 0.34, 'iron'));
    f.shaft([4.6, 3.4, 0.7], [0, 0, 0], 'deep', { seg: 20 });
    f.burn(0, 0.4, 0, 4.2, 15);
    f.lamp(0, 7, 0, 46, 2.4, 0);
  });
  // Fallen things: a small dish on its side, drums, crates, coils.
  f.at(-32.6, 0.8, 20.4, 0.8, () =>
    f.at(0, 3.4, 0, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, 0, 1.05)), () => {
      const small = (q: number) => 0.055 * q * q;
      for (let i = 0; i < 14; i++)
        if (i !== 4 && i !== 9)
          f.dyed(CREAM[i % 4], () =>
            panel(f, (i / 14) * TAU + 0.03, ((i + 1) / 14) * TAU - 0.03, 0.6, 6.2, small, 0),
          );
      f.hoop(6.2, 0.16, small(6.2), 'copper', 0, TAU, 40);
      f.round(7, () => f.bar(V(0.6, -0.2, 0), V(6.2, small(6.2) - 0.1, 0), 0.16, 'iron'));
      f.bar(V(0, 0, 0), V(0, 5, 0), 0.14, 'iron');
    }),
  );
  for (const [x, z] of [
    [-35.7, -11.9],
    [27.7, 25.4],
    [-9.4, 36.4],
    [34.3, -15.4],
  ])
    fireBowl(f, x, z, 0, x * 0.03, { r: 1 });
  for (const [x, z] of [
    [-36.2, -14.5],
    [-34.2, -16.2],
    [30.0, 24.3],
    [-12.1, 36.4],
  ])
    barrel(f, x, z);
  for (const [x, z, s, t] of [
    [-38.1, 6.1, 2.4, 0.3],
    [-38.5, 2.0, 1.7, 1],
    [22.0, 31.7, 2.2, 0.7],
    [24.3, 30.0, 1.6, 0.2],
    [18.3, -34.0, 2.4, 0.5],
  ])
    crate(f, x, z, s, t);
  // Lines of red lamps from the waist out to the wall.
  for (const a of [2.9, 3.8, 1.6, 0.5]) {
    const p = skin(27, a, 4.6);
    const q = V(Math.cos(a) * 39, 6, Math.sin(a) * 39);
    f.cable(
      p.toArray() as [number, number, number],
      q.toArray() as [number, number, number],
      5,
      0.07,
    );
    for (let i = 1; i < 9; i++) {
      const u = i / 9;
      const m = p.clone().lerp(q, u);
      m.y -= 20 * u * (1 - u) + 0.3;
      f.add(new THREE.SphereGeometry(0.17, 8, 6).translate(m.x, m.y, m.z), 'neon');
      f.lamp(m.x, m.y, m.z, 6, 0.35, 1.8);
    }
  }
}
/** Fire bowls on the outer edge of the path, all the way up: the robots light the way to be seen. */
function wayUp(f: TownForge): Spill[] {
  const beacons: Spill[] = [];
  const n = 30;
  for (let i = 1; i < n; i++) {
    const p = pathAt(i / n);
    const l = Math.hypot(p.x, p.z);
    const k = (l + PATH.wide * 0.36) / l;
    if (i % 6 === 4 || i > 27) continue;
    const y = p.y - PEAK.high - 0.2;
    f.at(p.x * k, y, p.z * k, 0, () => {
      f.round(3, () => f.bar(V(1.5, -0.4, 0), V(0.7, 2.4, 0), 0.16, 'iron'));
      f.shaft([0.7, 1.7, 1.1], [0, 2.1, 0], 'burnt', { seg: 16 });
      f.hoop(1.7, 0.1, 3.2, 'copper', 0, TAU, 22);
      f.burn(0, 2.9, 0, 1.5, 6.5, i * 0.7);
    });
    beacons.push({ at: V(p.x * k, y + 5, p.z * k), reach: 30, power: 1.5, halo: 15, blink: 0 });
  }
  return beacons;
}
const PEAK_TOP = (floor: (x: number, z: number) => number, a: number) =>
  floor(Math.cos(a) * 41, Math.sin(a) * 41);

export interface RadioTowerView {
  group: THREE.Group;
  /** The dish, to be turned when the tower is won. */
  dish: THREE.Group;
  /** The dish turned to look along a way in the world. */
  look(way: [number, number, number]): void;
  /** How bright the red light where the dish hears is: 1 while the robots hold it, 0 once it is out. */
  red(k: number): void;
}

export function radioTower(): RadioTowerView {
  const group = new THREE.Group();
  group.position.set(PEAK.x, MARS_GROUND + PEAK.high, PEAK.z);
  const floor = (x: number, z: number) => peakHeight(x, z).y - PEAK.high;
  const sun = V(...MARS_LIGHT);
  const finish = (f: TownForge, key: string, shades: Shade[] = []) => {
    const g = f.finish(sun, shades, f.spills, sheetSkin(key, '1.0, 0.36, 0.11'));
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.castShadow = o.receiveShadow = !o.userData.light;
      const m = o.material as THREE.Material;
      if (!m.userData.air) inAir(m, { key: 'tower-light' });
    });
    return g;
  };
  const f = forge();
  lattice(f);
  stair(f);
  deck(f, TOWER.decks[0], 4.6);
  deck(f, TOWER.decks[1], 3.6);
  deck(f, TOWER.decks[2], 5, LOOKOUT.way);
  cabin(f, TOWER.decks[0], 2.5, 9, 6.5);
  cabin(f, TOWER.decks[1], 4.1, 6, 4.6);
  gangway(f);
  mast(f);
  yoke(f);
  fort(f, floor);
  const beacons = wayUp(f);
  // Fire on the decks, and long rags hanging from them.
  for (const [k, a] of [
    [0, 0.6],
    [0, 4.6],
    [1, 1.9],
    [1, 5.4],
    [2, 2.6],
  ] as const) {
    const p = skin(TOWER.decks[k], a, 2.6);
    f.at(0, p.y, 0, 0, () => fireBowl(f, p.x, p.z, 0, a, { r: 1 }));
  }
  for (const [k, a, h] of [
    [1, 3.05, 21],
    [1, 3.4, 15],
    [0, 3.9, 17],
    [0, 1.4, 14],
  ] as const) {
    const y = TOWER.decks[k];
    f.cloth(
      skin(y, a - 0.17, k ? 3.7 : 4.7),
      skin(y, a + 0.17, k ? 3.7 : 4.7),
      h,
      'wine',
      a * 3,
      0.85,
      { fine: 0.8 },
    );
  }
  const d = forge();
  dish(d);
  const bowl = new THREE.Group();
  bowl.position.set(...DISH.at);
  const [bones, glow] = [finish(d, 'dish'), halos(d.spills, AIR.uAirT, '#ff2408')];
  bowl.add(bones, glow);
  const lit: THREE.MeshBasicMaterial[] = [];
  bones.traverse((o) => {
    if (o instanceof THREE.Mesh && o.userData.light) lit.push(o.material);
  });
  const red = (k: number) => {
    glow.visible = k > 0.01;
    for (const m of lit) m.color.setScalar(0.04 + 0.96 * k);
  };
  const look = (way: [number, number, number]) => {
    bowl.quaternion.setFromUnitVectors(V(0, 1, 0), V(...way).normalize());
  };
  look(DISH.way);
  const smoke: Smoke[] = [
    { at: V(1, 16, 0), wide: 4.2, high: 120 },
    { at: V(-27, 4, -9), wide: 0.9, high: 24 },
    { at: V(29, 4, -13), wide: 0.9, high: 24 },
  ];
  const lights: Pool[] = f.spills
    .filter((s) => s.at.y < 9 && s.at.y > floor(s.at.x, s.at.z))
    .map((s) => ({
      x: s.at.x,
      z: s.at.z,
      r: s.reach * 0.95,
      power: (0.17 * s.power) / (1 + s.at.y * 0.12),
    }));
  const lamps = f.spills.filter((s) => s.halo > 0);
  group.add(
    finish(f, 'tower'),
    clothOf(f),
    pools(lights, floor, '#ff7a2c'),
    halos(lamps, AIR.uAirT, '#ff2408'),
    halos(beacons, AIR.uAirT, '#ff7a24'),
    smokes(smoke, '#33201a', '#a8431c', 0.5),
    fires(f.burning),
    bowl,
  );
  return { group, dish: bowl, look, red };
}
