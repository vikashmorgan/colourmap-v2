/**
 * A round window somebody has closed (docs/specs/drive-canyon-race.md, "High on the outside of a
 * bend"): old planks nailed over it any which way, or sheets of scrap metal. Asked 2026-12-28: "a few
 * windows … as if they had been blocked by wood … or just metal scraps".
 */

import * as THREE from 'three';
import type { Forge } from './copper';

const UP = new THREE.Vector3(0, 1, 0);

/** Closes a round hole of half-width `r` lying across the frame's own up; `y` is how far in. */
export function boarded(
  f: Forge,
  r: number,
  y: number,
  c: () => number,
  how: 'planks' | 'scrap',
): void {
  const plate = (turn: number, lift: number, build: () => void) =>
    f.at(0, y - lift, 0, new THREE.Quaternion().setFromAxisAngle(UP, turn), build);
  const lean = c() * Math.PI;
  if (how === 'planks') {
    const wide = r * 0.36;
    // Side by side with gaps between, each a little askew, none the same length.
    for (let x = -r + wide * 0.45; x < r; x += wide * (1.08 + 0.12 * c())) {
      const long = 2 * Math.sqrt(Math.max(0, r * r - x * x)) + r * (0.35 + 0.3 * c());
      plate(lean + (c() - 0.5) * 0.09, 0.04 * r * c(), () =>
        f.box([wide, r * 0.06, long], [x, 0, (c() - 0.5) * r * 0.2], c() < 0.3 ? 'sand' : 'burnt', {
          plate: 1.4,
        }),
      );
    }
    // Two across them hold the rest.
    for (const z of [-0.42, 0.46])
      plate(lean + Math.PI / 2 + (c() - 0.5) * 0.3, 0.1 * r, () =>
        f.box([wide * 0.9, r * 0.07, r * 2.2], [z * r, 0, 0], 'burnt', { plate: 1.4 }),
      );
    return;
  }
  // Sheets that overlap, cut from anything, with a bar bolted over them.
  for (const [x, z, w, l, t] of [
    [-0.45, -0.35, 1.25, 1.4, 'copper'],
    [0.5, -0.42, 1.2, 1.3, 'iron'],
    [-0.38, 0.55, 1.35, 1.15, 'burnt'],
    [0.52, 0.5, 1.15, 1.25, 'copper'],
  ] as const)
    plate(lean + (c() - 0.5) * 0.35, 0.03 * r + 0.07 * r * c(), () =>
      f.box([w * r, r * 0.035, l * r], [x * r, 0, z * r], t, { plate: 2 }),
    );
  plate(lean + 0.6, 0.13 * r, () => f.box([r * 0.16, r * 0.09, r * 2.35], [0, 0, 0], 'iron'));
}
