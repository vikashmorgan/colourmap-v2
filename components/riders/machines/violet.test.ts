import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { wanderer } from '@/components/ride/bikes/wanderer';
import { OWN_COAT } from '@/lib/art/bikes';
import { violet } from './violet';

describe('the violet Wanderer', () => {
  it('keeps the shape of the bike he had, only its fins reach out over it', () => {
    const size = (g: THREE.Object3D) =>
      new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
    const [own, plain] = [violet(null, false, OWN_COAT), wanderer(null, false, OWN_COAT)];
    const [a, b] = [size(own.group), size(plain.group)];
    expect(Math.abs(a.z - b.z)).toBeLessThan(0.5);
    expect(own.jets.length).toBe(plain.jets.length);
    own.dispose();
    plain.dispose();
  });
});
