import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildThrone, onBack } from './throne';

describe('the throne', () => {
  it('knows its own outline', () => {
    expect(onBack(0, 1.5, 1)).toBe(true);
    expect(onBack(2, 1.5, 1)).toBe(false);
    expect(onBack(0, 3.2, 0.5)).toBe(false);
  });

  it('is a round sun: its rays reach as far to every side, over its disc', () => {
    const { group, dispose } = buildThrone(null, false);
    const far = new Array(16).fill(0);
    const p = new THREE.Vector3();
    group.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o.material.transparent) return;
      const at = o.geometry.attributes.position;
      for (let i = 0; i < at.count; i++) {
        p.fromBufferAttribute(at, i);
        // Its back only: not the seat before it, nor the root below.
        if (p.z > -0.5 || (Math.abs(p.x) < 0.8 && p.y < -0.3)) continue;
        const turn = Math.atan2(p.x, p.y - 1.62) / (Math.PI * 2) + 1;
        const k = Math.floor(turn * 16) % 16;
        far[k] = Math.max(far[k], Math.hypot(p.x, p.y - 1.62));
      }
    });
    expect(Math.min(...far)).toBeGreaterThan(1.9);
    expect(Math.max(...far)).toBeLessThan(2.4);
    dispose();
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
