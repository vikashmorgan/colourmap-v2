/**
 * Somebody at work in the old mine (docs/specs/drive-space.md, "The old mine"): Lantern's body, bent
 * to a cart, walking its weight along the rails, with a lamp on the brow. Stands on the floor, +z the
 * way it faces.
 */

import * as THREE from 'three';
import {
  ARM,
  HIP_JOINT,
  type HungLimb,
  hungLimb,
  LEG,
  lanternTorso,
  reach,
  SHOULDER,
  SOLE,
  shoulderCap,
  suitMats,
  WAIST,
} from '@/components/mothership/lantern-suit';
import { V } from './old-mine-parts';

/** As big as in the light blade fights. */
export const HAND_SIZE = 1.25;
const STRIDE = 0.92;

export interface MineHand {
  group: THREE.Group;
  /** Where the lamp on its brow is, and which way it shines. */
  lamp: THREE.Object3D;
  /** gone: how far it has walked (m). push: 1 bent to a cart, 0 upright. look: head turned (rad). */
  pose(gone: number, push: number, look?: number): void;
}

export function mineHand(
  env: THREE.Texture | null,
  wrap = <M extends THREE.Material>(m: M) => m,
): MineHand {
  const m = suitMats(env);
  // Dust on everything: nothing down here shines like new.
  m.plate.color.set(0x7d7166);
  m.plate.roughness = 0.42;
  m.suit.color.set(0x3a322b);
  const group = new THREE.Group();
  group.scale.setScalar(HAND_SIZE);
  const [chest, hips] = [new THREE.Group(), new THREE.Group()];
  const head = lanternTorso(m, chest, hips);
  chest.add(head);
  group.add(chest, hips);
  for (const s of [-1, 1]) {
    const cap = shoulderCap(m);
    cap.rotation.z = -s * 0.35;
    cap.position.set(s * 0.27, 0.49, 0);
    chest.add(cap);
  }
  const limbs = (leg: boolean): HungLimb[] =>
    [-1, 1].map(() => {
      const l = hungLimb(m, leg);
      group.add(l.group);
      return l;
    });
  const [arms, legs] = [limbs(false), limbs(true)];
  // Its fists.
  for (const a of arms) {
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.062, 18, 14), m.dark);
    fist.scale.set(0.85, 1.05, 1);
    fist.position.y = -0.05;
    a.tip.add(fist);
  }
  const lamp = new THREE.Group();
  lamp.position.set(0, 0.42, 0.24);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.034, 0.05, 20), m.dark);
  cup.rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.038, 20),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.86, 0.62).multiplyScalar(14) }),
  );
  face.position.z = 0.027;
  lamp.add(cup, face);
  head.add(lamp);
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = o !== face && o !== cup;
    o.receiveShadow = true;
    wrap(o.material as THREE.Material);
  });
  const front = V(0, 0, 1);
  return {
    group,
    lamp,
    pose(gone, push, look = 0) {
      const u = (gone / HAND_SIZE / STRIDE / 2) * Math.PI * 2;
      const mix = THREE.MathUtils.lerp;
      const bob = 0.018 * Math.cos(u * 2);
      const hip = V(0.02 * Math.sin(u), mix(0.96, 0.84, push) + bob, mix(0, -0.16, push));
      hips.position.copy(hip);
      hips.rotation.set(mix(0.03, 0.42, push), 0.1 * Math.sin(u), 0.04 * Math.sin(u));
      const lean = mix(0.07, 0.74, push);
      chest.rotation.set(lean, -0.12 * Math.sin(u), -0.03 * Math.sin(u), 'YXZ');
      const waist = V(0, WAIST, 0);
      chest.position
        .copy(waist)
        .applyEuler(hips.rotation)
        .add(hip)
        .sub(waist.applyEuler(chest.rotation));
      head.position.set(0, 0.58, 0.02);
      head.rotation.set(-lean * 0.72 + 0.05, look, 0);
      chest.updateMatrix();
      hips.updateMatrix();
      [-1, 1].forEach((s, i) => {
        const w = u + (i ? Math.PI : 0);
        // On the ground two thirds of the round, then swung through low.
        const c = (((w / (Math.PI * 2)) % 1) + 1) % 1;
        const down = 0.62;
        const z =
          c < down
            ? mix(0.42, -0.5, c / down)
            : mix(-0.5, 0.42, (1 - Math.cos(((c - down) / (1 - down)) * Math.PI)) / 2);
        const lift = c < down ? 0 : 0.13 * Math.sin(((c - down) / (1 - down)) * Math.PI);
        const heel =
          c < down
            ? 0.55 * Math.max(0, c / down - 0.62)
            : 0.5 * (1 - (c - down) / (1 - down)) - 0.12;
        const hipAt = V(s * HIP_JOINT[0], HIP_JOINT[1], 0).applyMatrix4(hips.matrix);
        legs[i].group.position.copy(hipAt);
        const foot = V(s * 0.15, SOLE + lift + heel * 0.16, z * 0.8 + mix(0, -0.34, push));
        reach(legs[i], LEG, foot, V(s * 0.12, 0.1, 1), front);
        legs[i].tip.quaternion
          .copy(legs[i].group.quaternion)
          .multiply(legs[i].low.quaternion)
          .invert()
          .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(heel, 0, 0)));
        const shoulder = V(s * SHOULDER[0], SHOULDER[1], 0).applyMatrix4(chest.matrix);
        arms[i].group.position.copy(shoulder);
        const swing = -0.24 * Math.sin(w) * 1;
        const free = V(s * 0.34, 0.86, 0.06 + swing);
        const hold = V(s * 0.2, 0.93, 0.5);
        reach(arms[i], ARM, free.lerp(hold, push), V(s * 0.8, -0.5, -0.5), front);
      });
    },
  };
}
