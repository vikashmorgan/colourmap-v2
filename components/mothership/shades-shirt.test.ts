import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { shirt } from './shades-shirt';

describe('the shirt of Shades', () => {
  it('is open at the collar in front, and closed lower down and behind', () => {
    const g = shirt(new THREE.MeshStandardMaterial(), new THREE.MeshStandardMaterial(), [
      [0.2, 0],
      [0.28, 0.6],
      [0.15, 0.8],
      [0.08, 0.86],
    ]);
    g.updateMatrixWorld(true);
    const seen = (y: number, side: 1 | -1) =>
      new THREE.Raycaster(
        new THREE.Vector3(0.004, y, side * 2),
        new THREE.Vector3(0, 0, -side),
      ).intersectObject(g)[0].object.userData.part;
    expect(seen(0.74, 1)).toBe('chest');
    expect(seen(0.3, 1)).toBe('band');
    expect(seen(0.74, -1)).toBe('shirt');
  });
});
