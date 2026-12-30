/**
 * The gate of the works on Mars, a triumphal arch (docs/specs/drive-space.md, "Round 53"). Asked
 * 2026-12-29: "That big door at the start of Mars is very interesting, but it's very square now. You
 * can make it a bit of an Arc of Triumph vibes, keeping its spirit." So the copper, the round
 * windows, the pulse climbing its corners and the reactor on top stay; the way through is a high
 * round vault now, with two giants standing guard at each end, a frieze, cornices and an attic of
 * shields. Drawn round (0, 0) on the floor; you fly through along x.
 */

import * as THREE from 'three';
import { MARS_ARCH } from '@/lib/art/mars-city';
import { GUARD, PIER } from '@/lib/art/pulse-works';
import type { Forge, Paint } from './copper';
import { porthole } from './flat-domes';
import { arc, archLines, prism } from './prism';

const HALF = Math.PI / 2;
const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Where the attic begins: the main cornice lies here. */
const CORNICE = 196;

/** A guard of the gate, 78 m tall: a robot in a long cloak, hands on the staff before it. Faces +x. */
function guard(f: Forge) {
  f.box([24, 14, 26], [0, 0, 0], 'sand', { taper: 0.94, plate: 8 });
  f.box([26, 3, 28], [0, 13, 0], 'copper');
  f.at(0, 16, 0, 0, () => {
    // The cloak, falling straight from the shoulders, in folds.
    f.turned(
      [
        [10.6, 0],
        [9.6, 5],
        [8.2, 24],
        [8.0, 40],
        [9.6, 52],
        [8.6, 57],
        [3.4, 60],
      ],
      [0, 0, 0],
      'copper',
      { seg: 22, plate: 5 },
    );
    f.round(9, (i) => {
      if (i === 0) return;
      f.pipe(
        [
          [10.4, 1, 0],
          [8.5, 22, 0],
          [8.4, 40, 0],
          [9.2, 51, 0],
        ],
        0.75,
        'burnt',
        5,
      );
    });
    // The open front, the pulse burning in the chest.
    f.box([3, 46, 5], [8.2, 3, 0], 'iron', { taper: 0.8 });
    f.at(9.4, 46, 0, 0, () => porthole(f, 2.6));
    for (const s of [-1, 1]) {
      f.turned(
        [
          [0.01, -4.4],
          [4.2, -2.4],
          [5, 0],
          [4.2, 2.6],
          [0.01, 4.6],
        ],
        [0.6, 53, s * 9.4],
        'sand',
        { seg: 14, plate: 4 },
      );
      // Arms bent in to the staff.
      f.pipe(
        [
          [1, 52, s * 10],
          [5, 42, s * 10.6],
          [11, 37.5, s * 2],
        ],
        2.1,
        'burnt',
        7,
      );
    }
    // The head: a tall helm with a slit of light.
    f.shaft([2.6, 3, 4], [0.4, 59, 0], 'iron', { seg: 12 });
    f.turned(
      [
        [4.6, 0],
        [5, 5],
        [4.4, 10],
        [2.4, 13.6],
        [0.01, 15],
      ],
      [0.6, 62, 0],
      'sand',
      { seg: 18, plate: 4 },
    );
    f.box([1.4, 1.5, 7], [5, 67.6, 0], 'neon');
    f.box([11, 9, 1.2], [0.4, 69, 0], 'copper', { taper: 0.7 });
    // The staff, a lamp at its head.
    f.bar(at(12, 0, 0), at(12, 74, 0), 1, 'sand', 6);
    f.shaft([2.4, 2.4, 1.4], [12, 73, 0], 'sand', { seg: 10 });
    f.shaft([1.7, 1.7, 5], [12, 74.4, 0], 'amber', { seg: 10 });
    f.shaft([2.6, 0.3, 4], [12, 79.4, 0], 'sand', { seg: 10 });
    f.lamp(12, 77, 0, 46, 1, 12);
  });
}

export function triumphGate(f: Forge) {
  const { half, high, deck } = MARS_ARCH;
  const spring = high - half;
  const top = high + deck;
  const long = PIER.long;
  const wide = half + PIER.deep;
  const middle = half + PIER.deep / 2;
  // Turned so that the walls' own plane stands across the way through: its z runs along x.
  f.at(0, 0, 0, HALF, () => {
    const [inner, outer] = archLines(half, spring, wide - 2, CORNICE);
    prism(f, inner, outer, long - 6, 'burnt', { across: 4, through: 6 });
    // Two mouldings round the arch, a line of light between them.
    const turn = (r: number, n = 30) => arc(r, spring, 0, Math.PI, n);
    prism(f, turn(half - 1.5), turn(half + 7), long + 2, 'sand', { across: 1, plate: 8 });
    prism(f, turn(half + 9.5), turn(half + 13), long - 1, 'copper', { across: 1, plate: 8 });
    for (const s of [-1, 1])
      f.pipe(
        turn(half + 8.2, 16).map(([x, y]) => [x, y, s * (long / 2 - 2.2)]),
        0.8,
        'neon',
        4,
      );
    // The vault: copper ribs, and light running over it between them.
    for (const z of [-42, -14, 14, 42])
      f.at(0, 0, z, 0, () =>
        prism(f, turn(half - 3), turn(half + 1), 7, 'copper', { across: 1, through: 1 }),
      );
    for (const z of [-28, 0, 28]) {
      f.pipe(
        turn(half - 0.8, 16).map(([x, y]) => [x, y, z]),
        0.7,
        'neon',
        4,
      );
      f.lamp(0, spring + half * 0.72, z, 95, 1.1, 0);
    }
    f.lamp(0, spring + half * 0.6, 0, 130, 1.8, 70);
    for (const s of [-1, 1]) {
      // A foot in three steps, and the ledge the arch springs from.
      const pier = (w: number, h: number, y: number, over: number, paint: Paint) =>
        f.box([PIER.deep + w, h, long + over], [s * middle, y, 0], paint, { plate: 9 });
      pier(5, 7, 0, 12, 'iron');
      pier(3, 6, 7, 7, 'sand');
      pier(1.5, 3, 13, 3, 'copper');
      pier(3, 5, spring - 4, 6, 'sand');
      pier(1, 3, spring - 8, 2, 'copper');
      for (const t of [-1, 1]) {
        const face = t * (long / 2 - 2.6);
        // The frame above the giant, a great round window in it.
        f.at(s * middle, 146, face, 0, () => {
          f.box([PIER.deep - 7, 40, 1.6], [s * 3, -20, 0], 'sand');
          f.box([PIER.deep - 12, 35, 2.4], [s * 3, -17.5, 0], 'burnt', { plate: 7 });
          f.at(s * 3, 0, t * 1.6, t > 0 ? -HALF : HALF, () => porthole(f, 10.5, true));
          f.lamp(s * 3, 0, t * 16, 60, 1, 24);
        });
        // Corner posts, and the pulse climbing beside them to the reactor.
        f.box([4, CORNICE - 16, 3], [s * (wide - 4), 16, face], 'copper');
        f.conduit(
          [
            [s * (wide + 1), 3, t * (long / 2 + 3)],
            [s * (wide + 1), 90, t * (long / 2 + 1)],
            [s * (wide + 2), CORNICE - 6, t * (long / 2 + 1)],
            [s * (wide + 5), CORNICE + 6, t * (long / 2 + 2)],
            [s * (wide - 6), top + 6, t * (long / 2 - 10)],
            [s * 40, top + 16, t * 22],
          ],
          2.3,
          { every: 24 },
        );
        // The guard, on the pier's own foot.
        f.at(s * GUARD.z, 0, t * (long / 2 + GUARD.out), t > 0 ? -HALF : HALF, () => guard(f));
        f.lamp(s * (GUARD.z - 14), 8, t * (long / 2 + 26), 70, 1.4, 0);
        // Rays in the corners over the arch.
        for (let i = 1; i < 6; i++) {
          const a = (i / 6) * HALF;
          const [c, d] = [Math.cos(a), Math.sin(a)];
          const far = Math.min((wide - 8) / c, (CORNICE - 8 - spring) / d);
          if (far > half + 20)
            f.bar(
              at(s * c * (half + 15), spring + d * (half + 15), face),
              at(s * c * far, spring + d * far, face),
              2.2,
              i % 2 ? 'copper' : 'sand',
            );
        }
      }
      // The old row of round windows, up the outer flank.
      for (const z of [-30, 0, 30])
        for (const y of [44, 76, 146, 174])
          f.at(s * (wide - 1.6), y, z, s > 0 ? 0 : Math.PI, () => porthole(f, 6.4));
    }
    // The keystone, a mask of copper with a lit eye.
    for (const t of [-1, 1]) {
      f.at(0, high - 6, t * (long / 2 + 1.5), 0, () => {
        prism(
          f,
          [
            [-6, 0],
            [-9.5, 26],
          ],
          [
            [6, 0],
            [9.5, 26],
          ],
          8,
          'sand',
          { ends: true, across: 1, through: 1 },
        );
        f.at(0, 15, t * 4.2, t > 0 ? -HALF : HALF, () => porthole(f, 4.6));
      });
    }
    // The main cornice: a lit line, teeth, and a broad ledge.
    const ledge = (over: number, h: number, y: number, paint: Paint) =>
      f.box([wide * 2 + over, h, long + over], [0, y, 0], paint, { plate: 9 });
    ledge(0, 5, CORNICE - 9, 'copper');
    ledge(1.4, 1.1, CORNICE - 3.6, 'neon');
    ledge(6, 3, CORNICE - 2, 'burnt');
    ledge(16, 5, CORNICE + 1, 'sand');
    for (const t of [-1, 1])
      for (let i = -11; i <= 11; i++)
        f.box([3.6, 4, 4], [i * 8, CORNICE - 3, t * (long / 2 + 4)], 'copper');
    // The attic: shields all round it, as on the arch in Paris, but these are windows.
    const attic = CORNICE + 6;
    f.box([wide * 2 - 6, top - attic, long - 6], [0, attic, 0], 'burnt', { plate: 9 });
    for (const t of [-1, 1]) {
      for (let i = -4; i <= 4; i++) {
        f.at(i * 19.5, attic + 16, t * (long / 2 - 2.6), t > 0 ? -HALF : HALF, () =>
          porthole(f, 6.2),
        );
        if (i < 4)
          f.box([4, top - attic, 3], [(i + 0.5) * 19.5, attic, t * (long / 2 - 2.6)], 'copper');
      }
      for (const z of [-32, 0, 32])
        f.at(t * (wide - 2.6), attic + 16, z, t > 0 ? 0 : Math.PI, () => porthole(f, 6.2));
    }
    ledge(5, 5, top - 5, 'sand');
    ledge(1, 1, top - 6.4, 'neon');
    f.box([wide * 1.3, 6, long * 0.86], [0, top, 0], 'sand', { taper: 0.94 });
    // A lantern on each corner.
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        f.at(s * (wide - 9), top, t * (long / 2 - 9), 0, () => {
          f.shaft([6, 5, 6], [0, 0, 0], 'copper', { seg: 16 });
          f.shaft([3.4, 3.4, 9], [0, 6, 0], 'amber', { seg: 12 });
          f.shaft([5.4, 0.4, 9], [0, 15, 0], 'sand', { seg: 16 });
          f.lamp(0, 11, 0, 50, 1.2, 22);
        });
  });
}
