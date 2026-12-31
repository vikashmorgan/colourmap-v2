/**
 * The bench (docs/specs/drive-small-robots.md): a small robot on the plate where your own is built. It
 * waits as it does anywhere, or walks on the spot in the way you chose.
 */

import * as THREE from 'three';
import { BuilderScene, type Focus, type Shown } from '@/components/robot-builder/scene';
import type { RobotBuild } from '@/lib/art/robot-build';
import { fitful, gaitOf, nextPhase } from '@/lib/art/small-gaits';
import type { SmallBuild } from '@/lib/art/small-robots';
import { smallRobot } from './robot';

export type Benched = SmallBuild & { place: RobotBuild['place'] };

const VIEWS: Record<Exclude<Focus, 'ship'>, { y: number; high: number; wide: number }> = {
  whole: { y: 0.58, high: 1.6, wide: 1.3 },
  head: { y: 0.82, high: 0.84, wide: 0.8 },
  chest: { y: 0.5, high: 1.05, wide: 0.95 },
  back: { y: 0.64, high: 1.36, wide: 1.1 },
  behind: { y: 0.58, high: 1.6, wide: 1.3 },
};

export class BenchScene extends BuilderScene<Benched> {
  protected viewOf(focus: Focus) {
    // No ship hangs over the bench.
    return VIEWS[focus === 'ship' ? 'whole' : focus];
  }

  protected make({ place: _, ...build }: Benched, env: THREE.Texture, fine: boolean): Shown {
    const v = smallRobot(build, env, fine);
    v.group.traverse((o) => {
      if (o instanceof THREE.Mesh && !(o.material as THREE.Material).transparent)
        o.castShadow = o.receiveShadow = true;
    });
    const gait = gaitOf(build.walk);
    let [last, go, phase] = [0, 0, 0];
    const update: Shown['update'] = (t, { walk } = {}) => {
      const dt = Math.min(0.1, Math.max(0, t - last));
      last = t;
      go = THREE.MathUtils.clamp(go + (walk ? dt : -dt) * 3, 0, 1);
      const speed = gait.pace * fitful(gait, t);
      phase = nextPhase(gait, phase, speed, 0, dt);
      v.show({ phase, speed, go, t });
    };
    update(0);
    return { group: v.group, rise: 0, update, dispose: v.dispose };
  }
}
