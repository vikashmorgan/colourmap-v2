import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildRebel } from '@/components/mothership/rebels';
import { MASKED } from './masked';

describe('Scavengers under a skull or a beast', () => {
  it.each(
    Object.keys(MASKED) as (keyof typeof MASKED)[],
  )('%s stands on the floor, whole, light enough for a phone', (name) => {
    const { kind, choice } = MASKED[name];
    const v = buildRebel(kind, null, choice, false);
    let triangles = 0;
    for (const [t, walk] of [
      [0, 0],
      [0.3, 1],
    ]) {
      v.update(t, walk);
      v.group.updateMatrixWorld(true);
      const all = new THREE.Box3().setFromObject(v.group, true);
      expect(Math.abs(all.min.y)).toBeLessThan(0.12);
      expect(all.max.y).toBeGreaterThan(1.7);
    }
    v.group.traverse((m) => {
      if (!(m instanceof THREE.Mesh)) return;
      const g = m.geometry as THREE.BufferGeometry;
      triangles += (g.index ?? g.attributes.position).count / 3;
      expect((g.attributes.position.array as Float32Array).every(Number.isFinite)).toBe(true);
    });
    expect(triangles).toBeLessThan(150_000);
    v.dispose();
  });
});
