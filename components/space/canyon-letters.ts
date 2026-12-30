/**
 * The big neon word over the start of the Canyon Race (docs/specs/drive-race-start.md). Asked
 * 2026-12-29: "Russian letters above on the sides in neon above the start of the race in front at the
 * gate of the race. Not on the side, centered. Big, warm orange to give a vibe." It hangs under the
 * truss of the gate, in the letters of cyrillic.ts, low enough to be read from the grid and high above whoever rides under it.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { CANYON_START } from '@/lib/art/space-canyon-land';
import { CampForge } from './canyon-camp';
import { beside, RUST, settle, V, words } from './canyon-mine';
import { halos } from './copper';
import { STEP, wordWide } from './cyrillic';
import { AIR } from './mars-air';

/** "Cosmos": his pick of four. */
export const START_WORD = 'КОСМОС';
/** How high the letters are, how far their feet hang over the way, and how far before the line (m). */
export const HUNG = { high: 12, up: 19.5, before: 4 };
/** Warmer than the lamps round it. */
const WARM = '#ff5d12';
/** The star in the first round letter. */
const STAR = '#ff2a10';

function letters(f: CampForge, says: string) {
  const { high, up, before } = HUNG;
  const k = high / 1.5;
  const wide = wordWide(says) * k;
  const y = V(0, 1, 0);
  // Riders come from -z: what is left for them is +x. The words' wall faces -x, so it is turned.
  f.at(0, 0, -before, new THREE.Quaternion().setFromAxisAngle(y, -Math.PI / 2), () => {
    words(f, says, high, 1.3, up, 'burnt', { grow: 0.075, deep: 0.12 });
    words(f, says, high, 0, up, 'neon', { deep: 0.05 });
    const from = (i: number, x: number) => -wide / 2 + (i * STEP + x) * k;
    // A red star hangs in the first O.
    const round = [...says].indexOf('О');
    if (round >= 0)
      f.glowing(STAR, () => f.at(0, up + high / 2, from(round, 0.5), 0, () => star(f, 0.32 * k)));
    // The frame it hangs on, and the rods up to the truss.
    for (const v of [0.3, 1.2])
      f.bar(V(2, up + v * k, -wide / 2 - 2), V(2, up + v * k, wide / 2 + 2), 0.5, 'burnt');
    [...says].forEach((_, i) => {
      f.lamp(-1, up + high / 2, from(i, 0.5), 46, 1, 16);
      for (const x of [0.12, 0.88])
        f.bar(
          V(2, up + 0.1 * k, from(i, x)),
          V(-3.5, 46.5, from(i, x)),
          0.34,
          i % 2 ? 'burnt' : 'iron',
        );
    });
  });
}

/** Five points on a wall facing -x, `r` from the middle to a point. */
function star(f: CampForge, r: number) {
  const points = Array.from({ length: 10 }, (_, i): [number, number] => {
    const a = (i * Math.PI) / 5;
    const q = i % 2 ? r * 0.4 : r;
    return [Math.sin(a) * q, Math.cos(a) * q];
  });
  f.cut(points, 0.5, -0.4, 'neon');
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
