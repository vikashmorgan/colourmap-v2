import * as THREE from 'three';
import { expect, it } from 'vitest';
import { PEAK } from '@/lib/art/radio-tower';
import { MARS_GROUND } from '@/lib/art/space';
import { farTower } from './far-tower';

it('is the mountain with its tower and one red light over it, light enough for a phone', () => {
  const g = farTower();
  g.updateMatrixWorld(true);
  const red = g.getObjectByName('red light') as THREE.Object3D;
  const at = red.getWorldPosition(new THREE.Vector3());
  expect(Math.hypot(at.x - PEAK.x, at.z - PEAK.z)).toBeLessThan(40);
  expect(at.y - MARS_GROUND).toBeGreaterThan(PEAK.high + 60);
  let triangles = 0;
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) triangles += (o.geometry.index?.count ?? 0) / 3;
    // A light here would make every shader again.
    expect(o instanceof THREE.Light).toBe(false);
  });
  expect(triangles).toBeLessThan(24_000);
});
