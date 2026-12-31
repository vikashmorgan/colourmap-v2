/**
 * The garage (docs/specs/drive-bike.md, "The garage"): a hover bike over the plate where your robot is
 * built, your robot on it. A drag turns them, and they lean into it as they do in a curve.
 */

import * as THREE from 'three';
import { racerBody } from '@/components/riders/cast';
import { buildMount } from '@/components/riders/machines';
import { BuilderScene, type Focus, type Shown } from '@/components/robot-builder/scene';
import { hangs, stepLean, upright } from '@/lib/art/bike-lean';
import type { BikeCoat, BikeId } from '@/lib/art/bikes';
import { coatFor, type RacerId } from '@/lib/art/racers';
import type { RobotBuild } from '@/lib/art/robot-build';

export interface Parked {
  /** 'own' is the machine its rider came with. */
  bike: BikeId | 'own';
  coat: BikeCoat;
  /** Who sits on it; your robot unless told. */
  rider?: RacerId;
  place: RobotBuild['place'];
}

/** How high it floats over the plate, and from how high a new one comes down (m). */
const FLOAT = 0.32;
const DROP = 1.5;
/** How far over they go when you spin them (radians, for each radian a second). */
const TILT = 0.14;

export class GarageScene extends BuilderScene<Parked> {
  protected viewOf(focus: Focus) {
    return focus === 'whole' ? { y: 1.2, high: 2.5, wide: 4.9 } : { y: 1.1, high: 2.4, wide: 3.2 };
  }
  protected plate() {
    return 2.7;
  }

  protected make({ bike, coat, rider = 'you' }: Parked, env: THREE.Texture, fine: boolean): Shown {
    const view = buildMount(
      rider,
      bike,
      env,
      fine,
      bike === 'own' ? coat : coatFor(rider, bike, coat),
    );
    view.seat(racerBody(rider, env, fine));
    view.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.Material;
      if (m instanceof THREE.MeshStandardMaterial && !m.transparent)
        o.castShadow = o.receiveShadow = true;
    });
    const group = new THREE.Group();
    group.add(view.group);
    // A long one stands over the plate by its own middle, so neither end leaves the picture.
    const all = new THREE.Box3();
    view.group.traverse((o) => {
      // Somebody of flesh has no measure of their own (scale-man.ts).
      if (o instanceof THREE.Mesh && o.castShadow && !(o instanceof THREE.SkinnedMesh))
        all.expandByObject(o);
    });
    view.group.position.z = -(all.min.z + all.max.z) / 2;
    // Another paint stays where it is; another bike or rider comes down onto its cushion, jets burning.
    const who = `${rider} ${bike}`;
    const fresh = this.robot?.group.userData.who !== who;
    group.userData.who = who;
    const lean = upright();
    let from: number | null = null;
    let last = 0;
    const update: Shown['update'] = (t, { spin } = {}) => {
      from ??= t;
      const dt = Math.min(0.1, Math.max(0, t - last));
      last = t;
      const on = fresh ? t - from : 9;
      const pace = dt > 0 ? THREE.MathUtils.clamp((spin ?? 0) / dt, -5, 5) * TILT : 0;
      const to = Math.abs(pace) < 0.05 ? 0 : pace;
      stepLean(lean, to, to, dt);
      const fall = Math.exp(-3.2 * on) * Math.cos(on * 5);
      view.group.position.y =
        FLOAT +
        DROP * Math.max(-0.16, fall) +
        0.03 * Math.sin(t * 2.1) +
        0.5 * Math.abs(Math.sin(lean.bike));
      view.group.rotation.set(
        0.008 * Math.sin(t * 1.7),
        0,
        -lean.bike + 0.012 * Math.sin(t * 1.3),
        'YXZ',
      );
      view.update({
        t,
        burn: 0.16 + 0.8 * Math.exp(-1.6 * on),
        boost: 0,
        steer: THREE.MathUtils.clamp(lean.body * 1.6, -1, 1),
        lean: 0.24,
        roll: lean.bike,
        bank: hangs(lean),
        look: 0.25 * Math.sin(t * 0.5),
      });
    };
    update(0);
    from = null;
    return { group, rise: 0, update, dispose: view.dispose };
  }
}
