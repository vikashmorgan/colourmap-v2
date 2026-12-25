import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildWings, SPAN, type WingsView } from './wings';

let v: WingsView;
beforeAll(() => {
  v = buildWings(new THREE.MeshStandardMaterial());
});
afterAll(() => v.dispose());

const sheet = () =>
  v.group.children.find(
    (o): o is THREE.Mesh => o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh),
  ) as THREE.Mesh;
const box = () =>
  new THREE.Box3().setFromBufferAttribute(
    sheet().geometry.attributes.position as THREE.BufferAttribute,
  );

describe('the lizard’s wings', () => {
  it('are hidden when shut', () => {
    v.update(0, 0, 0);
    expect(v.group.visible).toBe(false);
  });

  it('open as wide as the lizard is long and more, the same on both sides', () => {
    v.update(1, 0, 0);
    expect(v.group.visible).toBe(true);
    const { min, max } = box();
    expect(max.x - min.x).toBeGreaterThan(SPAN - 1.5);
    expect(max.x - min.x).toBeLessThan(SPAN + 1.5);
    expect(max.x + min.x).toBeCloseTo(0, 1);
  });

  it('swing out as they open', () => {
    v.update(0.3, 0, 0);
    const part = box().max.x;
    v.update(1, 0, 0);
    expect(box().max.x).toBeGreaterThan(part * 2);
  });

  it('beat up and down, their skin facing up to the sky', () => {
    v.update(1, 0.9, 0);
    const high = box().max.y;
    v.update(1, -0.7, 0);
    expect(box().max.y).toBeLessThan(high - 2);
    v.update(1, 0, 0);
    const n = sheet().geometry.attributes.normal;
    let up = 0;
    for (let i = 0; i < n.count; i++) up += Math.sign(n.getY(i));
    expect(Math.abs(up)).toBeGreaterThan(n.count * 0.9);
    for (let i = 0; i < n.count; i++) expect(Number.isFinite(n.getX(i))).toBe(true);
  });
});
