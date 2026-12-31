import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DISHES } from '@/lib/art/street-food';
import { Panes, streetFood } from './street-food';

describe('glass and light in the kitchens', () => {
  it('is one drawing, each part in its own colour and as clear as it was asked to be', () => {
    const p = new Panes();
    const at = new THREE.Matrix4().makeTranslation(0, 5, 0);
    p.add(new THREE.PlaneGeometry(1, 1), at, '#ffffff', 0.2);
    p.add(new THREE.PlaneGeometry(1, 1), at, '#ffffff', 1, 0.5);
    const { position, color } = p.finish().geometry.attributes;
    expect(position.count).toBe(12);
    expect(position.getY(0)).toBeGreaterThan(4);
    expect([color.getX(0), color.getW(0)]).toEqual([1, expect.closeTo(0.2)]);
    expect([color.getX(6), color.getW(6)]).toEqual([0.5, 1]);
  });
});

describe('what moves in the kitchens', () => {
  it('carries every dish on, each under its glass', () => {
    const food = streetFood();
    const many = food.meshes.filter((m) => m instanceof THREE.InstancedMesh);
    const glass = many.find((m) => m.count === DISHES) as THREE.InstancedMesh;
    const plates = many.filter((m) => m !== glass);
    expect(plates.reduce((n, m) => n + m.count, 0)).toBe(DISHES);
    const where = (m: THREE.InstancedMesh, i: number) => {
      const at = new THREE.Matrix4();
      m.getMatrixAt(i, at);
      return new THREE.Vector3().setFromMatrixPosition(at);
    };
    food.tick(0);
    const before = where(glass, 0);
    expect(where(plates[0], 0).distanceTo(before)).toBeLessThan(1e-6);
    food.tick(2);
    expect(where(glass, 0).distanceTo(before)).toBeGreaterThan(0.3);
    expect(where(glass, 0).y).toBe(before.y);
  });
});
