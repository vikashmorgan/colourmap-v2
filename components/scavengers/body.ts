/**
 * How the Scavengers dress, carry and hold themselves (docs/specs/drive-scavengers.md): rags, an arm that
 * was somebody else's, a weapon, and a crouch.
 */

import * as THREE from 'three';
import { blowing } from '@/components/canyon/cloth';
import { follow, layBack, skirts } from '@/components/mothership/cowboy';
import { LEG } from '@/components/mothership/lantern-suit';
import { frameHand } from '@/components/mothership/rebel-hands';
import type { Fitted } from '@/components/mothership/rebel-robot';
import { ease, noise, type Wear } from '@/components/mothership/tailor';
import { hang, type Site } from '@/components/robots/kit';
import { WEAPONS, type Weapon } from './scrap';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export type Moves = (t: number, w: number) => void;

/** Two torn halves of a cloth round the hips. */
export function kilt(b: Fitted, wear: Wear, long: number): Moves {
  const tails = skirts(
    b.hips,
    { ...b.mats, soft: b.mats.weave },
    { ...wear, folds: 1.4 },
    long,
    false,
  );
  b.drape = () => layBack(tails);
  return (t, w) => follow(tails, b.legs, t, w, 0.6);
}

/** A torn strip of cloth that flies from a place, `long` and `wide` (m), `way` round (radians). */
export function streamer(
  b: Fitted,
  on: THREE.Object3D,
  at: THREE.Vector3,
  [long, wide]: [number, number],
  wear: Wear,
  seed = 0,
): Moves {
  const g = hang(on, at);
  return blowing(
    g,
    b.mats,
    'streamer',
    (u, v, t, w) => {
      const wave =
        Math.sin(t * 5.4 - v * 6 + seed) * 0.05 * v + 0.02 * v * Math.sin(t * 9 - v * 11 + seed);
      const half = wide * (0.5 - 0.22 * v);
      const rag = ease(v, 0.8, 1) * 0.12 * noise(u * 9 + seed, seed);
      return V(
        (u - 0.5) * 2 * half + wave * 0.7,
        -v * long * (0.72 - 0.3 * w) - 0.02 * Math.sin(v * 4 + t * 2 + seed) + rag,
        -v * long * (0.52 + 0.4 * w) + wave,
      );
    },
    [10, 30],
    { ...wear, edges: [0.05, 0, 0.06] },
  );
}

/** One arm came off another robot, in another paint; what is dark or worn on it stays so. */
export function stolenArm(b: Fitted, i: 0 | 1, paint: string) {
  const light = (c: THREE.Color) => 0.3 * c.r + 0.6 * c.g + 0.1 * c.b;
  const to = new THREE.Color(paint);
  const own = light(new THREE.Color(b.look.metal));
  const c = new THREE.Color();
  b.arms[i].group.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.material !== b.mats.metal) return;
    const colours = o.geometry.attributes.color;
    for (let k = 0; k < colours.count; k++) {
      c.fromBufferAttribute(colours, k);
      const much = Math.min(1.15, light(c) / own);
      colours.setXYZ(k, to.r * much, to.g * much, to.b * much);
    }
  });
}

/** Shuts a hand; gives back the middle of the fist. */
export const shut = (b: Fitted, i: 0 | 1) =>
  frameHand(b.arms[i], i ? -1 : 1, b.mats, b.look.metal, 0, true);

export interface Hold {
  /** The arm: its shoulder forward and out, its elbow (radians). */
  arm: [fore: number, out: number, elbow: number];
  /** Which way the weapon points, his left +x, and which way its edge looks. */
  way: [number, number, number];
  edge?: [number, number, number];
  /** How far up it he holds it (m). */
  grip: number;
}

/** Puts a weapon in a hand (0 left, 1 right). Gives back what keeps it there. */
export function wield(
  b: Fitted,
  i: 0 | 1,
  kind: Weapon,
  { arm: pose, way, edge, grip }: Hold,
): Moves {
  const side = i ? -1 : 1;
  const arm = b.arms[i];
  const fist = shut(b, i);
  const g = new THREE.Group();
  g.userData.part = 'weapon';
  const s: Site = { ...b.site, g };
  WEAPONS[kind](s, g);
  b.root.add(g);
  const at = V(0, 0, 0);
  const [x, y, z] = [V(0, 0, 0), V(0, 0, 0), V(...way).normalize()];
  x.set(...(edge ?? [0, 0, 1]));
  x.addScaledVector(z, -x.dot(z)).normalize();
  y.crossVectors(z, x);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  const still = g.quaternion.clone();
  const sway = new THREE.Quaternion();
  const axis = V(1, 0, 0);
  return (t, w) => {
    const [fore, out, elbow] = pose;
    // He cannot keep still: the weapon weighs and shifts in his hand.
    const swing = 0.05 * Math.sin(t * 2.3 + i) + 0.25 * w * arm.group.rotation.x;
    arm.group.rotation.x = fore + swing;
    arm.group.rotation.z = side * out;
    arm.low.rotation.x = elbow;
    b.root.updateWorldMatrix(true, true);
    b.root.worldToLocal(fist.localToWorld(at.set(0, 0.032, 0)));
    g.quaternion.copy(sway.setFromAxisAngle(axis, swing)).multiply(still);
    g.position.copy(at).sub(V(0, 0, grip).applyQuaternion(g.quaternion));
  };
}

export interface Stance {
  /** How deep he crouches, how far his back is bent, how wide he stands (radians). */
  crouch: number;
  hunch: number;
  wide: number;
  /** His head on one side. */
  tilt: number;
  late: number;
}

/** A head that never rests: it holds, then snaps round. */
export function twitch(t: number, late: number): [turn: number, tilt: number] {
  const at = (t + late) * 1.7;
  const beat = Math.floor(at);
  const one = (i: number, k: number) => {
    const n = Math.sin((i + late) * k) * 43758.5453;
    return (n - Math.floor(n)) * 2 - 1;
  };
  const k = ease(at - beat, 0, 0.16);
  const go = (q: number) => one(beat - 1, q) * (1 - k) + one(beat, q) * k;
  return [0.3 * go(12.9898), 0.16 * go(78.233)];
}

/** Bends him into it, over whatever his feet do. Comes before `wield`, which needs to know where his hands are. */
export function stance(b: Fitted, { crouch, hunch, wide, tilt, late }: Stance): Moves {
  const [thigh, shin] = b.long ?? LEG;
  return (t, w) => {
    const c = crouch * (1 - 0.45 * w);
    let drop = Number.POSITIVE_INFINITY;
    b.legs.forEach((leg, i) => {
      const a = leg.group.rotation.x;
      const k = a + leg.low.rotation.x;
      const out = wide * (1 - 0.6 * w);
      const before = thigh * Math.cos(a) + shin * Math.cos(k);
      const after = (thigh * Math.cos(a - c) + shin * Math.cos(k + c)) * Math.cos(out);
      drop = Math.min(drop, before - after);
      leg.group.rotation.x = a - c;
      leg.group.rotation.z += (i ? -1 : 1) * out;
      leg.low.rotation.x += 2 * c;
      leg.tip.rotation.x -= c;
      leg.tip.rotation.z = (i ? 1 : -1) * out;
    });
    b.hips.position.y -= drop;
    const [turn, nod] = twitch(t, late);
    const breath = 0.03 * Math.sin((t + late) * 3.1);
    // Running, he throws himself forward.
    const bow = hunch + breath + 0.24 * w;
    b.chest.rotation.x += bow;
    b.chest.rotation.y += 0.12 * turn;
    b.head.rotation.x -= bow * 0.76;
    b.head.rotation.y += turn * (1 - 0.5 * w);
    b.head.rotation.z += tilt + nod;
  };
}
