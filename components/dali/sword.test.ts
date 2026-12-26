import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { daliCloth } from './cloth';
import { daliSword, SWORD } from './sword';

describe("Dalí's sword", () => {
  it('has its point a sword length under his hand, and is slim', () => {
    const box = new THREE.Box3().setFromObject(daliSword(daliCloth(null)));
    expect(box.min.y).toBeCloseTo(-SWORD, 1);
    expect(box.max.y).toBeLessThan(0.25);
    expect(box.max.x - box.min.x).toBeLessThan(0.4);
  });
});
