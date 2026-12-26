import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bones } from '@/components/mothership/cowboy';
import { captainFur } from './captain-coat';

describe("the captain's fur", () => {
  const b = bones();
  const { skirts, hair } = captainFur(b.chest, b.arms, null, false);
  b.root.updateMatrixWorld(true);

  it('hangs open: no hair crosses the middle of his chest', () => {
    const at = new THREE.Vector3();
    let across = 0;
    for (const m of hair) {
      const p = (m as THREE.Mesh).geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        b.chest.worldToLocal(m.localToWorld(at.fromBufferAttribute(p, i)));
        if (Math.abs(at.x) < 0.02 && at.z > 0.05 && at.y > 0 && at.y < 0.45) across++;
      }
    }
    expect(across).toBe(0);
  });

  it('has a skirt on each side, that ends over his ankles', () => {
    const [left, right] = skirts.map((s) => new THREE.Box3().setFromObject(s, true));
    expect(left.max.x).toBeGreaterThan(0.1);
    expect(right.min.x).toBeLessThan(-0.1);
    expect(Math.min(left.min.y, right.min.y)).toBeGreaterThan(0.1);
  });
});
