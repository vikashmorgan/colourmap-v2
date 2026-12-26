/**
 * Dalí's land on Mars, all of it (docs/specs/drive-dali.md, "His land, where time melts"): the clock
 * lagoon, the towers of wax, the giant hourglass and the dead trees with their soft watches. The same
 * for ships and for riders; each gives the height of the sand it draws.
 */

import * as THREE from 'three';
import { later } from '@/components/space/slices';
import { DALI_LAND } from '@/lib/art/dali-land';
import { daliCandles } from './candles';
import { giantHourglass, type HourglassView } from './hourglass';
import { clockLagoon, type LagoonView } from './lagoon';
import { deadTrees } from './soft-watches';

/** Past this it is lost in the dust, and not drawn (m). */
const SEEN = 5200;

export interface DaliLandView {
  group: THREE.Group;
  /** How high the lagoon's liquid stands in the world. */
  level(): number;
  /** `t` runs the wax and the waves; `now` (ms, as Date.now) is what its clocks show. */
  update(
    t: number,
    now: number,
    eye?: THREE.Vector3,
    feet?: { x: number; z: number; stir: number },
  ): void;
}

export function daliLand(floor: (x: number, z: number) => number): DaliLandView {
  const group = new THREE.Group();
  let lagoon: LagoonView | null = null;
  let glass: HourglassView | null = null;
  let candles: ReturnType<typeof daliCandles> | null = null;
  later(() => {
    lagoon = clockLagoon(floor);
    group.add(lagoon.group);
  });
  later(() => {
    candles = daliCandles(floor);
    group.add(candles.group);
  });
  later(() => {
    glass = giantHourglass(floor);
    group.add(glass.group);
  });
  later(() => group.add(deadTrees(floor)));
  const [x, z] = DALI_LAND.at;
  return {
    group,
    level: () => lagoon?.level ?? Number.NEGATIVE_INFINITY,
    update(t, now, eye, feet) {
      group.visible = !eye || Math.hypot(eye.x - x, eye.z - z) < SEEN;
      if (!group.visible) return;
      lagoon?.update(now, feet);
      glass?.update(now);
      candles?.update(t, eye);
    },
  };
}
