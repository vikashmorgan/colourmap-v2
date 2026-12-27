import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FINE, fromAfar, thin } from './far-town';

describe('a town from afar', () => {
  it('leaves out what is too small to see, and the points only that used', () => {
    const g = new THREE.BufferGeometry();
    const big = [0, 0, 0, 5, 0, 0, 0, 5, 0];
    const small = [9, 0, 0, 9.2, 0, 0, 9, 0.2, 0];
    g.setAttribute('position', new THREE.Float32BufferAttribute([...small, ...big], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6], 2));
    thin(g);
    expect([...g.attributes.position.array]).toEqual(big);
    expect([...g.attributes.uv.array]).toEqual([1, 2, 3, 4, 5, 6]);
    expect([...(g.index?.array ?? [])]).toEqual([0, 1, 2]);
  });

  it('thins the big shapes, and leaves small and repeated ones alone', () => {
    const town = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.SphereGeometry(FINE * 4, 60, 60));
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2));
    const many = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 60, 60), undefined, 2);
    wall.castShadow = true;
    town.add(wall, sign, many);
    const was = many.geometry.index?.count;
    fromAfar(town);
    expect(wall.geometry.index?.count).toBeLessThan(60 * 60 * 6);
    expect(wall.castShadow).toBe(false);
    expect(sign.geometry.index?.count).toBe(36);
    expect(many.geometry.index?.count).toBe(was);
  });
});
