import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildThrone, onBack } from './throne';

describe('the throne', () => {
  it('knows its own outline', () => {
    expect(onBack(0, 1.5, 1)).toBe(true);
    expect(onBack(2, 1.5, 1)).toBe(false);
    expect(onBack(0, 3.2, 0.5)).toBe(false);
  });

  it('towers over the seat, has a root under it, and is drawn in a few pieces', () => {
    const { group, dispose } = buildThrone(null, false);
    const b = new THREE.Box3().setFromObject(group);
    expect(b.max.y).toBeGreaterThan(3.5);
    expect(b.min.y).toBeLessThan(-1.7);
    let meshes = 0;
    group.traverse((o) => {
      if (o instanceof THREE.Mesh) meshes++;
    });
    expect(meshes).toBeLessThan(24);
    dispose();
  });
});
