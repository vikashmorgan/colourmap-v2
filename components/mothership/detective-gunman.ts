/**
 * The robot detective with his gun (docs/specs/drive-mothership.md, "His gun and cover"): he
 * stands, crouches, hides with his back against a wall or a low rock, comes out to shoot, loads,
 * flinches and is switched off. `lib/art/cover-poses.ts` says how he holds himself; here he moves
 * from one to the next, his eyes and his barrel go where he aims, and his feet carry him.
 *
 * All of it runs on the `dt` he is given, so time can slow down or stand still around him.
 */

import * as THREE from 'three';
import type { Punch } from '@/lib/art/combat';
import {
  type CoverPose,
  type CoverSide,
  type CoverStance,
  coverPose,
  FALLEN,
  mixPose,
  punchPose,
} from '@/lib/art/cover-poses';
import { ANKLE, footAt, paceAt } from '@/lib/art/detective-walk';
import { CHAMBERS, type DetectiveGun, detectiveGun } from './detective-gun';
import { type Bent, CLOSED, DetectivePuppet, type Puppet, turnTo } from './detective-puppet';
import { bend } from './lantern-suit';

export interface GunmanState {
  stance: CoverStance;
  /** The edge he leans round, or looks toward while he hides. */
  side: CoverSide;
  /** 0 hidden (or the gun low), 1 out and aiming. */
  out: number;
  /** Where he aims, in the world: yaw 0 is +z, + toward +x; pitch + is up. */
  aim: { yaw: number; pitch: number };
  /** How he goes: to his right and ahead, from the way his group faces (m/s, his own metres). */
  move?: [right: number, ahead: number];
  /** The punch that flies, and how far it is out (lib/art/combat.ts, armOut). */
  punch?: { id: Punch['id']; out: number } | null;
}

export const PARTS = ['head', 'chest', 'armL', 'armR', 'legL', 'legR', 'gun'] as const;
export type PartId = (typeof PARTS)[number];

/** How long the gun kicks, a hit shakes him, loading takes, and going down does (s). */
export const TIMES = { kick: 0.28, hit: 0.55, reload: 1.7, fall: 1.1, rise: 1.3 } as const;
/** Where his spine bends over the hips (m). */
const WAIST = 0.14;

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const angles = (x: number, y: number, z: number) =>
  new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
/** A gun or a hand turned to point its +z that way. */
const toward = (yaw: number, pitch: number) => angles(-pitch, yaw, 0);

export class Gunman {
  readonly group = new THREE.Group();
  /** The gun in his hand. */
  gun: DetectiveGun;
  /** Shots fired since he last loaded. */
  spent = 0;
  private pose: CoverPose | null = null;
  private out = 0;
  private peek = 0;
  /** How much room there is behind him for his coat. */
  private room = 1;
  private t = 0;
  /** The works in his head run on their own clock: it stops when he does. */
  private clock = 0;
  private phase = 0;
  private going = v();
  /** How much he strikes, rather than walks or aims (0..1). */
  private fists = 0;
  private fired = 0;
  private since = { kick: 9, hit: 9, reload: 9 };
  private from = v(0, 0, 1);
  private down = 0;
  private falling = false;
  private hips = new THREE.Group();
  private chest = new THREE.Group();
  private head = new THREE.Group();
  private at: Record<PartId, THREE.Vector3> = {
    head: v(),
    chest: v(),
    armL: v(),
    armR: v(),
    legL: v(),
    legR: v(),
    gun: v(),
  };

  /** `puppet`: whose body it is, when it is not the detective's. */
  constructor(
    env: THREE.Texture | null = null,
    readonly puppet: Puppet = new DetectivePuppet(env),
  ) {
    this.gun = puppet.gun ?? detectiveGun(env);
    this.group.name = 'detective-gunman';
    this.group.add(this.puppet.rig.root, this.gun.group);
  }

  /** Another gun in his hand; the one before is out of sight. */
  hold(gun: DetectiveGun) {
    if (gun === this.gun) return;
    this.gun.group.visible = false;
    this.gun = gun;
    gun.group.visible = true;
    this.group.add(gun.group);
  }

  /** The gun goes off. */
  shoot() {
    this.since.kick = 0;
    this.since.reload = TIMES.reload;
    this.fired++;
    this.spent++;
  }

  /** Something hit him, from there (in the world). */
  hit(from: THREE.Vector3) {
    this.since.hit = 0;
    this.from.copy(this.group.worldToLocal(from.clone())).setY(0);
    if (this.from.lengthSq() < 1e-6) this.from.set(0, 0, 1);
    this.from.normalize();
  }

  /** He opens the drum, puts in seven new lights and closes it. Takes TIMES.reload. */
  reload() {
    this.since.reload = 0;
    this.spent = 0;
  }

  /** He is switched off, and stays down. */
  fall() {
    this.falling = true;
  }

  rise() {
    this.falling = false;
  }

  get loading() {
    return this.since.reload < TIMES.reload;
  }

  /** Where a shot leaves the gun, and which way, in the world. */
  muzzle(): { at: THREE.Vector3; way: THREE.Vector3 } {
    this.group.updateWorldMatrix(true, true);
    const way = v(0, 0, 1).transformDirection(this.gun.group.matrixWorld);
    return { at: this.gun.tip.getWorldPosition(v()), way };
  }

  /** Between his eyes, in the world: a camera goes over his shoulder from here. */
  eye(): THREE.Vector3 {
    this.group.updateWorldMatrix(true, false);
    return this.at.head.clone().applyMatrix4(this.group.matrixWorld);
  }

  /** What there is of him to hit, in the world. */
  parts(): Record<PartId, THREE.Vector3> {
    this.group.updateWorldMatrix(true, false);
    const to = (id: PartId) => this.at[id].clone().applyMatrix4(this.group.matrixWorld);
    return Object.fromEntries(PARTS.map((id) => [id, to(id)])) as Record<PartId, THREE.Vector3>;
  }

  update(dt: number, s: GunmanState) {
    this.t += dt;
    for (const k of ['kick', 'hit', 'reload'] as const) this.since[k] += dt;
    const step = dt / (this.falling ? TIMES.fall : TIMES.rise);
    this.down = clamp(this.down + (this.falling ? step : -step));
    this.clock += dt * (1 - ease(0.2, 1, this.down));
    const soon = (rate: number) => (this.pose ? 1 - Math.exp(-rate * dt) : 1);
    // He never comes out while he loads.
    this.out += ((this.loading ? 0 : clamp(s.out)) - this.out) * soon(15);
    this.peek += (s.side - this.peek) * soon(8);
    const want = s.punch
      ? punchPose(s.punch.id, s.punch.out)
      : coverPose(s.stance, s.side, this.out, this.peek);
    this.fists += ((s.punch ? 1 : 0) - this.fists) * soon(s.punch ? 40 : 12);
    this.pose = this.pose ? mixPose(this.pose, want, soon(s.punch ? 42 : 17)) : want;
    const hides = s.stance === 'low' || s.stance === 'wall';
    this.room += ((hides ? this.out : 1) - this.room) * soon(12);
    let p = mixPose(this.pose, this.pose, 0);
    this.breathe(p);
    this.carry(p, s.move ?? [0, 0], dt, soon(10));
    this.flinch(p);
    if (this.down > 0) p = mixPose(p, FALLEN, ease(0, 1, this.down));
    this.place(p, s.aim, dt);
  }

  private breathe(p: CoverPose) {
    const b = Math.sin(this.t * 1.6) * (1 - this.down);
    p.chest[0] += b * 0.008;
    p.gun[1] += b * 0.004;
    p.free[1] += b * 0.003;
  }

  /** Walking, creeping or sliding along a wall: his feet take turns, and his arms go with them. */
  private carry(p: CoverPose, move: [number, number], dt: number, soon: number) {
    this.going.lerp(v(-move[0], 0, move[1]), soon);
    const speed = this.going.length();
    const w = ease(0.05, 0.5, speed) * (1 - 0.8 * this.fists);
    if (w <= 0) return;
    const pace = paceAt(speed);
    this.phase = (this.phase + (dt * speed) / pace.stride) % 1;
    const way = this.going.clone().divideScalar(speed);
    const P = this.phase * Math.PI * 2;
    // On his own feet he goes heel and toe; sideways his boots stay flat.
    const straight = Math.max(0, way.z) ** 2;
    p.feet.forEach((f, i) => {
      const s = i === 0 ? 1 : -1;
      const { forward, up, tip } = footAt((this.phase + (i === 0 ? 0.5 : 0)) % 1, pace);
      const side = 1 - Math.abs(way.x) * 0.3;
      const to = v(p.hips[0] + s * 0.1, 0, p.hips[2]).addScaledVector(way, forward * side);
      f.at = [
        THREE.MathUtils.lerp(f.at[0], to.x, w),
        THREE.MathUtils.lerp(f.at[1], up, w),
        THREE.MathUtils.lerp(f.at[2], to.z, w),
      ];
      f.tip = THREE.MathUtils.lerp(f.tip, tip * straight, w);
      f.turn = THREE.MathUtils.lerp(f.turn, p.face + s * 0.12, w);
    });
    p.hips[1] -= w * (0.02 + 0.016 * Math.cos(P * 2 - 0.35) + pace.run * 0.03);
    p.pelvis[1] += 0.09 * w * Math.cos(P) * way.z;
    p.chest[1] -= 0.08 * w * Math.cos(P) * way.z;
    p.chest[0] += w * (0.04 + 0.14 * pace.run) * way.z * (1 - this.out);
    const loose = w * (1 - this.out) * (1 - p.both) * way.z;
    p.free[2] -= loose * (0.06 + 0.2 * Math.cos(P));
    p.free[1] += loose * (0.12 + 0.05 * Math.cos(P)) * (0.4 + pace.run);
    p.gun[2] += loose * 0.07 * Math.cos(P);
  }

  /** A hit turns him away from where it came from, and he is back on it at once. */
  private flinch(p: CoverPose) {
    const k = this.since.hit / TIMES.hit;
    if (k >= 1) return;
    const hurt = Math.sin(Math.PI * Math.min(1, k * 1.6 + 0.25)) * (1 - k);
    const from = this.from.clone().applyAxisAngle(v(0, 1, 0), -p.face);
    p.chest[0] -= from.z * 0.5 * hurt;
    p.chest[1] -= (from.x >= 0 ? 1 : -1) * 0.45 * hurt;
    p.chest[2] += from.x * 0.4 * hurt;
    p.head[0] += 0.45 * hurt;
    p.head[2] += from.x * 0.4 * hurt;
    p.hips[1] -= 0.05 * hurt;
    p.gun[1] -= 0.08 * hurt;
    p.aim *= 1 - 0.7 * hurt;
  }

  /** How far the drum is open, and where the left hand is on its way round (0 none .. 1). */
  private load() {
    const k = clamp(this.since.reload / TIMES.reload);
    const on = k < 1 ? ease(0, 0.12, k) * (1 - ease(0.88, 1, k)) : 0;
    return {
      on,
      open: k < 1 ? ease(0.1, 0.2, k) * (1 - ease(0.8, 0.87, k)) : 0,
      // To the belt for the lights, up to the drum, and a flick to close it.
      belt: k < 1 ? ease(0.18, 0.36, k) * (1 - ease(0.44, 0.6, k)) : 0,
    };
  }

  private place(p: CoverPose, aim: GunmanState['aim'], dt: number) {
    const { build } = this.puppet;
    const turned = this.group.getWorldQuaternion(new THREE.Quaternion()).invert();
    const body = angles(0, p.face, 0);
    const back = body.clone().invert();
    // Where he aims, from the way his body faces.
    const line = v(0, 0, 1).applyQuaternion(toward(aim.yaw, aim.pitch)).applyQuaternion(turned);
    const seen = line.clone().applyQuaternion(back);
    const yaw = Math.atan2(seen.x, seen.z) * p.aim;
    const pitch = Math.asin(clamp(seen.y, -1, 1)) * p.aim;
    const kick = clamp(1 - this.since.kick / TIMES.kick) ** 1.6;

    const { hips, chest, head } = this;
    hips.position.set(...p.hips);
    hips.quaternion.copy(body).multiply(angles(p.pelvis[0], p.pelvis[1] + yaw * 0.2, p.pelvis[2]));
    chest.quaternion
      .copy(body)
      .multiply(
        angles(p.chest[0] - pitch * 0.4 - kick * 0.09, p.chest[1] + yaw * 0.75, p.chest[2]),
      );
    chest.position
      .set(0, WAIST, 0)
      .applyQuaternion(hips.quaternion)
      .add(hips.position)
      .sub(v(0, WAIST, 0).applyQuaternion(chest.quaternion));
    for (const o of [hips, chest]) o.updateMatrix();
    const look = body.clone().multiply(toward(yaw, pitch));
    look.multiply(angles(p.head[0], p.head[1], p.head[2]));
    head.quaternion
      .copy(angles(p.head[0], p.head[1], p.head[2]))
      .slerp(chest.quaternion.clone().invert().multiply(look), p.aim);

    const eyes = v(0, build.eyes, 0.05).applyMatrix4(chest.matrix);
    const from = (at: readonly number[]) =>
      v(at[0], at[1], at[2]).applyQuaternion(body).add(hips.position);

    // The gun: where the pose has it, or up on the line of his eyes.
    const load = this.load();
    const held = from(p.gun);
    const barrel = body.clone().multiply(toward(p.barrel[0], p.barrel[1]));
    const sight = body.clone().multiply(toward(yaw, pitch));
    const raised = v(-0.015, -0.125, 0.47).applyQuaternion(sight).add(eyes);
    const gunAt = held.lerp(raised, p.aim);
    const gunTo = barrel.slerp(sight, p.aim);
    if (load.on > 0) {
      const chestAt = v(-0.05, 0.3, 0.33).applyQuaternion(body).add(hips.position);
      gunAt.lerp(chestAt, load.on);
      gunTo.slerp(body.clone().multiply(toward(0.75, 0.5)), load.on);
    }
    if (kick > 0) {
      gunAt.add(v(0, 0.03 * kick, -0.07 * kick).applyQuaternion(gunTo));
      gunTo.multiply(angles(-0.42 * kick, 0, 0));
    }
    const shoulders = [1, -1].map((s) =>
      v(s * build.shoulder[0], build.shoulder[1], 0).applyMatrix4(chest.matrix),
    );
    const arms: Bent[] = [];
    const arm = (i: number, palm: THREE.Vector3, wrist: THREE.Vector3) => {
      const s = i === 0 ? 1 : -1;
      const to = wrist.clone();
      const pole = v(s * 0.75, -1, -0.35).applyQuaternion(body);
      const elbow = bend(shoulders[i], to, build.arm[0], build.arm[1], pole);
      arms[i] = { from: shoulders[i], mid: elbow, to, pole };
      return palm.add(to).sub(wrist);
    };
    // The grip runs up through his fist, the barrel goes on from his wrist.
    const right = turnTo(
      v(0.22, 0.1, 0.96),
      v(0, -1, 0),
      v(0, 1, 0).applyQuaternion(gunTo),
      v(0, 0, 1).applyQuaternion(gunTo),
    );
    arm(1, gunAt, this.puppet.hand(1, gunAt, right));
    this.gun.group.position.copy(gunAt);
    this.gun.group.quaternion.copy(gunTo);
    this.gun.update(kick, this.fired, load.open);

    // The left hand: loose, or round the other one; or busy with the drum.
    const freeTo = body.clone().multiply(toward(p.reach[0], p.reach[1]));
    const alone = turnTo(
      v(0, -1, 0),
      v(-1, 0, 0),
      v(0, 0, 1).applyQuaternion(freeTo),
      v(-0.7, -0.7, -0.1).applyQuaternion(body),
    );
    const cup = turnTo(
      v(-0.22, 0.1, 0.96),
      v(0, -1, 0),
      v(0.1, 0.95, -0.25).applyQuaternion(gunTo),
      v(-0.72, 0.1, 0.7).applyQuaternion(gunTo),
    );
    const leftAt = from(p.free);
    leftAt.lerp(v(-0.004, -0.022, 0.012).applyQuaternion(gunTo).add(gunAt), p.both);
    const leftTo = alone.slerp(cup, p.both);
    let closed = p.closed;
    if (load.on > 0) {
      const drum = v(0.075, 0.0, 0.05).applyQuaternion(gunTo).add(gunAt);
      const belt = v(0.17, 0.04, 0.12).applyQuaternion(body).add(hips.position);
      leftAt.lerp(drum.lerp(belt, load.belt), load.on);
      const fingers = v(-0.55, 0.35 - 1.1 * load.belt, 0.6).applyQuaternion(body);
      const busy = turnTo(
        v(0, -1, 0),
        v(-1, 0, 0),
        fingers,
        v(-0.6, 0.3, -0.7).applyQuaternion(body),
      );
      leftTo.slerp(busy, load.on);
      closed = THREE.MathUtils.lerp(closed, 0.5, load.on);
    }
    arm(0, leftAt, this.puppet.hand(0, leftAt, leftTo));

    const legs = p.feet.map((f, i): Bent => {
      const s = i === 0 ? 1 : -1;
      const hip = v(s * build.hip[0], build.hip[1], 0).applyMatrix4(hips.matrix);
      const to = v(...f.at);
      // The poses are made for the detective's ankles.
      to.y += build.sole - ANKLE;
      // A foot out in front lifts the knee; one behind puts it to the ground.
      const ahead = to.clone().sub(hip).applyQuaternion(back).z;
      const way = (f.turn + p.face) / 2 + s * p.knees[i];
      const pole = v(Math.sin(way), clamp(ahead * 4 - 0.4, -0.5, 1), Math.cos(way));
      const knee = bend(hip, to, build.leg[0], build.leg[1], pole);
      return { from: hip, mid: knee, to, pole };
    });
    const feet = p.feet.map((f) => angles(f.tip, f.turn, 0));
    this.puppet.pose(
      {
        hips,
        chest,
        head,
        arms: arms as [Bent, Bent],
        legs: legs as [Bent, Bent],
        feet: feet as [THREE.Quaternion, THREE.Quaternion],
        fists: [closed, CLOSED],
        low: p.hips[1],
        room: this.room,
      },
      this.clock,
      dt,
    );
    this.at.head.copy(eyes);
    this.at.chest.set(0, 0.34, 0.05).applyMatrix4(chest.matrix);
    this.at.armL.copy(arms[0].mid);
    this.at.armR.copy(arms[1].mid);
    this.at.legL.copy(legs[0].mid);
    this.at.legR.copy(legs[1].mid);
    this.at.gun.copy(gunAt);
  }

  dispose() {
    this.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return;
      if (o instanceof THREE.Mesh) o.geometry.dispose();
      for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
    });
  }
}

export { CHAMBERS };
