import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildEmperor } from './emperor';

describe('the emperor', () => {
  it('sits in a coat wider than he is, and thins all the fur for the mirror', () => {
    const e = buildEmperor(null, false);
    e.update(1, [0.2, 0, 0], 1);
    e.group.updateMatrixWorld(true);
    const coat = new THREE.Box3().setFromObject(e.group.children[2]);
    expect(coat.max.x - coat.min.x).toBeGreaterThan(1.2);
    const hairs = () => {
      let n = 0;
      e.group.traverse((o) => {
        if (o instanceof THREE.Mesh && Number.isFinite(o.geometry.drawRange.count))
          n += o.geometry.drawRange.count;
      });
      return n;
    };
    e.thin(1);
    const all = hairs();
    e.thin(0.1);
    expect(hairs()).toBeLessThan(all * 0.11);
    e.dispose();
  });
});
