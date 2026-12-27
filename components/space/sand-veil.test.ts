import type * as THREE from 'three';
import { expect, it } from 'vitest';
import { sandVeil } from './sand-veil';

it('covers as much of the picture as it is told, and is not drawn at all when there is none', () => {
  const v = sandVeil();
  const { uniforms } = v.mesh.material as THREE.ShaderMaterial;
  expect(v.mesh.visible).toBe(false);
  v.cover(0.6, 0.5);
  expect(v.mesh.visible).toBe(true);
  expect([uniforms.uK.value, uniforms.uWide.value]).toEqual([0.6, 0.5]);
  v.cover(3, 2);
  expect(uniforms.uK.value).toBe(1);
  v.cover(0, 2);
  expect(v.mesh.visible).toBe(false);
  expect(v.mesh.renderOrder).toBeGreaterThan(900);
});
