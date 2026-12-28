/**
 * Where the old mine throws you out (docs/specs/drive-canyon-race.md, "The mouth over the gap"): a
 * huge round tunnel of worn plates, rings of warm lamps in it, and the floor falling away right under
 * its lip. Asked 2026-12-28 with a picture of a round tunnel mouth in the rock: "for a place in
 * another part on the exit of the mine u jump out. Over large gap".
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { CAVE, EXIT, GAP } from '@/lib/art/space-canyon-land';
import { beside, rail, settle, V } from './canyon-mine';
import { BONE } from './canyon-wreck';
import { Forge, halos, type Tone } from './copper';
import { AIR } from './mars-air';
import { chance } from './mars-land';
import { later } from './slices';

const ALONG = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2);
/** Metres of tunnel in one course of plates. */
const COURSE = 10;
/** How far round from its top a lamp still hangs (radians), and how many hang in one ring. */
const REACH = 1.9;
const LAMPS = 13;

/** One course of the tunnel's wall round the way: broad plates, some gone, and a rib at its end. */
function course(f: Forge, seed: number) {
  const r = EXIT.radius;
  const c = chance(seed);
  f.at(0, 0, 0, ALONG, () => {
    const d = COURSE / 2 + 0.4;
    f.turned(
      [
        [r, -d],
        [r, d],
        [r, d],
        [r + 1.6, d],
        [r + 1.6, d],
        [r + 1.6, -d],
        [r + 1.6, -d],
        [r, -d],
      ],
      [0, 0, 0],
      'sand',
      { seg: 60, plate: 5 },
    );
    f.hoop(r - 0.3, 0.75, d - 0.6, 'copper', 0, Math.PI * 2, 60);
    f.hoop(r - 0.1, 0.35, -d * 0.4, 'burnt', 0, Math.PI * 2, 60);
    // Plates that have come away, patches, and rust run down from the joints.
    f.round(
      26,
      () => {
        const roll = c();
        if (roll > 0.42) return;
        const [w, h] = [3 + 5 * c(), 2.5 + 5 * c()];
        f.box([0.7, h, w], [r - 0.35, -h / 2 + (c() - 0.5) * 3, 0], roll < 0.2 ? 'burnt' : 'iron', {
          plate: 2.5,
        });
      },
      seed * 0.7,
    );
  });
}

/** The mouth's heavy stone collar: stepped, laid in great blocks, some of them fallen. */
function collar(f: Forge) {
  const r = EXIT.radius;
  const c = chance(45);
  f.at(0, 0, 0, ALONG, () => {
    // From its inside round the front to the back, so it is seen from outside.
    f.turned(
      [
        [r + 13, -13],
        [r + 13, 5],
        [r + 13, 5],
        [r + 8, 9],
        [r + 8, 9],
        [r + 7.6, 13],
        [r + 7.6, 13],
        [r + 1.4, 13],
        [r + 1.4, 13],
        [r, 11],
        [r, 11],
        [r, -13],
      ],
      [0, 0, 0],
      'sand',
      { seg: 72, plate: 6 },
    );
    f.hoop(r + 0.4, 1, 12.4, 'burnt', 0, Math.PI * 2, 72);
    f.hoop(r + 7.9, 0.7, 12.6, 'copper', 0, Math.PI * 2, 72);
    f.round(
      44,
      (i) => {
        if (c() < 0.2) return;
        const out = r + 9.6 + 2.4 * c();
        f.box(
          [6.5 + 3 * c(), 9 + 5 * c(), 6.4 + 1.6 * c()],
          [out, 0, 0],
          i % 5 ? 'sand' : 'copper',
          { taper: 0.94, plate: 5 },
        );
      },
      0.03,
    );
  });
}

/** A ring of warm lamps over the way. */
function lamps(f: Forge, power: number, halo: number) {
  const r = EXIT.radius - 1.6;
  for (let i = 0; i < LAMPS; i++) {
    const a = Math.PI / 2 + (i / (LAMPS - 1) - 0.5) * 2 * REACH;
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
    f.box([2.6, 1.6, 2], [x, y - 0.8, 0], 'iron');
    f.at(x - Math.cos(a) * 1.5, y - Math.sin(a) * 1.5, 0, 0, () =>
      f.shaft([0.95, 0.95, 1.1], [0, -0.5, 0], 'neon', { seg: 10 }),
    );
    f.lamp(x * 0.95, y * 0.95, 0, 40, power, halo);
  }
}

function mouth(f: Forge) {
  for (let s = EXIT.from + COURSE / 2, i = 0; s < CAVE.to; s += COURSE, i++)
    beside(f, s, 0, EXIT.lift, 0, () => course(f, 70 + i));
  for (const s of [EXIT.from + 6, EXIT.from + 34])
    beside(f, s, 0, EXIT.lift, 0, () => lamps(f, 1.5, 9));
  // The last one in a heavy collar, its foot under the sand.
  beside(f, CAVE.to + 1, 0, EXIT.lift, 0, () => {
    collar(f);
    f.at(0, 0, 8, 0, () => lamps(f, 2.2, 15));
  });
  // A landing for the crew high on its left side, out over the gap, sagging toward its end.
  beside(f, CAVE.to - 4, 37, 27, 0.05, () =>
    f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.07), () => {
      f.box([9, 1.2, 74], [0, 0, 0], 'burnt', { plate: 4 });
      f.box([6, 1.6, 70], [0, -1.5, 0], 'iron', { plate: 6 });
      rail(f, -4.2, 1.2, -36, 30);
      for (const z of [-22, -4, 14]) f.bar(V(-3, -1, z), V(9, -12, z), 0.8, 'iron');
      f.shaft([1.6, 1.3, 3], [1, -5, 33], 'copper', { seg: 12, plate: 2 });
      f.cable([-3, -1, 6], [0, -3, 30], 7, 0.25);
      f.box([3, 2.4, 4], [2, 1.2, -12], 'copper', { plate: 2 });
      f.lamp(-3, 5, 26, 26, 1.3, 9);
      f.bar(V(-3.6, 1, 26), V(-3.6, 5, 26), 0.2, 'iron');
      f.shaft([0.5, 0.35, 0.8], [-3.6, 4.6, 26], 'neon', { seg: 8 });
    }),
  );
}

/** What is left of a bridge that once went over: broken ends hanging down from both sides. */
function broken(f: Forge) {
  const c = chance(91);
  const stub = (s: number, off: number, way: 1 | -1, long: number, drop: number) =>
    beside(f, s, off, 0.5, way > 0 ? 0 : Math.PI, () => {
      const end = V((c() - 0.5) * 5, -drop, long);
      f.truss(V(-3, 0, -9), end.clone().add(V(-3, 0, 0)), 3, 0.6, 'burnt');
      f.truss(V(3, 0, -9), end.clone().add(V(3, 1, -7)), 3, 0.6, 'copper');
      for (let i = 0; i < 6; i++) {
        const u = i / 6;
        if (c() < 0.25) continue;
        f.box(
          [8 + 2 * c(), 0.4, 2.6],
          [end.x * u, 1.4 - drop * u, -9 + (long + 9) * u],
          i % 2 ? 'copper' : 'burnt',
          { plate: 2 },
        );
      }
      f.cable([-3, 2, -8], [end.x - 4, -drop - 6, long + 2], 3, 0.2);
    });
  stub(CAVE.to + 4, -46, 1, 30, 9);
  stub(GAP.to - 30, -69, -1, 26, 5);
  // Two of its piers still stand in the gap, off the line you fly.
  for (const [s, off, h, lean] of [
    [GAP.from + 48, -55, 17, 0.09],
    [GAP.from + 78, 54, 13, -0.13],
  ])
    beside(f, s, off, -4, 0, () =>
      f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), lean), () => {
        f.box([9, h, 7], [0, 0, 0], 'sand', { taper: 0.78, plate: 3 });
        f.box([10, 1.6, 8], [0, h, 0], 'burnt', { plate: 3 });
        for (const x of [-2.5, 2.5]) f.bar(V(x, h, 0), V(x + 1, h + 5, 1), 0.4, 'iron');
      }),
    );
}

export function exitView(): THREE.Group {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const spills: Forge['spills'] = [];
  const lot = (name: string, tones: Record<Tone, string>, build: (f: Forge) => void) =>
    later(() => {
      const f = new Forge(false, tones);
      build(f);
      spills.push(...settle(group, f, name));
    });
  lot('mouth', BONE, mouth);
  lot('broken', BONE, broken);
  later(() => group.add(halos(spills, AIR.uAirT)));
  return group;
}
