import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { moustache } from './moustache';

describe('Hound’s moustache and crest', () => {
  it('hangs on the front of the face on both sides, the gear over the skull', () => {
    const head = new THREE.Group();
    head.position.set(2, 1, -3);
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 32, 24)));
    moustache(head, null, false);
    const box = new THREE.Box3();
    head.children.slice(1).forEach((o) => {
      box.expandByObject(o);
    });
    box.translate(head.position.clone().negate());
    expect(box.max.x).toBeCloseTo(-box.min.x, 2);
    expect(box.min.y).toBeLessThan(-0.14);
    expect(box.max.y).toBeGreaterThan(0.2);
    expect(box.max.z).toBeGreaterThan(0.1);
  });
});
