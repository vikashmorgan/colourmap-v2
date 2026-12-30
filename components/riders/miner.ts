/**
 * Fathom the miner (docs/specs/drive-bike-racers.md): the pirates' robot in the padded suit, with a
 * miner's helmet, its lamp lit, iron hands shut round the bars, and two pickaxes on the bike.
 */

import * as THREE from 'three';
import { pickaxe } from '@/components/canyon/pickaxe';
import type { Dressed } from '@/components/mothership/cowboy';
import { frameHand } from '@/components/mothership/rebel-hands';
import { coarsen } from '@/components/pirates/coarse';
import { join } from '@/components/pirates/paint';
import { recruitBody } from '@/components/pirates/recruits';
import type { BikeView } from '@/components/ride/bike-kit';
import { buildHat } from '@/components/robots/hats';
import { shop } from '@/components/robots/kit';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function miner(env: THREE.Texture | null, fine: boolean): Dressed {
  const { b, fist, mats } = recruitBody('fathom', env, fine);
  // A little smaller than on foot, so he fits his bike.
  b.root.scale.multiplyScalar(0.96);
  const hat = buildHat('miner', mats, fine);
  hat.scale.set(1.08, 1.1, 1.14);
  hat.position.set(0, 0.06, -0.012);
  hat.rotation.set(-0.1, 0, -0.05);
  b.head.add(hat);
  // His gloves hang half open: a rider's hands are shut.
  b.arms.forEach((arm, i) => {
    for (const o of [...arm.tip.children])
      if (o instanceof THREE.Mesh || !o.name.endsWith('fist')) o.removeFromParent();
    frameHand(arm, i ? -1 : 1, mats, '#6b5a48', 0, true).removeFromParent();
    if (!fine)
      arm.tip.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry = coarsen(o.geometry, 0.007);
      });
  });
  return { ...b, fist, sway: () => {} };
}

const IRON = {
  plate: '#7a5a3a',
  second: '#4a3a2c',
  dark: '#241d19',
  trim: '#8a7f73',
  pad: '#3a281c',
  light: '#ffb04e',
  painted: true,
};
/** Crossed behind him, over the bags. */
export function pickaxes(v: BikeView, env: THREE.Texture | null, fine: boolean) {
  const all = new THREE.Group();
  for (const s of [1, -1]) {
    const axe = pickaxe({ p: shop(env, fine), t: IRON });
    axe.scale.setScalar(1.15);
    axe.position.set(s * 0.3, 0.72, -1.02);
    axe.quaternion.setFromUnitVectors(V(0, 0, 1), V(-s * 0.42, 0.95, -0.28).normalize());
    all.add(axe);
  }
  v.group.add(join(all));
}
