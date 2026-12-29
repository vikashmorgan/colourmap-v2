/**
 * The big neon word over the start of the Canyon Race (docs/specs/drive-race-start.md). Asked
 * 2026-12-29: "Russian letters above on the sides in neon above the start of the race in front at the
 * gate of the race. Not on the side, centered. Big, warm orange to give a vibe." It hangs under the
 * truss of the gate, low enough to be read from the grid and high above whoever rides under it.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { CANYON_START } from '@/lib/art/space-canyon-land';
import { CampForge } from './canyon-camp';
import { beside, RUST, settle, V } from './canyon-mine';
import { halos } from './copper';
import { AIR } from './mars-air';

type Stroke = [x0: number, y0: number, x1: number, y1: number];
/** Tubes of each letter on a board one wide and 1.5 high. */
export const CYRILLIC: Record<string, Stroke[]> = {
  К: [
    [0, 0, 0, 1.5],
    [0, 0.72, 0.95, 1.5],
    [0.24, 0.92, 1, 0],
  ],
  О: [
    [0.26, 1.5, 0.74, 1.5],
    [0.74, 1.5, 1, 1.25],
    [1, 1.25, 1, 0.25],
    [1, 0.25, 0.74, 0],
    [0.74, 0, 0.26, 0],
    [0.26, 0, 0, 0.25],
    [0, 0.25, 0, 1.25],
    [0, 1.25, 0.26, 1.5],
  ],
  С: [
    [1, 1.25, 0.76, 1.5],
    [0.76, 1.5, 0.26, 1.5],
    [0.26, 1.5, 0, 1.25],
    [0, 1.25, 0, 0.25],
    [0, 0.25, 0.26, 0],
    [0.26, 0, 0.76, 0],
    [0.76, 0, 1, 0.25],
  ],
  М: [
    [0, 0, 0, 1.5],
    [0, 1.5, 0.5, 0.6],
    [0.5, 0.6, 1, 1.5],
    [1, 1.5, 1, 0],
  ],
};

/** "Cosmos": his pick of four. */
export const START_WORD = 'КОСМОС';
/** How high the letters are, how far their feet hang over the way, and how far before the line (m). */
export const HUNG = { high: 12, up: 19.5, before: 4 };
/** Warmer than the lamps round it. */
const WARM = '#ff5d12';
const HEART = '#ffc27a';
/** From one letter to the next, for a letter one wide. */
const STEP = 1.38;

function letters(f: CampForge, says: string) {
  const k = HUNG.high / 1.5;
  const wide = ((says.length - 1) * STEP + 1) * k;
  const z = -HUNG.before;
  // Riders come from -z: what is left for them is +x.
  const at = (i: number, x: number, y: number, back = 0) =>
    V(wide / 2 - (i * STEP + x) * k, HUNG.up + y * k, z + back);
  [...says].forEach((c, i) => {
    for (const [a, b, d, e] of CYRILLIC[c] ?? []) {
      f.bar(at(i, a, b, 0.7), at(i, d, e, 0.9), 2.1, 'iron');
      f.bar(at(i, a, b), at(i, d, e), 1.15, 'neon', 8);
      // Joints of glass, and the pale heart of the tube.
      for (const [x, y] of [
        [a, b],
        [d, e],
      ])
        f.box([1.5, 1.5, 1.3], [at(i, x, y).x, at(i, x, y).y - 0.75, z], 'neon');
      f.glowing(HEART, () => f.bar(at(i, a, b, -0.7), at(i, d, e, -0.7), 0.42, 'neon', 6));
    }
    f.lamp(at(i, 0.5, 0).x, HUNG.up + HUNG.high / 2, z - 1, 46, 1, 16);
  });
  // The frame it hangs on, and the rods up to the truss.
  for (const y of [0.35, 1.2])
    f.bar(at(0, -0.3, y, 1.6), at(says.length - 1, 1.3, y, 1.6), 0.5, 'burnt');
  for (let i = 0; i < says.length; i++)
    for (const x of [0.12, 0.88])
      f.bar(at(i, x, 0.1, 1.6), V(at(i, x, 0).x, 46.5, -0.5), 0.34, i % 2 ? 'burnt' : 'iron');
}

export function lettersView(says = START_WORD): THREE.Group {
  const group = new THREE.Group();
  group.name = 'start word';
  group.userData.says = says;
  group.position.y = MARS_GROUND;
  const f = new CampForge(RUST);
  beside(f, CANYON_START, 0, 0, 0, () => f.glowing(WARM, () => letters(f, says)));
  group.add(halos(settle(group, f, 'start word'), AIR.uAirT, WARM));
  return group;
}
