/**
 * How the captain stands and walks (docs/specs/drive-pirates.md). Asked 2026-12-26: "and movement as
 * well. A bit more relaxed." He stands on one leg with the other thrown out, and walks slowly and
 * heavily: a foot that is down stays where it is while he goes over it, his hips roll over it, and his
 * shoulders go against them.
 *
 * On the Rebels' bones (`Dressed`), before they are scaled; +z is the way he goes.
 */

import * as THREE from 'three';
import type { Dressed } from '@/components/mothership/cowboy';
import { bend, HIP_JOINT, LEG, SOLE } from '@/components/mothership/lantern-suit';
import { ease, mix } from '@/components/mothership/tailor';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** One round of both feet: how far it takes him (m), and how many he does in a second. */
export const STRIDE = 1.12;
export const PACE = 0.74;
/** The share of a round a foot is on the floor. */
const DOWN = 0.62;

export interface Step {
  /** Where the ankle is under him, and how the foot is pitched (+ toes down). */
  at: THREE.Vector3;
  pitch: number;
  /** Whether it carries him. */
  down: boolean;
}

/** Where a foot is, `p` of the way through its own round: it lands at 0. */
export function step(p: number, side: 1 | -1): Step {
  const reach = (STRIDE * DOWN) / 2;
  const q = p - Math.floor(p);
  const x = side * 0.115;
  let [z, up, pitch] = [0, 0, 0];
  const down = q < DOWN;
  if (down) {
    const k = q / DOWN;
    z = reach - q * STRIDE;
    // On the heel, flat, then up on the toes.
    pitch = -0.26 * ease(k, 0.14, 0) + 0.62 * ease(k, 0.68, 1) ** 1.4;
  } else {
    const k = (q - DOWN) / (1 - DOWN);
    // Leaves and lands at the speed of the floor.
    const v = (-STRIDE * (1 - DOWN)) / (2 * reach);
    const h = 3 * k * k - 2 * k ** 3;
    z = reach * (2 * h - 1) + 2 * reach * v * (k ** 3 - 2 * k * k + k + (k ** 3 - k * k));
    up = 0.055 * Math.sin(Math.PI * k) ** 1.2;
    pitch = mix(0.62, -0.26, ease(k, 0, 0.75));
  }
  // It turns over its toes or its heel, so the ankle goes up with it.
  const lever = pitch > 0 ? 0.155 : 0.09;
  return {
    at: V(x, SOLE * Math.cos(pitch) + up + lever * Math.sin(Math.abs(pitch)), z),
    pitch,
    down,
  };
}

/** Sets a leg so its ankle is at a place under him and its foot points `yaw` out. */
function plant(b: Dressed, i: number, at: THREE.Vector3, yaw: number, pitch: number) {
  const leg = b.legs[i];
  const side = i ? -1 : 1;
  const into = b.hips.matrix.clone().invert();
  const from = V(side * HIP_JOINT[0], HIP_JOINT[1], 0);
  const to = at.clone().applyMatrix4(into);
  const pole = V(Math.sin(yaw * 0.7), 0, Math.cos(yaw * 0.7)).transformDirection(into);
  const knee = bend(from, to, LEG[0], LEG[1], pole);
  const y = from.clone().sub(knee).normalize();
  const z = pole.addScaledVector(y, -pole.dot(y)).normalize();
  const x = V(0, 0, 0).crossVectors(y, z);
  leg.group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  const shin = to.clone().sub(knee).normalize();
  leg.low.rotation.set(Math.atan2(-shin.dot(z), -shin.dot(y)), 0, 0);
  const foot = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
  leg.tip.quaternion
    .copy(b.hips.quaternion)
    .multiply(leg.group.quaternion)
    .multiply(leg.low.quaternion)
    .invert()
    .multiply(foot);
  return knee.clone().sub(from);
}

/** What swings behind what carries it: a weight on a spring. */
class Loose {
  at = 0;
  private v = 0;
  constructor(
    private stiff: number,
    private stop: number,
  ) {}
  to(goal: number, dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.012));
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      this.v += ((goal - this.at) * this.stiff - this.v * this.stop) * h;
      this.at += this.v * h;
    }
    return this.at;
  }
}

/** Moves him: `round` how many rounds of both feet he has walked, `w` 0 stands and 1 walks. */
export function gait(b: Dressed, skirts: [THREE.Group, THREE.Group], flap: THREE.Object3D) {
  const back = [new Loose(70, 7), new Loose(70, 7)];
  const out = [new Loose(60, 7), new Loose(60, 7)];
  const swing = [new Loose(60, 9), new Loose(60, 9)];
  const TAU = Math.PI * 2;
  return (t: number, round: number, w: number, dt: number, look = 0) => {
    const stay = 1 - w;
    const a = round * TAU;
    const slow = Math.sin(t * 0.55);
    const breath = Math.sin(t * 1.35);
    // Over the foot that carries him; his left one carries him when he stands.
    const over = Math.cos(a - DOWN * Math.PI);
    b.hips.position.x = 0.032 * w * over + stay * (0.062 + 0.008 * slow);
    b.hips.position.z = stay * -0.012;
    b.hips.rotation.set(
      0.03 * w,
      -0.13 * w * Math.cos(a) + stay * -0.16,
      0.05 * w * over + stay * (0.075 + 0.012 * slow),
      'YXZ',
    );
    const feet = ([1, -1] as const).map((side, i) => {
      const s = step(round + i * 0.5, side);
      const still = i ? V(-0.2, SOLE, 0.17) : V(0.125, SOLE, -0.035);
      const at = still.lerp(s.at, w);
      return { at, pitch: s.pitch * w, yaw: side * mix(i ? 0.5 : 0.2, 0.14, w) };
    });
    // As high as the straighter leg lets him.
    let high = 9;
    for (const [i, f] of feet.entries()) {
      const s = i ? -1 : 1;
      const x = b.hips.position.x + s * HIP_JOINT[0];
      const r = (LEG[0] + LEG[1]) * mix(0.997, 0.992, w);
      const flat = (x - f.at.x) ** 2 + (f.at.z - b.hips.position.z) ** 2;
      high = Math.min(
        high,
        f.at.y +
          Math.sqrt(r * r - flat) -
          HIP_JOINT[1] -
          s * HIP_JOINT[0] * Math.sin(b.hips.rotation.z),
      );
    }
    b.hips.position.y = high - 0.004;
    b.hips.updateMatrix();
    const knees = feet.map((f, i) => plant(b, i, f.at, f.yaw, f.pitch));

    b.chest.rotation.set(
      0.035 * w + stay * (-0.045 + 0.012 * breath),
      0.3 * w * Math.cos(a) + stay * (0.1 + 0.02 * slow),
      -0.085 * w * over + stay * (-0.12 - 0.012 * slow),
      'YXZ',
    );
    b.head.rotation.set(
      0.03 * w + stay * (0.09 - 0.01 * breath),
      -0.17 * w * Math.cos(a) + look + stay * 0.05,
      0.035 * w * over + stay * 0.1,
      'YXZ',
    );
    // His arms hang; the free one swings, the one with the blade hardly does.
    const lag = a - 0.35;
    b.arms.forEach((arm, i) => {
      const s = i ? -1 : 1;
      const free = i ? 0.13 : 0.4;
      const go = swing[i].to(w * free * s * Math.cos(lag), dt);
      arm.group.rotation.set(
        go + stay * (i ? -0.12 : 0.06) - (i ? 0.1 * w : 0) + 0.05 * w - b.chest.rotation.x,
        i ? 0.2 : -0.1,
        s * (i ? 0.42 : 0.27) - b.chest.rotation.z * 0.7 * stay,
        'XYZ',
      );
      arm.low.rotation.set(-0.3 - 0.12 * w - (i ? 0 : 0.35 * Math.max(0, -go)), 0, s * -0.12);
      arm.tip.rotation.set(0.08, 0, s * -0.1);
    });
    flap.rotation.x = -Math.max(0, ...knees.map((k) => Math.atan2(k.z, -k.y))) * 0.8;
    // A knee that comes forward pushes its skirt; the rest of it follows late.
    skirts.forEach((skirt, i) => {
      const k = knees[i];
      const ahead = Math.atan2(k.z, -k.y);
      const push = back[i].to(-0.62 * Math.max(-0.35, ahead) * w - 0.1 * stay * i, dt);
      const s = i ? -1 : 1;
      const side = out[i].to(s * 0.05 * w - 0.35 * b.hips.rotation.z - 0.02 * w * over, dt);
      const lean = b.chest.rotation;
      const { x, y, z } = skirt.position;
      skirt.matrixAutoUpdate = false;
      // It leans from the waist and hangs straight down, however he holds himself.
      const [dx, dz] = [side + lean.z * 0.6 + 0.012 * Math.sin(t * 0.9 + i), push + lean.x * 0.6];
      skirt.matrix.set(1, -dx, 0, x, 0, 1, 0, y, 0, dz, 1, z, 0, 0, 0, 1);
      skirt.matrixWorldNeedsUpdate = true;
    });
  };
}
