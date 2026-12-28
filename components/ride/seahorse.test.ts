import * as THREE from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import { buildSeahorse, SEAT } from './seahorse';

const horse = buildSeahorse(null, false);
afterAll(() => horse.dispose());

describe('the seahorse', () => {
  it('stands tall round its saddle, taller than it is wide', () => {
    horse.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(horse.group);
    const size = box.getSize(new THREE.Vector3());
    expect(size.y).toBeGreaterThan(5);
    expect(size.y).toBeGreaterThan(size.x * 2);
    expect(box.containsPoint(SEAT)).toBe(true);
  });

  it('sways as it swims, and keeps every point in a real place', () => {
    const body = horse.group.children[0] as THREE.Mesh;
    const at = () => Array.from(body.geometry.attributes.position.array);
    const before = at();
    horse.update(1.3);
    const after = at();
    expect(after.some((v, i) => Math.abs(v - before[i]) > 0.02)).toBe(true);
    expect(after.every(Number.isFinite)).toBe(true);
  });
});
