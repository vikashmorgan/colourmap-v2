import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { makeRocks } from '@/lib/art/space';
import { rockField, rockShapes } from './rocks';

describe('the drifting rocks', () => {
  it('has four shapes of broken stone, finer for the big ones, one split open on ore', () => {
    const shapes = rockShapes();
    expect(shapes).toHaveLength(4);
    const points = (g: THREE.BufferGeometry) => g.attributes.position.count;
    rockShapes(16).forEach((fine, k) => {
      expect(points(fine)).toBeGreaterThan(points(shapes[k]) * 4);
    });
    const glows = (g: THREE.BufferGeometry) => {
      const b = g.attributes.aBake;
      return Array.from({ length: b.count }, (_, i) => b.getW(i)).some((w) => w > 0.5);
    };
    expect(shapes.map(glows)).toEqual([false, false, false, true]);
  });

  it('places every rock at its own size, big ones drawn finely, and tumbles them slowly', () => {
    const rocks = makeRocks(11, 40);
    const field = rockField(rocks);
    const meshes = field.group.children.filter(
      (c) => c instanceof THREE.InstancedMesh,
    ) as THREE.InstancedMesh[];
    expect(meshes.reduce((n, m) => n + m.count, 0)).toBe(40);
    const big = meshes.slice(4).reduce((n, m) => n + m.count, 0);
    expect(big).toBe(rocks.filter((r) => r.r >= 24).length);
    const at = (m: THREE.InstancedMesh) => {
      const x = new THREE.Matrix4();
      m.getMatrixAt(0, x);
      return x;
    };
    const m = meshes.find((q) => q.count > 0) as THREE.InstancedMesh;
    const before = at(m);
    field.update(0.2);
    expect(at(m).equals(before)).toBe(true);
    field.update(10);
    expect(at(m).equals(before)).toBe(false);
    // As big as the ball you bump into, near enough.
    const r = rocks.filter((q) => q.r >= 24)[0];
    const mesh = meshes[4 + r.shape];
    mesh.geometry.computeBoundingSphere();
    const drawn =
      (mesh.geometry.boundingSphere?.radius ?? 0) *
      new THREE.Vector3().setFromMatrixScale(at(mesh)).x;
    expect(drawn / r.r).toBeGreaterThan(0.8);
    expect(drawn / r.r).toBeLessThan(1.4);
    field.dispose();
  });
});
