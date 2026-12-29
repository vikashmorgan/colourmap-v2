import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import { WATER } from '@/lib/art/space-canyon-land';
import { WaterTwin } from './water-twin';

const LEVEL = MARS_GROUND + WATER;
const rides = () => {
  const g = new THREE.Group();
  g.position.set(5, LEVEL + 2, -7);
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 3),
    new THREE.MeshStandardMaterial({ color: '#aa3322' }),
  );
  body.position.y = 1;
  const flame = new THREE.Mesh(
    new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial({ transparent: true }),
  );
  g.add(body, flame);
  return { g, body };
};
const where = (o: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);

describe('you in the still water', () => {
  it('lies as deep under the water as you are over it, without your flames', () => {
    const twin = new WaterTwin();
    const { g } = rides();
    twin.update(g, 1);
    expect(twin.group.visible).toBe(true);
    expect(twin.group.children).toHaveLength(1);
    const at = where(twin.group.children[0]);
    expect([at.x, at.y, at.z]).toEqual([5, LEVEL - 3, -7]);
    expect(twin.group.children[0].matrixWorld.determinant()).toBeLessThan(0);
  });

  it('follows you, piece by piece, and hides what you hide', () => {
    const twin = new WaterTwin();
    const { g, body } = rides();
    twin.update(g, 0);
    g.position.x = 20;
    twin.update(g, 0.1);
    expect(where(twin.group.children[0]).x).toBe(20);
    body.visible = false;
    twin.update(g, 0.2);
    expect(twin.group.children[0].visible).toBe(false);
  });

  it('is away from the water not drawn, and made anew only for another ride', () => {
    const twin = new WaterTwin();
    const { g, body } = rides();
    expect(twin.ready(g)).toBe(true);
    expect(twin.ready(g)).toBe(false);
    twin.update(null, 0);
    expect(twin.group.visible).toBe(false);
    const kept = vi.spyOn(body.geometry, 'dispose');
    const paint = (twin.group.children[0] as THREE.Mesh).material as THREE.Material;
    const gone = vi.spyOn(paint, 'dispose');
    expect(twin.ready(rides().g)).toBe(true);
    expect(gone).toHaveBeenCalled();
    expect(kept).not.toHaveBeenCalled();
  });
});
