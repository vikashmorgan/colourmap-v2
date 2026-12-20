import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DISH_ARRAY_DEFS, HULK_DEFS, moonOffset } from '@/lib/art/rebel-world';
import { buildRebelWorldView, dishGeometry, hulkMesh, moonMesh } from './rebel-world-view';

describe('the Rebel world on Mars, drawn', () => {
  it('builds a dish on a stand, taller than a car', () => {
    const g = dishGeometry();
    g.computeBoundingBox();
    expect(g.boundingBox?.max.y).toBeGreaterThan(15);
  });

  it('draws the moon orange, glowing at its rim', () => {
    const m = moonMesh();
    const mesh = m.children.find((c) => c instanceof THREE.Mesh) as THREE.Mesh;
    const col = (mesh.geometry.attributes.color as THREE.BufferAttribute).getX(0);
    expect(col).toBeGreaterThan((mesh.geometry.attributes.color as THREE.BufferAttribute).getZ(0));
    expect(m.children.some((c) => c instanceof THREE.Sprite)).toBe(true);
  });

  it('lands a carrier with its engines cold', () => {
    const g = hulkMesh(HULK_DEFS[0]);
    let lit = 0;
    g.traverse((o) => {
      if (o instanceof THREE.Sprite && o.visible) lit++;
    });
    expect(lit).toBe(0);
  });

  it('places everything round where you are, the moon fixed in the sky', () => {
    const v = buildRebelWorldView(DISH_ARRAY_DEFS, HULK_DEFS);
    v.update(0, 0, 1);
    const moon = v.group.children.find((c) => c.userData.moon) as THREE.Object3D;
    expect(moon.position.toArray()).toEqual(moonOffset());
    const field = v.group.children[0];
    expect(field.position.x).toBe(DISH_ARRAY_DEFS[0].x);
    v.update(100000, 0, 2);
    expect(field.visible).toBe(false);
    expect(moon.position.toArray()).toEqual(moonOffset());
    v.dispose();
  });
});
