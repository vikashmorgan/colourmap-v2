/**
 * Feet that meet the ground (docs/specs/drive-mothership.md, "Feet on the ground"), for anybody with
 * two legs that hang from the hips and bend at the knee: the Rebels, and whoever else is built so.
 *
 *     const feet = new Walker({ leg: 1.1, wide: 0.15 }, { floor, sand, tracks, dust }, { sway: 1 });
 *     // every frame, once `group` stands where it should:
 *     feet.go(group, dt);
 *     view.update(t, 0, feet);
 *     // or on your own rig, in this order:
 *     const { arms } = feet.carry({ hips, chest, head }, t); // you turn the arms by these
 *     feet.plant({ hips, legs, bones, sole });
 *
 * The third thing it takes is somebody's own way of walking (Manner): how much the hips and the
 * shoulders sway against each other, how loose the arms are, how far they lean, and `late`, which
 * should differ within a group. sway 0 is stiff, 1 is easy, 1.4 is a swagger.
 *
 * lib/art/footfall.ts says where the feet are, lib/art/carriage.ts how the body goes over them; this bends the legs to them, presses them a little
 * into sand, and leaves the prints and the dust.
 */

import * as THREE from 'three';
import type { Mark, Tracks } from '@/components/ride/tracks';
import type { Dust } from '@/components/space/rally-fx';
import { type Carriage, carriage, type Manner } from '@/lib/art/carriage';
import { Footfall, type Footstep } from '@/lib/art/footfall';

/** What it walks on, and what it leaves there. */
export interface Ground {
  floor: (x: number, z: number) => number;
  /** The drawn sand's height, null on rock. Without it the ground is hard. */
  sand?: (x: number, z: number) => number | null;
  tracks?: Tracks;
  dust?: Dust;
}

export interface Build {
  /** Hip to ankle, and from the middle to each foot (m, in the world). */
  leg: number;
  wide: number;
  /** Ankle to the ball of the foot, and to the back of the heel (m). */
  ball?: number;
  heel?: number;
  /** The print it leaves. */
  mark?: Mark;
}

/** A leg hung from the hips along −y: `low` bends at the knee, `tip` turns at the ankle. */
export interface Leg {
  group: THREE.Object3D;
  low: THREE.Object3D;
  tip: THREE.Object3D;
}

export interface Body {
  hips: THREE.Object3D;
  /** Left (+x), then right. */
  legs: [Leg, Leg];
  /** Hip to knee and knee to ankle, and how high the ankle is over the sole, before any scaling. */
  bones: readonly [number, number];
  sole: number;
}

/** How deep a foot goes into sand (m), for a leg of 1 m. */
export const SINK = 0.042;
/** A leg is never quite straight. */
const REACH = 0.985;
/** How much lower the hips go in a run, and more in a sprint (of the leg's length). */
const SOFT = { run: 0.075, sprint: 0.015 };
const UP = new THREE.Vector3(0, 1, 0);
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export class Walker {
  readonly steps: Footfall;
  private hipsAt: number | null = null;
  private dt = 0;
  /** Which leg has the weight as it stands: 1 the left, −1 the right. */
  private on = 0;
  private soft: [boolean, boolean] = [false, false];

  constructor(
    private build: Build,
    private ground: Ground,
    private manner: Partial<Manner> = {},
  ) {
    this.steps = new Footfall(build.leg, build.wide);
  }

  /** The height you see: the sand as it is drawn, or the floor. */
  private top = (x: number, z: number) => this.ground.sand?.(x, z) ?? this.ground.floor(x, z);

  /** Takes the feet along to where the group is now; call it once a frame, before plant(). */
  go(group: THREE.Object3D, dt: number): Footstep[] {
    const { x, z } = group.position;
    this.dt = dt;
    const steps = this.steps.go(x, z, group.rotation.y, dt, this.top);
    for (const s of steps) this.leave(s);
    return steps;
  }

  /** Off its feet, in a roll: they are simply under it, wherever it is. */
  rest(group: THREE.Object3D) {
    const { x, z } = group.position;
    this.steps.stand(x, z, group.rotation.y, this.top);
    this.hipsAt = null;
  }

  private leave({ kind, foot, at, yaw }: Footstep) {
    const [x, y, z] = at;
    const soft = !!this.ground.sand && this.ground.sand(x, z) !== null;
    if (kind === 'land') this.soft[foot] = soft;
    if (!soft) return;
    const { leg, ball = leg * 0.11, mark = 'sole' } = this.build;
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    if (kind === 'land') {
      const mid = ball * 0.45;
      this.ground.tracks?.press(mark, x + s * mid, z + c * mid, yaw, foot === 0);
    }
    const { dust } = this.ground;
    if (!dust) return;
    // It breathes out round the sole as it lands, and is flicked back as it leaves.
    const pace = this.steps.pace;
    // Fewer where the puffs are few, on a phone.
    const n = (kind === 'land' ? 4 : 2) + (dust.size < 200 ? -1 : 1);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const [ox, oz] = [Math.sin(a), Math.cos(a)];
      const back = kind === 'lift' ? -0.9 * pace : 0.15;
      const out = kind === 'lift' ? 0.18 : 0.45;
      dust.puff(
        new THREE.Vector3(
          x + ox * 0.09 * leg + s * ball * 0.5,
          y + 0.05,
          z + oz * 0.09 * leg + c * ball * 0.5,
        ),
        new THREE.Vector3(
          ox * out + s * back + 0.9,
          0.05 + 0.25 * Math.random(),
          oz * out + c * back - 0.3,
        ),
        leg * (0.3 + 0.25 * Math.random()) * (0.5 + 0.5 * pace),
        0.7 + 0.6 * Math.random(),
      );
    }
  }

  /** Where an ankle is in the world, and how its foot is turned. */
  private ankle(i: 0 | 1, tall: number) {
    const foot = this.steps.feet[i];
    const { leg, ball = leg * 0.11, heel = leg * 0.07 } = this.build;
    const turn = new THREE.Quaternion()
      .setFromUnitVectors(UP, new THREE.Vector3(...foot.up).normalize())
      .multiply(new THREE.Quaternion().setFromAxisAngle(UP, foot.yaw));
    // It rolls over its heel or its ball, whichever is on the ground.
    const pivot = new THREE.Vector3(0, 0, foot.pitch > 0 ? ball : -heel);
    const roll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), foot.pitch);
    const at = new THREE.Vector3(0, tall, 0).sub(pivot).applyQuaternion(roll).add(pivot);
    at.applyQuaternion(turn);
    at.x += foot.at[0];
    at.y += foot.at[1] - (this.soft[i] ? SINK * leg * foot.press : 0);
    at.z += foot.at[2];
    return { at, turn: turn.multiply(roll) };
  }

  /** Sways the body over the feet, before plant(); gives back how the arms hang. */
  carry(b: { hips: THREE.Object3D; chest: THREE.Object3D; head: THREE.Object3D }, t: number) {
    const { beat, pace, loose } = this.steps;
    const on = loose === null ? 0 : loose === 1 ? 1 : -1;
    this.on += (on - this.on) * (1 - Math.exp(-this.dt * 3.5));
    const c: Carriage = carriage(beat, pace, t, this.on, this.manner, this.steps);
    const root = b.hips.parent as THREE.Object3D;
    root.updateWorldMatrix(true, false);
    b.hips.position.x = (c.shift * this.build.leg) / root.getWorldScale(new THREE.Vector3()).x;
    b.hips.rotation.set(...c.hips);
    b.chest.rotation.set(...c.chest);
    b.head.rotation.set(...c.head);
    return c;
  }

  /** Bends the legs so the feet are where they stand, and lets the hips down as far as that needs. */
  plant({ hips, legs, bones: [l0, l1], sole }: Body) {
    const root = hips.parent as THREE.Object3D;
    root.updateWorldMatrix(true, false);
    const scale = root.getWorldScale(new THREE.Vector3()).y;
    const goal = ([0, 1] as const).map((i) => {
      const { at, turn } = this.ankle(i, sole * scale);
      return { at: root.worldToLocal(at), turn };
    });
    const long = (l0 + l1) * REACH;
    // As high as the legs that are down allow, a little under standing straight.
    let high = sole + long * 0.985 - legs[0].group.position.y;
    const joint = new THREE.Vector3();
    legs.forEach((leg, i) => {
      if (!this.steps.feet[i].down) return;
      const { at } = goal[i];
      // The joint, wherever the tilt of the hips takes it.
      joint.copy(leg.group.position).applyQuaternion(hips.quaternion);
      const [dx, dz] = [at.x - hips.position.x - joint.x, at.z - hips.position.z - joint.z];
      const y = at.y + Math.sqrt(Math.max(0.2 * long * long, long * long - dx * dx - dz * dz));
      high = Math.min(high, y - joint.y);
    });
    // Running, the knees stay soft and the body goes by its own bounce, off the ground and down again.
    const { run, sprint, rise } = this.steps;
    const soft = long * (0.985 - SOFT.run * run - SOFT.sprint * sprint);
    const flown = sole + soft - legs[0].group.position.y + rise / scale;
    high += (flown - high) * run;
    if (this.hipsAt === null) this.hipsAt = high;
    this.hipsAt += (high - this.hipsAt) * (1 - Math.exp(-this.dt * (13 + 50 * run)));
    hips.position.y = this.hipsAt;

    hips.updateMatrix();
    const inHips = hips.matrix.clone().invert();
    legs.forEach((leg, i) => {
      const d = goal[i].at.applyMatrix4(inHips).sub(leg.group.position);
      const far = clamp(d.length(), Math.abs(l0 - l1) + 0.1 * l0, (l0 + l1) * 0.9995);
      // Sideways first, then the bend, in the leg's own plane, with the knee to the front.
      const lean = Math.atan2(d.x, -d.y);
      const swing = Math.atan2(-d.z, Math.hypot(d.x, d.y));
      const at = Math.acos(clamp((l0 * l0 + far * far - l1 * l1) / (2 * l0 * far), -1, 1));
      const knee = Math.acos(clamp((l0 * l0 + l1 * l1 - far * far) / (2 * l0 * l1), -1, 1));
      leg.group.rotation.set(swing - at, 0, lean, 'ZXY');
      leg.low.rotation.set(Math.PI - knee, 0, 0);
      leg.group.updateMatrix();
      const shin = leg.low.getWorldQuaternion(new THREE.Quaternion());
      leg.tip.quaternion.copy(shin.invert().multiply(goal[i].turn));
    });
  }
}
