import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { V } from '@/components/dali/solids';
import { mapCase, minersFrame, radio, rucksack, wornOn } from './army-packs';
import { shop } from './kit';
import { TONES } from './tones';

const box = (w: number, h: number, d: number, y: number) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
  m.position.y = y;
  return m;
};
const dressed = (deep: number) => {
  const chest = new THREE.Group();
  const arm = new THREE.Group();
  arm.add(box(2, 2, 2, 0));
  chest.add(box(0.5, 0.6, deep, 0.3), arm);
  chest.position.set(1, 2, 3);
  chest.rotation.y = 0.7;
  return { chest, arm };
};

/** How far it reaches in front, above the belt: only straps are up there. */
const strapsReach = (g: THREE.Object3D) => {
  const p = new THREE.Vector3();
  let far = Number.NEGATIVE_INFINITY;
  g.updateWorldMatrix(true, true);
  g.traverse((o) => {
    const at = o instanceof THREE.Mesh && o.geometry.getAttribute('position');
    if (!at) return;
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld);
      if (p.y > 0.15) far = Math.max(far, p.z);
    }
  });
  return far;
};

describe('leather bags', () => {
  it('finds the clothes on the chest, not the arms, wherever the robot stands', () => {
    const { chest, arm } = dressed(0.4);
    const spot = wornOn(chest, [arm])(V(0, 0.3, 1), V(0, 0, -1));
    expect(spot?.at.z).toBeCloseTo(0.2);
    expect(spot?.out.z).toBeCloseTo(1);
    expect(wornOn(chest, [arm])(V(2, 0.3, 1), V(0, 0, -1))).toBeNull();
  });

  it('lets straps lie in fur, not on the ends of its hairs', () => {
    const { chest, arm } = dressed(0.4);
    const fur = box(0.6, 0.7, 0.8, 0.3);
    fur.userData.part = 'army fur';
    chest.add(fur);
    expect(wornOn(chest, [arm])(V(0, 0.3, 1), V(0, 0, -1))?.at.z).toBeCloseTo(0.23);
  });

  it.each([
    ['rucksack', rucksack],
    ['radio', radio],
    ["miner's frame", minersFrame],
    ['map case', mapCase],
  ])('the %s has straps in front of whatever is worn', (_, make) => {
    const front = [0.3, 0.5].map((deep) => {
      const { chest, arm } = dressed(deep);
      const g = new THREE.Group();
      g.position.z = -deep / 2;
      make({ p: shop(null, false), g, t: TONES.rebel }, wornOn(chest, [arm]));
      return strapsReach(g);
    });
    expect(front[0]).toBeGreaterThan(0.15);
    expect(front[1]).toBeGreaterThan(front[0] + 0.06);
  });

  it.each([0.5, 0.8])('hangs the map case at the hip, outside clothes %s m wide', (wide) => {
    const chest = new THREE.Group();
    chest.add(box(wide, 0.9, 0.4, 0.2));
    const g = new THREE.Group();
    g.position.z = -0.2;
    mapCase({ p: shop(null, false), g, t: TONES.rebel }, wornOn(chest, []));
    const all = new THREE.Box3().setFromObject(g, true);
    // At his side and below the ribs.
    expect(all.min.x).toBeLessThan(-wide / 2 - 0.04);
    expect(all.min.y).toBeLessThan(-0.1);
  });
});
