import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { crewRobot } from '@/components/mafia/miami';
import { alienDance } from '@/lib/art/alien-dance';
import { danceTower } from './dancing';
import { CHEST, LIMBS } from './robots';

describe('a slow dance on the bones of the Miami crew', () => {
  const man = crewRobot('palm', null, 0.3);

  it('keeps the arms in one piece, pointing where the dance has them', () => {
    for (let t = 0; t < 130; t += 3.1) {
      const flow = alienDance(t);
      danceTower(man, flow);
      const chest = man.bones[CHEST];
      man.frame.arms.forEach(({ at, upper, fore }, i) => {
        const [a, b, c] = [0, 1, 2].map((j) => man.bones[LIMBS + i * 3 + j].position);
        const from = at.clone().applyQuaternion(chest.quaternion).add(chest.position);
        expect(a.distanceTo(from)).toBeLessThan(1e-6);
        expect(a.distanceTo(b)).toBeCloseTo(upper, 5);
        expect(b.distanceTo(c)).toBeCloseTo(fore, 5);
        const way = b.clone().sub(a).normalize();
        const to = new THREE.Vector3(...flow.arms[i].upper).applyQuaternion(chest.quaternion);
        expect(way.distanceTo(to)).toBeLessThan(1e-5);
      });
    }
  });

  it('leaves the feet on the floor', () => {
    const legs = LIMBS + 6;
    for (let t = 0; t < 130; t += 3.1) {
      const flow = alienDance(t);
      danceTower(man, flow);
      for (const i of [0, 1]) {
        const at = man.bones[legs + i * 3 + 2].position;
        const [x, , z] = flow.feet[i];
        expect(at.distanceTo(new THREE.Vector3(x, 0.05, z)), `${t}`).toBeLessThan(0.04);
      }
    }
  });
});
