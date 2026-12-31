/**
 * The robot soldiers who march before the Canyon Race (docs/specs/drive-race-parade.md): the robot
 * pack in the army's clothes (army-coats.ts), and how their bones take a pose of the drill
 * (lib/art/space-race-drill.ts).
 */

import * as THREE from 'three';
import { type ArmyWear, stride } from '@/components/mothership/army-coats';
import { bones, type Dressed } from '@/components/mothership/cowboy';
import { ARM, HIP_JOINT, LEG, reach, SOLE } from '@/components/mothership/lantern-suit';
import { layPose } from '@/components/mothership/rebel-pose';
import { type RobotChoice, rebelRobot } from '@/components/mothership/rebel-robot';
import type { Recipe } from '@/components/robots/head';
import type { Tone } from '@/components/robots/kit';
import { hold } from '@/components/space/party-body';
import { kneeDance } from '@/lib/art/knee-dance';
import type { Pose } from '@/lib/art/space-race-drill';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const paint = (plate: string, second: string): Tone => ({
  plate,
  second,
  dark: '#1d1714',
  trim: '#a9743f',
  pad: '#4a3020',
  light: '#ff3a1a',
  painted: true,
});

const wears = (army: ArmyWear, head: Recipe): RobotChoice => ({
  army,
  torso: 'drum',
  head: { neck: 'bellows', ...head },
  hands: 'paint',
  // For the salute.
  flat: true,
  cut: 'army',
  cloth: 'officer',
  star: 'back',
});

/** Asked 2026-12-29: "we can have a few generals on the next rows, you know, so it adds power". */
const GENERAL: ArmyWear = {
  kind: 'parade',
  medals: true,
  dye: { base: '#566c7b', worn: '#a3b3ba', deep: '#25313a' },
};
/** The same dark green for all of the block; only heads and paint are their own. */
const PARADE: ArmyWear = { kind: 'parade' };
export const ARMY_CAST = {
  officer: wears(
    { kind: 'greatcoat' },
    {
      skull: 'crate',
      face: 'lone',
      ears: 'cushion',
      hat: 'peaked',
      tone: paint('#c0892f', '#4a3428'),
    },
  ),
  first: wears(PARADE, {
    skull: 'crate',
    face: 'neonBar',
    ears: 'cushion',
    hat: 'peaked',
    tone: paint('#cfc4ac', '#5e332a'),
  }),
  second: wears(PARADE, {
    skull: 'crate',
    face: 'lone',
    ears: 'cushion',
    hat: 'peaked',
    tone: paint('#cfc4ac', '#5e332a'),
  }),
  third: wears(PARADE, {
    skull: 'crate',
    face: 'pair',
    ears: 'cushion',
    hat: 'peaked',
    tone: paint('#cfc4ac', '#5e332a'),
  }),
  /** Two generals in one uniform: a tall cap, and a hat of fur. */
  general: wears(GENERAL, {
    skull: 'block',
    face: 'glass',
    ears: 'cushion',
    hat: 'peaked',
    tone: paint('#d8c8a4', '#9c3a24'),
  }),
  marshal: wears(GENERAL, {
    skull: 'anvil',
    face: 'straight',
    ears: 'pebble',
    hat: 'ushanka',
    tone: paint('#6d8c78', '#94663f'),
  }),
} satisfies Record<string, RobotChoice>;
/** Whose body each of them has: all of the block wears one and the same, and so do the generals. */
export const BODY_OF = {
  officer: 'officer',
  first: 'first',
  second: 'first',
  third: 'first',
  general: 'general',
  marshal: 'general',
} as const;
export type ArmyName = keyof typeof ARMY_CAST;
export const ARMY_NAMES = Object.keys(ARMY_CAST) as ArmyName[];

/** What a pose moves: a body, or only its bones. */
export type Bones = Pick<Dressed, 'root' | 'hips' | 'chest' | 'head' | 'legs' | 'arms'> & {
  /** The two halves of a coat under the belt. */
  tails: THREE.Group[];
};

export function buildSoldier(name: ArmyName, env: THREE.Texture | null, fine = true): Bones {
  const d = rebelRobot('plain', env, ARMY_CAST[name], fine);
  const tails = d.chest.children.filter((o): o is THREE.Group =>
    o.children.some((c) => c.userData.part?.startsWith('army tail')),
  );
  return { ...d, tails };
}

/** Bones alone, for whoever draws the bodies some other way. */
export function soldierBones(): Bones {
  const b = bones();
  const tails = [new THREE.Group(), new THREE.Group()];
  b.chest.add(...tails);
  // Where rebel-robot.ts puts it.
  b.head.position.set(0, 0.8, 0.018);
  return { ...b, tails };
}

/** Every bone that moves something, always in this order. */
export const jointsOf = (b: Bones): THREE.Object3D[] => [
  b.hips,
  b.chest,
  b.head,
  ...[...b.legs, ...b.arms].flatMap((l) => [l.group, l.low, l.tip]),
  ...b.tails,
];

/** Where the right wrist is at the cap, from the waist, and which way the elbow goes. */
const CAP = { wrist: V(-0.305, 0.785, 0.16), elbow: V(-1, 0.05, 0.12) };
/** The flat right hand of a salute: in one line with the forearm, the palm down, the thumb at the back. */
function palmDown({ root, arms }: Bones) {
  const { low, tip } = arms[1];
  root.updateMatrixWorld(true);
  const turn = root.getWorldQuaternion(new THREE.Quaternion()).invert();
  turn.multiply(low.getWorldQuaternion(new THREE.Quaternion()));
  // The hand hangs down its own y, its palm looks along its x.
  const up = V(0, 1, 0).applyQuaternion(turn);
  const palm = V(0, -1, 0.12);
  palm.addScaledVector(up, -palm.dot(up)).normalize();
  const hand = new THREE.Matrix4().makeBasis(palm, up, V(0, 0, 0).crossVectors(palm, up));
  tip.quaternion.copy(turn.invert()).multiply(new THREE.Quaternion().setFromRotationMatrix(hand));
}
const LONG = LEG[0] + LEG[1];
/** How high the hips are over the ground on straight legs. */
const HIPS = SOLE + LONG - HIP_JOINT[1];
const quat = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];

export function pose(b: Bones, p: Pose) {
  b.hips.position.set(0, HIPS - p.low * LONG, 0);
  b.hips.rotation.set(0, 0, 0);
  // The chest leans and turns; the legs hang straight from the hips.
  b.chest.rotation.set(p.lean, p.twist, 0);
  b.head.rotation.set(p.nod, -p.twist, 0);
  p.legs.forEach(([hip, knee, ankle], i) => {
    const s = i ? -1 : 1;
    const { group, low, tip } = b.legs[i];
    group.rotation.set(hip, 0, s * 0.025);
    low.rotation.set(knee, 0, 0);
    tip.rotation.set(ankle, s * 0.12, -s * 0.025);
  });
  p.arms.forEach(([shoulder, over, elbow], i) => {
    const s = i ? -1 : 1;
    const { group, low, tip } = b.arms[i];
    // Clear of the jacket.
    group.rotation.set(shoulder, -s * over, s * 0.17);
    low.rotation.set(elbow, 0, -s * 0.06);
    tip.rotation.set(0, 0, 0);
  });
  if (p.salute > 0) {
    const arm = b.arms[1];
    const parts = [arm.group, arm.low, arm.tip];
    parts.forEach((o, i) => {
      quat[i].copy(o.quaternion);
    });
    reach(arm, ARM, CAP.wrist, CAP.elbow, V(0, 0.3, 1));
    palmDown(b);
    parts.forEach((o, i) => {
      o.quaternion.slerpQuaternions(quat[i], o.quaternion.clone(), p.salute);
    });
  }
  if (p.knee && p.knee.k > 0) {
    const g = kneeDance(p.knee.t);
    layPose(b, g.pose, p.knee.k);
    b.root.updateMatrixWorld(true);
    hold(b, null, g.hands, p.knee.k);
  }
  b.root.updateMatrixWorld(true);
  stride(b.tails, b.chest, b.legs, 0, 0);
  b.root.updateMatrixWorld(true);
}
