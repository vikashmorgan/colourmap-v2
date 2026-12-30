/**
 * The filling station at the foot of the Red Lamp Station (docs/specs/drive-lone-buildings.md): a
 * roof like a wing over two round pumps, a sign with half its letters dead, a machine that sold
 * kvass, and the pipelines it was built for; the scrap round it is in scrapyard.ts. Asked 2026-12-29: "a bit of American vintage vibes,
 * maybe Russian, something a bit 60s". In the station's own plan: its front looks to +z.
 */

import * as THREE from 'three';
import { FORECOURT, HOOP } from '@/lib/art/lone-buildings';
import type { CampForge } from './canyon-camp';
import { words } from './canyon-mine';
import { wordWide } from './cyrillic';
import { chance } from './mars-land';
import { barrel, bulbs, crate, HALF, type Smoke, TAU, V } from './town-kit';

const CREAMY = '#c9b083';
const RED_PAINT = '#8f2f1e';
const TURQ_GONE = '#8b6a4a';
const RUBBER = '#1f1916';
const TUBE = '#ff4a26';
const TUNGSTEN = '#ffb765';

/** Words on something that looks to +z. */
const say = (f: CampForge, text: string, h: number, at: [number, number, number], lit: boolean) =>
  f.at(...at, HALF, () => words(f, text, h, 0, 0, lit ? 'neon' : 'iron'));

/** A round-shouldered pump with a glass ball on its head, its dial to +z. */
function pump(f: CampForge, x: number, z: number, lit: boolean) {
  f.at(x, 0.4, z, 0, () => {
    f.box([2, 0.3, 1.7], [0, 0, 0], 'iron');
    f.dyed(RED_PAINT, () => {
      f.box([1.7, 3.3, 1.3], [0, 0.3, 0], 'copper', { plate: 6 });
      // Its round shoulders.
      f.at(0, 3.6, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF), () =>
        f.shaft([0.85, 0.85, 1.3], [0, -0.65, 0], 'copper', { seg: 22 }),
      );
    });
    f.dyed(CREAMY, () => f.box([1.3, 1.1, 0.12], [0, 2.3, 0.65], 'copper'));
    f.glowing(TUNGSTEN, () => f.box([1.04, 0.42, 0.08], [0, 2.72, 0.74], lit ? 'neon' : 'iron'));
    f.bar(V(0, 2.5, 0.8), V(0.3, 2.6, 0.8), 0.05, 'iron');
    for (const y of [0.9, 1.3, 1.7]) f.box([1.74, 0.06, 1.34], [0, y, 0], 'sand');
    // The ball: it once said what was in the pump.
    f.shaft([0.2, 0.26, 0.3], [0, 4.4, 0], 'iron', { seg: 10 });
    f.glowing(lit ? '#ffd9a0' : '#6a5038', () =>
      f.turned(
        [
          ...Array.from({ length: 9 }, (_, i): [number, number] => {
            const a = (i / 8) * Math.PI;
            return [Math.max(0.01, 0.6 * Math.sin(a)), 0.6 - 0.6 * Math.cos(a)];
          }),
        ],
        [0, 4.65, 0],
        'neon',
        { seg: 18 },
      ),
    );
    f.dyed(RUBBER, () =>
      f.pipe(
        [
          [0.9, 3.2, 0],
          [1.5, 3, 0.2],
          [1.7, 1.3, 0.4],
          [1.35, 0.7, 0.5],
          [1.05, 1.9, 0.35],
        ],
        0.09,
        'copper',
        8,
      ),
    );
    f.box([0.24, 0.6, 0.24], [1, 1.8, 0.35], 'sand');
  });
  if (lit) f.lamp(x, 5.3, z, 11, 1.1, 2.6);
}

/** The wing of a roof on its two leaning posts. */
function canopy(f: CampForge) {
  const { x, z, wide, deep, high } = FORECOURT.roof;
  // Up toward the road, as if it meant to leave.
  const tip = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.13);
  f.at(x, high, z, tip, () => {
    f.dyed(CREAMY, () => f.box([wide, 0.5, deep], [0, 0, 0], 'copper', { plate: 3 }));
    f.dyed(RED_PAINT, () =>
      f.box([wide + 0.5, 0.95, 0.3], [0, -0.2, deep / 2], 'copper', { plate: 4 }),
    );
    f.box([wide - 1, 0.2, deep - 1], [0, -0.22, 0], 'burnt', { plate: 2.4 });
    f.glowing(TUBE, () => {
      // The tube goes round its edge, but for the piece that fell off.
      f.bar(
        V(-wide / 2, 0.1, deep / 2 + 0.3),
        V(wide * 0.18, 0.1, deep / 2 + 0.3),
        0.14,
        'neon',
        6,
      );
      f.bar(V(wide * 0.33, 0.1, deep / 2 + 0.3), V(wide / 2, 0.1, deep / 2 + 0.3), 0.14, 'neon', 6);
      for (const k of [-1, 1])
        f.bar(
          V((k * wide) / 2 + k * 0.2, 0.1, deep / 2),
          V((k * wide) / 2 + k * 0.2, 0.1, -deep / 2),
          0.12,
          'neon',
          6,
        );
    });
    f.glowing(TUNGSTEN, () => {
      for (const k of [-0.3, 0.3])
        f.shaft([0.6, 0.6, 0.12], [k * wide, -0.36, 0], 'neon', { seg: 16 });
    });
  });
  for (const [px, pz] of FORECOURT.posts) {
    const out = Math.sign(px - x);
    f.bar(V(px, 0, pz), V(px + out * 2.4, high - 0.3, pz + 1.6), 0.55, 'burnt', 6);
    f.bar(V(px, 0, pz), V(px - out * 1.4, high - 0.5, pz - 2), 0.36, 'burnt', 6);
    f.shaft([1, 1.2, 0.5], [px, 0.2, pz], 'iron', { seg: 12 });
  }
  for (const k of [-0.3, 0.3]) f.lamp(x + k * wide, high - 1.4, z, 17, 1.5, 3);
  f.lamp(x - wide * 0.2, high + 0.6, z + deep / 2 + 1, 15, 0.9, 4);
}

/** The tall sign by the road: a red disc with a star, and a word that has lost two letters. */
function roadSign(f: CampForge) {
  const { x, z } = FORECOURT.sign;
  for (const k of [-1, 1]) f.bar(V(x + k * 1.4, -1, z), V(x + k * 1.4, 18, z), 0.42, 'iron', 6);
  f.truss(V(x, 1, z), V(x, 12, z), 2, 0.16, 'burnt');
  f.dyed(TURQ_GONE, () => f.box([13, 4.4, 0.7], [x, 12, z], 'copper', { plate: 3 }));
  f.dyed(CREAMY, () => f.box([12.2, 3.6, 0.2], [x, 12.4, z + 0.36], 'copper', { plate: 3 }));
  // МОТОР: "motor". The Т and the last О are dead.
  const h = 2.5;
  const step = wordWide('МО') - wordWide('М');
  const k = h / 1.5;
  [...'МОТОР'].forEach((c, i) =>
    f.glowing(TUBE, () => say(f, c, h, [x + (i - 2) * step * k, 13, z + 0.6], i !== 2 && i !== 3)),
  );
  // The disc over it.
  f.at(x, 19, z, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF), () => {
    f.dyed(RED_PAINT, () => f.shaft([2.7, 2.7, 0.7], [0, -0.35, 0], 'copper', { seg: 34 }));
    f.hoop(2.75, 0.14, 0.4, 'sand', 0, TAU, 34);
  });
  f.glowing('#ffd9a0', () => {
    f.at(x, 19, z + 0.5, 0, () => {
      for (let i = 0; i < 5; i++) {
        const a = HALF + (i * TAU * 2) / 5;
        const b = a + (TAU * 2) / 5;
        f.bar(
          V(Math.cos(a) * 1.8, Math.sin(a) * 1.8, 0),
          V(Math.cos(b) * 1.8, Math.sin(b) * 1.8, 0),
          0.12,
          'neon',
          6,
        );
      }
    });
  });
  f.lamp(x, 14, z + 2.4, 20, 1.5, 6, 1.7);
}

/** The machine that sold something cold: КВАС, and its door that never shut again. */
function kvass(f: CampForge, x: number, z: number) {
  f.at(x, 0.2, z, 0, () => {
    f.dyed(RED_PAINT, () => {
      f.box([2.9, 5, 2], [0, 0, 0], 'copper', { plate: 5 });
      f.at(0, 5, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF), () =>
        f.shaft([1.45, 1.45, 2], [0, -1, 0], 'copper', { seg: 26 }),
      );
    });
    f.dyed(CREAMY, () => f.box([2.5, 1.5, 0.14], [0, 3.9, 1], 'copper'));
    f.glowing(TUBE, () => say(f, 'КВАС', 0.6, [0, 4.3, 1.2], true));
    f.glowing(TUNGSTEN, () => f.box([1.5, 1.5, 0.1], [-0.4, 1.9, 1], 'window'));
    for (let i = 0; i < 3; i++)
      f.shaft([0.16, 0.2, 0.6], [-0.85 + i * 0.45, 2, 1.14], 'sand', { seg: 8 });
    f.box([1.3, 0.5, 0.5], [0, 1, 1.1], 'iron');
  });
  f.lamp(x, 3.4, z + 2, 9, 1.1, 2);
}

/** One pipe on its trestles from the station out to `long`: flanges, a hoop over the way through,
 * a valve here and there. Built in a plan of its own: x 0, along +z. */
function line(f: CampForge, y: number, r: number, from: number, long: number, seed: number) {
  const c = chance(seed);
  const run = (a: number, b: number) => {
    const dye = ['#7a4a2c', '#8a5a34', '#6b3a26', '#94683c'][Math.floor(c() * 4)];
    f.dyed(dye, () => f.bar(V(0, y, a), V(0, y, b), r * 2, 'copper', 16));
  };
  const flange = (z: number) => f.bar(V(0, y, z - 0.22), V(0, y, z + 0.22), r * 2.7, 'iron', 16);
  const step = 13;
  let k = 0;
  for (let z = from; z < long; z += step, k++) {
    const to = Math.min(long, z + step);
    if (k % 5 === 0) {
      // Up, over and down again: the pipe grows and shrinks with the day, and you walk through.
      const high = y + 5.4;
      f.dyed('#8a5a34', () =>
        f.pipe(
          [
            [0, y, z],
            [0, y, z + 1.4],
            [0, y + 1.6, z + HOOP[0] - 0.1],
            [0, high - 1.4, z + HOOP[0]],
            [0, high, z + HOOP[0] + 1.2],
            [0, high, z + HOOP[1] - 1.2],
            [0, high - 1.4, z + HOOP[1]],
            [0, y + 1.6, z + HOOP[1] + 0.1],
            [0, y, z + 11.6],
            [0, y, to],
          ],
          r,
          'copper',
          14,
        ),
      );
    } else run(z, to);
    flange(z);
    // The trestle under each joint.
    for (const s of [-1, 1])
      f.bar(V(s * r * 1.7, -1.5, z + 1), V(s * r * 0.7, y - r, z + 1), 0.3, 'burnt');
    f.box([r * 2.6, 0.3, 0.5], [0, y - r - 0.3, z + 1], 'burnt');
    if (to >= long)
      // Out there it goes down under the sand.
      f.dyed('#7a4a2c', () =>
        f.pipe(
          [
            [0, y, long - 0.2],
            [0, y, long + 1.6],
            [0, y - 1.4, long + 3.4],
            [0, -4, long + 4],
          ],
          r,
          'copper',
          14,
        ),
      );
    if (k % 4 !== 1) continue;
    f.bar(V(0, y + r, z + 4), V(0, y + r + 1.2, z + 4), 0.24, 'iron');
    f.at(0, y + r + 1.2, z + 4, 0, () => {
      f.dyed(RED_PAINT, () => f.hoop(0.85, 0.1, 0, 'copper', 0, TAU, 20));
      f.round(4, () => f.bar(V(0, 0, 0), V(0.85, 0, 0), 0.1, 'iron'));
    });
  }
}

/** The pipelines, out of the hall's two ends and away along the road, out to `long`; where they leak. */
export function pipelines(f: CampForge, long: number): Smoke[] {
  const leaks: Smoke[] = [];
  FORECOURT.pipes.forEach(({ way, x, z, y, r }, i) => {
    const far = long - Math.abs(x) - i * 5;
    // `line` runs along its own +z: turned to go off to one side.
    f.at(x, 0, z, way * HALF, () => line(f, y, r, 0, far, 40 + i));
    for (const k of [9, 48, 113, 204, 295, 386])
      if (k + i * 9 < far)
        leaks.push({
          at: V(x + way * (k + i * 9), y + r * 0.6, z),
          wide: 0.45,
          high: 7 + (i % 3) * 2,
        });
    // Lamps on poles by the pipes, so that you find your way at night.
    if (i % 2 === 0)
      for (let k = 26; k < far; k += 52) {
        const px = x + way * k;
        f.bar(V(px, -1, z + 5), V(px, 6.4, z + 5), 0.22, 'iron');
        f.bar(V(px, 6.4, z + 5), V(px, 6.7, z + 6.2), 0.16, 'iron');
        f.glowing(TUNGSTEN, () =>
          f.shaft([0.3, 0.4, 0.4], [px, 6.1, z + 6.2], 'neon', { seg: 10 }),
        );
        f.lamp(px, 6, z + 6.2, 14, 1.3, 2.6);
      }
  });
  return leaks;
}

/** Everything in front of the station's door. */
export function forecourt(f: CampForge) {
  const c = chance(61);
  const { roof, pumps } = FORECOURT;
  // Old concrete in slabs, no two of them level.
  for (let i = -3; i <= 3; i++)
    for (let j = 0; j < 4; j++) {
      const a = new THREE.Quaternion().setFromEuler(
        new THREE.Euler((c() - 0.5) * 0.014, (c() - 0.5) * 0.02, (c() - 0.5) * 0.014),
      );
      f.at(roof.x + i * 6.2, -0.42, 16.6 + j * 6.2, a, () =>
        f.dyed(c() < 0.5 ? '#8d7154' : '#7f644b', () =>
          f.box([6, 0.5, 6], [0, 0, 0], 'copper', { plate: 6 }),
        ),
      );
    }
  canopy(f);
  // The island the pumps stand on, its corners worn round.
  f.dyed('#a48a68', () => f.box([11, 0.42, 2.6], [roof.x, 0, roof.z], 'copper', { plate: 4 }));
  pumps.forEach(([x, z], i) => {
    pump(f, x, z, i === 0);
  });
  roadSign(f);
  kvass(f, FORECOURT.kvass.x, FORECOURT.kvass.z);
  // A bench.
  f.box([4.4, 0.2, 1], [-8.4, 1.3, 14.6], 'sand', { plate: 1 });
  for (const k of [-1.8, 1.8]) f.box([0.3, 1.3, 0.9], [-8.4 + k, 0, 14.6], 'iron');
  barrel(f, -20, 15.4);
  barrel(f, -21.8, 16.8);
  barrel(f, 14.6, 15.6);
  crate(f, -18.2, 16, 1.7, 0.4);
  crate(f, 16.8, 16.6, 1.5, -0.3);
  // Bulbs on a wire from the roof to the hall, a few of them still on.
  bulbs(f, [-14, 10.4, 13], [roof.x - roof.wide / 2, roof.high - 0.6, roof.z - 4], 0.8);
  bulbs(f, [12, 10.4, 13], [roof.x + roof.wide / 2, roof.high - 0.6, roof.z - 4], 0.8);
}
