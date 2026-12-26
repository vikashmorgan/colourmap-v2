import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { KERB } from '@/lib/art/duel-arenas';
import { fireBowls } from './fire-bowls';

describe('the bowls of fire', () => {
  const view = fireBowls([
    [4, 0],
    [-4, 0],
  ]);
  const mesh = (name: string) => view.group.getObjectByName(name) as THREE.InstancedMesh;

  it('stay under the camera; only flames it sees through stand higher', () => {
    const { geometry, material } = mesh('bowls');
    geometry.computeBoundingBox();
    expect(geometry.boundingBox?.max.y).toBeLessThan(KERB);
    expect((material as THREE.Material).transparent).toBe(false);
    expect((mesh('flames').material as THREE.Material).transparent).toBe(true);
  });

  it('show the lean of the flame somebody runs past, and not of the other', () => {
    for (let i = 0; i < 10; i++) view.step([{ at: [4, 1], vel: [0, 9] }], [], 1 / 60);
    const blown = mesh('flames').geometry.getAttribute('aBlown');
    expect(blown.getY(0)).toBeGreaterThan(0.2);
    expect(blown.getZ(0)).toBeGreaterThan(0.3);
    expect(blown.getY(1)).toBe(0);
  });
});
