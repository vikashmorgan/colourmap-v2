import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { neon } from './neon';
import { V } from './solids';

describe('neon', () => {
  it('is a thin bright core in a wider see-through glow', () => {
    const g = neon([V(0, 0, 0), V(0, 1, 0), V(0, 2, 0)], { colour: '#ff2f8e', r: 0.02 });
    const [core, , glow] = g.children as THREE.Mesh[];
    const wide = (m: THREE.Mesh) => new THREE.Box3().setFromObject(m).max.x;
    expect((core.material as THREE.Material).toneMapped).toBe(false);
    expect((glow.material as THREE.Material).transparent).toBe(true);
    expect(wide(glow)).toBeGreaterThan(5 * wide(core));
  });

  it('has fewer sides on a phone', () => {
    const line = [V(0, 0, 0), V(0, 1, 0), V(1, 2, 0)];
    const count = (fine: boolean) =>
      (neon(line, { colour: '#fff', r: 0.02 }, fine).children as THREE.Mesh[]).reduce(
        (n, m) => n + m.geometry.attributes.position.count,
        0,
      );
    expect(count(false)).toBeLessThan(count(true));
  });
});
