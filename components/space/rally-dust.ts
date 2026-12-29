/**
 * Dust and wind over the Mars Rally (docs/specs/drive-space.md, "The rally learns from the
 * canyon"): the canyon's own (canyon-dust.ts, canyon-gale.ts), for an open plain. Grains in the air
 * round you, sand creeping low over the way in long veils, haze on the floor of the two wrecks, and on
 * the last lap a storm. Only while you race here: at any other time it costs nothing.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { galeAt } from '@/lib/art/space-canyon-sights';
import type { Racer } from '@/lib/art/space-rally';
import { beside, COURSE_LENGTH, lakeAt, rallyFloor, WAY_HALF } from '@/lib/art/space-rally-land';
import { RALLY_HULLS } from '@/lib/art/space-rally-ship';
import { CREEPS, grains, haze, inHulls, Sheets, stir } from './canyon-dust';
import { type GaleView, galeView } from './canyon-gale';
import { AIR } from './mars-air';
import { later } from './slices';

/** Stretches of the way the sand creeps over, between the lake and the fires. */
export const VEILS = [
  { from: 330, to: 740 },
  { from: 1100, to: 1700 },
  { from: 2520, to: 2800 },
  { from: 3180, to: 3620 },
  { from: 4100, to: 4720 },
  { from: 5130, to: 5480 },
  { from: 6350, to: 6720 },
  { from: 7020, to: COURSE_LENGTH + 20 },
];

/** Sand running low over the way, in two thin layers, and what hangs in the wrecks. */
function creeping(): THREE.Mesh {
  const all = new Sheets();
  for (const layer of [0, 1]) {
    const up = 1.1 + layer * 1.6;
    for (const { from, to } of VEILS)
      all.add(Math.round((to - from) / 14), 10, (v, u) => {
        const s = from + (to - from) * v;
        const p = beside(s, (u * 2 - 1) * (WAY_HALF + 30));
        return [
          [p.x, rallyFloor(p.x, p.z) + up, p.z],
          [
            u * 2 - 1,
            lakeAt(p.x, p.z) > 0 ? 0 : Math.min(1, (s - from) / 60, (to - s) / 60),
            layer,
            0.95,
          ],
        ];
      });
  }
  for (const layer of [0, 1, 2])
    for (const h of RALLY_HULLS) inHulls(all, h, layer, 0.7 + layer * 1.25);
  return haze(all.geometry(), CREEPS, 'haze');
}

export interface RallyDust {
  group: THREE.Group;
  /** `you` while you race here, else null. Goes after the canyon's own wind in a frame. */
  update(you: Racer | null, dt: number): void;
}

export function rallyDust(phone = false): RallyDust {
  const group = new THREE.Group();
  group.visible = false;
  let gale: GaleView | null = null;
  later(() => group.add(grains(phone ? 260 : 700)));
  later(() => {
    const low = creeping();
    low.position.y = MARS_GROUND;
    group.add(low);
  });
  later(() => {
    gale = galeView();
    group.add(gale.mesh);
  });
  return {
    group,
    update(you, dt) {
      const was = AIR.uRally.value;
      if (!you && was === 0) return;
      // It comes and goes softly, so nothing jumps as a race begins or ends.
      AIR.uRally.value = Math.max(0, Math.min(1, was + (you ? dt : -dt) * 0.6));
      group.visible = AIR.uRally.value > 0;
      const blows = you ? galeAt(you.way, COURSE_LENGTH) : 0;
      AIR.uGale.value = blows;
      AIR.uBlown.value += dt * 5 * blows;
      gale?.update(blows);
      stir(you);
    },
  };
}
