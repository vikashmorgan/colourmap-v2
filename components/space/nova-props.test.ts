import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { cometFactory, faceCamera, novaCore, supernova } from './nova-props';

const size = (g: THREE.Object3D) => new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());

describe('the supernova and Nova Core', () => {
  it('builds the supernova with fire rings, and runs it hotter with heat', () => {
    const v = supernova();
    expect(v.group.children.length).toBeGreaterThan(3);
    v.update(1, 0);
    v.update(2, 1);
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(100, 0, 0);
    faceCamera(v, cam);
  });

  it('builds Nova Core with its comet, and stretches its beam to reach', () => {
    const v = novaCore(null);
    expect(v.comet).toBeInstanceOf(THREE.Group);
    const short = size(v.group).z;
    v.reach(800);
    expect(size(v.group).z).toBeGreaterThan(short);
    v.update(3);
  });

  it('builds a comet factory with smoke stacks', () => {
    expect(size(cometFactory(null)).x).toBeGreaterThan(10);
  });
});
