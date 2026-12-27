import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { flesh } from '@/lib/art/flesh';
import { geometryOf, livingHead } from './scale-head';

const make = (kind: 'hunter' | 'stalker') => {
  const mat = new THREE.MeshStandardMaterial();
  return livingHead(kind, mat, mat, null, false);
};

describe('a living head', () => {
  it('writes on each point what kind of skin it is', () => {
    const g = geometryOf(flesh([{ bone: 3, a: [0, 0, 0], r0: 0.1 }], 0.03), ([, y], n, bone) => [
      y,
      n[1],
      bone,
    ]);
    const own = g.attributes.aSkin;
    expect(own.count).toBe(g.attributes.position.count);
    expect(own.getX(5)).toBeCloseTo(g.attributes.position.getY(5));
    expect(own.getZ(5)).toBe(3);
  });

  it.each([
    'hunter',
    'stalker',
  ] as const)('%s has a snout ahead of the neck and opens its mouth', (kind) => {
    const head = make(kind);
    const box = new THREE.Box3().setFromObject(head.group);
    expect(box.max.z).toBeGreaterThan(0.2);
    const low = () => {
      head.group.updateMatrixWorld(true);
      // Of what is out in front, not of the neck.
      let least = 9;
      const p = new THREE.Vector3();
      head.group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const at = o.geometry.attributes.position;
        for (let i = 0; i < at.count; i++) {
          p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld);
          if (p.z > 0.15) least = Math.min(least, p.y);
        }
      });
      return least;
    };
    head.pose(0, 0, 1);
    const shut = low();
    head.pose(0, 1, 1);
    expect(low()).toBeLessThan(shut - 0.02);
  });

  it('gives the two of them different heads', () => {
    const wide = (k: 'hunter' | 'stalker') =>
      new THREE.Box3().setFromObject(make(k).group).getSize(new THREE.Vector3()).x;
    expect(wide('hunter')).toBeGreaterThan(wide('stalker'));
  });
});
