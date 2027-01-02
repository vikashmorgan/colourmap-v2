import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DOMES, MUSIC, SIZE } from '@/lib/art/sky-compound';
import { outside } from './outside';

describe('the compound from above', () => {
  it('has a dome over every room, and moves', () => {
    const o = outside({ value: 0 });
    const box = new THREE.Box3().setFromObject(o.group);
    for (const d of [...DOMES, MUSIC]) {
      expect(box.min.x).toBeLessThan(d.x - d.r);
      expect(box.max.x).toBeGreaterThan(d.x + d.r);
      expect(box.max.z).toBeGreaterThan(d.z);
    }
    expect(SIZE).toBeGreaterThan(1);
    expect(() => o.step(3)).not.toThrow();
    expect(() => o.hear([1, 0.5, 0], 0.1)).not.toThrow();
  });
});
