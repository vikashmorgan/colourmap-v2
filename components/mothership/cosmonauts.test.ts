import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { COSMONAUTS as BELOW } from '@/components/insides/pit-folk';
import { COSMONAUTS } from './cosmonauts';
import { type RobotChoice, rebelRobot } from './rebel-robot';

describe('the old cosmonauts', () => {
  it.each(
    Object.entries(COSMONAUTS),
  )('%s has a glass dome round all of the head, on its suit', (_, choice) => {
    const d = rebelRobot('plain', null, choice, false);
    d.root.updateMatrixWorld(true);
    let glass: THREE.Mesh | undefined;
    d.head.traverse((o) => {
      if (o instanceof THREE.Mesh && o.userData.clear) glass = o;
    });
    if (!glass) throw new Error('no dome');
    const dome = new THREE.Box3().setFromObject(glass, true);
    const { material } = glass;
    expect((material as THREE.Material).transparent).toBe(true);
    // Nothing of the head sticks out of it over the collar.
    d.head.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o === glass) return;
      const { min, max } = new THREE.Box3().setFromObject(o, true);
      if (min.y < dome.min.y + 0.06) return;
      expect(dome.containsBox(new THREE.Box3(min, max))).toBe(true);
    });
    // It stands on the ring of the suit, not over it in the air.
    const wear = new THREE.Box3();
    d.chest.traverse((o) => {
      if (o.userData.part === 'army metal') wear.expandByObject(o, true);
    });
    expect(dome.min.y).toBeLessThan(wear.max.y);
    expect(dome.max.y).toBeGreaterThan(wear.max.y + 0.4);
  });

  // Asked 2026-12-31: "no red star on chrome bottles at the back".
  it('never have a star over their bottles', () => {
    const far = (choice: RobotChoice) => {
      const d = rebelRobot('plain', null, choice, false);
      let z: number | null = null;
      d.chest.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || o.userData.part !== 'painted star') return;
        const at = o.geometry.getAttribute('position');
        const { array } = o.geometry.index as THREE.BufferAttribute;
        z = Math.min(...Array.from(array, (i) => at.getZ(i)));
      });
      return z;
    };
    for (const c of [...Object.values(COSMONAUTS), ...BELOW] as RobotChoice[]) {
      expect(c.pack).toBe('air');
      expect(c.star).toBeUndefined();
    }
    // In the robot builder you can choose both: then it is on the cloth, under them.
    const cloth = far({ ...COSMONAUTS.first, pack: undefined, star: 'back' });
    expect(cloth).toBeLessThan(0);
    expect(far({ ...COSMONAUTS.first, star: 'back' })).toBeCloseTo(cloth ?? 0, 5);
  });
});
