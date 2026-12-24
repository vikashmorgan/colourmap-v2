import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_OUTCROP } from '@/lib/art/mars-city';
import { rockHouse } from './rock-house';

describe('the rock house', () => {
  const group = rockHouse();
  group.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  group.traverse((o) => {
    if (o instanceof THREE.Mesh) meshes.push(o);
  });

  it('is one crag where the plan stands it, with copper, light and the pulse in it', () => {
    const rock = meshes.filter((m) => m.userData.outcrop);
    expect(rock).toHaveLength(1);
    const box = new THREE.Box3().setFromObject(rock[0]);
    const mid = box.getCenter(new THREE.Vector3());
    expect(Math.abs(mid.x - MARS_OUTCROP.x)).toBeLessThan(30);
    expect(Math.abs(mid.z - MARS_OUTCROP.z)).toBeLessThan(40);
    expect(box.max.y).toBeGreaterThan(MARS_OUTCROP.h * 0.9);
    expect(meshes.some((m) => m.userData.light)).toBe(true);
    expect(meshes.some((m) => m.userData.pulse)).toBe(true);
  });

  it('looks south through its windows, toward where the fight starts', () => {
    const light = meshes.find((m) => m.userData.light) as THREE.Mesh;
    const box = new THREE.Box3().setFromObject(light);
    expect(box.min.z).toBeLessThan(MARS_OUTCROP.z - MARS_OUTCROP.hz * 0.8);
  });
});
