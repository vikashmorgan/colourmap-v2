/**
 * A small robot, whole, and how a pose becomes its body (docs/specs/drive-small-robots.md).
 *
 *   const r = smallRobot(build, env, fine);
 *   scene.add(r.group);                                  // its feet at 0, 0, 0, facing +z
 *   r.show({ phase, speed, go, t }, (x, z) => height);   // height: the floor there, against its own
 */

import * as THREE from 'three';
import { letGo } from '@/components/dali/solids';
import { join } from '@/components/pirates/paint';
import { hang, type Site } from '@/components/robots/kit';
import { BONES, bend, gaitOf, onBody, type P3, type Pose, poseOf } from '@/lib/art/small-gaits';
import type { SmallBuild } from '@/lib/art/small-robots';
import { SMALL_BODY } from './bodies';
import { SMALL_HAT } from './hats';
import { SMALL_HEAD } from './heads';
import { SMALL_ARM, SMALL_FOOT, SMALL_LEG, smallHand } from './limbs';
import { SMALL_PACK, straps } from './packs';
import { smallSite } from './paint';
import { V } from './shapes';

/** How it moves right now: the same as poseOf in lib/art/small-gaits.ts. */
export type Moving = Parameters<typeof poseOf>[1];

export interface SmallView {
  group: THREE.Group;
  /** Where its lamp is, if it wears one. */
  lamp: THREE.Object3D | null;
  pose: Pose;
  /** Its pieces by themselves, for a picture of one: arms and legs are the upper, the lower, the end. */
  pieces: { head: THREE.Group; body: THREE.Group; arms: THREE.Group[][]; legs: THREE.Group[][] };
  /** `hold`: where its hands are when they are full, left and right, whatever its walk does with them. */
  show(m: Moving, floor?: (x: number, z: number) => number, hold?: [P3, P3]): void;
  dispose(): void;
}

interface Limb {
  upper: THREE.Group;
  lower: THREE.Group;
  tip: THREE.Group;
  long: readonly [number, number];
}

const [x, y, z] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
const turn = new THREE.Matrix4();
/** Lays a bone from a to b, its +y to where `pole` is. */
function lay(o: THREE.Object3D, a: P3, b: P3, pole: P3) {
  z.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  y.set(...pole);
  y.addScaledVector(z, -y.dot(z));
  if (y.lengthSq() < 1e-8) y.set(1, 0, 0);
  y.normalize();
  x.crossVectors(y, z);
  o.position.set(...a);
  o.quaternion.setFromRotationMatrix(turn.makeBasis(x, y, z));
}

const flat = new THREE.Quaternion();
const free = new THREE.Quaternion();
const euler = new THREE.Euler();

export function smallRobot(b: SmallBuild, env: THREE.Texture | null, fine = true): SmallView {
  const gait = gaitOf(b.walk);
  const site = smallSite(b, env, fine);
  const group = new THREE.Group();
  const part = (make: (s: Site) => void) => {
    const g = new THREE.Group();
    make({ ...site, g });
    group.add(g);
    return g;
  };

  let sway: ((t: number, go: number) => void) | undefined;
  const body = part((s) => {
    const trunk = SMALL_BODY[b.body](s);
    if (b.pack === 'none') return;
    straps(s, trunk);
    sway = SMALL_PACK[b.pack]({ ...s, g: hang(s.g, V(0, 0, -trunk.back)) }).sway;
  });
  body.rotation.order = 'YXZ';

  let lamp: THREE.Object3D | null = null;
  let flicker: ((t: number) => void) | undefined;
  const head = part((s) => {
    const crown = SMALL_HEAD[b.head]({ ...s, covered: b.hat !== 'none' });
    if (b.hat === 'none') return;
    const worn = SMALL_HAT[b.hat](s, crown);
    lamp = worn.lamp ?? null;
    flicker = worn.flicker;
  });
  head.position.set(...BONES.neck);
  head.rotation.order = 'YXZ';

  const limb = (
    [upper, lower]: [
      (s: Site, l: number, k: number) => void,
      (s: Site, l: number, k: number) => void,
    ],
    tip: (s: Site, side: number) => void,
    long: readonly [number, number],
    i: number,
  ): Limb => {
    const side = i ? -1 : 1;
    return {
      upper: part((s) => upper(s, long[0], side)),
      lower: part((s) => lower(s, long[1], side)),
      tip: part((s) => tip(s, side)),
      long,
    };
  };
  const arms = [0, 1].map((i) => limb(SMALL_ARM[b.arms], smallHand, BONES.arm, i));
  const legs = [0, 1].map((i) =>
    limb(SMALL_LEG[b.legs], (s) => SMALL_FOOT[b.feet](s), BONES.leg, i),
  );
  for (const g of [...group.children]) {
    // What hangs is joined by itself first, so that it still swings.
    const swinging: THREE.Group[] = [];
    g.traverse((o) => {
      if (o.userData.moving && o instanceof THREE.Group) swinging.push(o);
    });
    for (const o of swinging) join(o);
    join(g as THREE.Group);
  }
  // Only now: joining takes a part as it stands by itself.
  body.add(head);

  const set = (l: Limb, from: P3, to: P3, pole: P3) => {
    const { joint, end } = bend(from, to, l.long, pole);
    lay(l.upper, from, joint, pole);
    lay(l.lower, joint, end, pole);
    l.tip.position.set(...end);
  };

  const view: SmallView = {
    group,
    lamp,
    pieces: {
      head,
      body,
      arms: arms.map((l) => [l.upper, l.lower, l.tip]),
      legs: legs.map((l) => [l.upper, l.lower, l.tip]),
    },
    pose: poseOf(gait, { phase: 0, speed: 0, go: 0, t: 0 }),
    show(m, floor, hold) {
      const moved = poseOf(gait, m);
      const full = hold?.map((p) => ({ p, tilt: 0, down: 0 })) as Pose['hands'] | undefined;
      const pose = full ? { ...moved, hands: full } : moved;
      view.pose = pose;
      const at = ([px, py, pz]: P3): P3 => [px, py + (floor?.(px, pz) ?? 0), pz];
      // On a slope the body goes with the middle of its feet and hands.
      const hips: P3 = [...pose.hips];
      if (floor) hips[1] += (floor(0, 0.12) + floor(0, -0.12)) / 2;
      const b3 = { ...pose, hips };
      body.position.set(...hips);
      body.rotation.set(pose.pitch, pose.yaw, pose.roll);
      head.rotation.set(pose.nod, pose.look, pose.cock);
      legs.forEach((l, i) => {
        const s = i ? -1 : 1;
        const foot = pose.feet[i];
        // Knees go forward, and out when it is low down.
        const out = gait.hands ? 0.9 : 0.12;
        set(l, onBody(b3, [s * BONES.hip[0], BONES.hip[1], 0]), at(foot.p), [
          s * out,
          gait.hands ? 0.5 : 0.1,
          1,
        ]);
        l.tip.rotation.set(foot.tilt, s * (gait.hands ? 0.45 : 0.14), 0, 'YXZ');
      });
      arms.forEach((l, i) => {
        const s = i ? -1 : 1;
        const hand = pose.hands[i];
        // Elbows go back; crawling, up and out, as on a spider.
        const crawl = hand.down;
        set(
          l,
          onBody(b3, [s * BONES.shoulder[0], BONES.shoulder[1], 0]),
          hold ? hand.p : at(hand.p),
          [s * (0.35 + 0.9 * crawl), 0.7 * crawl, -1 + 0.6 * crawl],
        );
        flat.setFromEuler(euler.set(hand.tilt, -s * 0.1, 0, 'YXZ'));
        // In the air it goes on where the forearm points.
        free.copy(l.lower.quaternion);
        l.tip.quaternion.copy(free).slerp(flat, gait.hands ? Math.max(0.7, crawl) : crawl);
      });
      sway?.(m.t + (m.seed ?? 0), m.go);
      flicker?.(m.t);
    },
    dispose: () => letGo(group),
  };
  view.show({ phase: 0, speed: 0, go: 0, t: 0 });
  return view;
}
