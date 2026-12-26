import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Pile, V } from './old-mine-parts';

const boxOf = (p: Pile) => new THREE.Box3().setFromObject(p.mesh(new THREE.MeshBasicMaterial()));

describe('a pile of parts', () => {
  it('gathers many pieces into one mesh', () => {
    const p = new Pile();
    p.log(V(0, 0, 0), V(0, 2, 0), 0.1);
    const one = p.mesh(new THREE.MeshBasicMaterial()).geometry.attributes.position.count;
    p.log(V(1, 0, 0), V(1, 2, 0), 0.1);
    const two = p.mesh(new THREE.MeshBasicMaterial()).geometry.attributes.position.count;
    expect(two).toBe(one * 2);
  });

  it('lays a log from end to end', () => {
    const p = new Pile();
    p.log(V(0, 0, 0), V(0, 2, 0), 0.1);
    const box = boxOf(p);
    expect(box.max.y).toBeGreaterThan(1.9);
    expect(box.max.x).toBeLessThan(0.2);
  });

  it('gives each piece a number of its own', () => {
    const p = new Pile();
    const all = Array.from({ length: 20 }, () => p.next());
    expect(new Set(all).size).toBe(20);
    expect(all.every((v) => v >= 0 && v <= 1)).toBe(true);
  });
});
