import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { robotHead } from './head';

describe.each(['rider', 'space'] as const)('the %s helmet', (helmet) => {
  const { group } = robotHead({ helmet, neck: 'bellows', tone: 'ochre' }, null, false);
  const ray = (from: THREE.Vector3, to: THREE.Vector3) => {
    group.updateMatrixWorld(true);
    const hits = new THREE.Raycaster(from, to.clone().sub(from).normalize()).intersectObject(group);
    return (hits[0]?.object as THREE.Mesh | undefined)?.material as
      | THREE.MeshPhysicalMaterial
      | undefined;
  };

  it('is round, a little bigger than a head, and reaches down to the neck', () => {
    const box = new THREE.Box3().setFromObject(group, true);
    const [w, h] = [box.max.x - box.min.x, box.max.y - box.min.y];
    expect(w).toBeGreaterThan(0.22);
    expect(w).toBeLessThan(0.35);
    expect(h).toBeGreaterThan(0.3);
    expect(box.max.y).toBeLessThan(0.19);
  });

  it('has one black glass in front, and paint everywhere else', () => {
    const middle = new THREE.Vector3(0, 0.03, 0);
    for (const a of [-0.9, -0.5, 0, 0.5, 0.9]) {
      const m = ray(new THREE.Vector3(Math.sin(a), 0.03, Math.cos(a)), middle);
      expect(m?.clearcoat).toBe(1);
    }
    expect(ray(new THREE.Vector3(0, 0.05, -1), middle)?.clearcoat).toBeFalsy();
    expect(ray(new THREE.Vector3(0, 1, 0), middle)?.clearcoat).toBeFalsy();
  });
});

describe("the old racers' helmet", () => {
  const { group } = robotHead({ helmet: 'racer', neck: 'bellows', tone: 'ochre' }, null, false);

  it('goes over a whole head, with a peak and a chin guard before it', () => {
    const box = new THREE.Box3().setFromObject(group, true);
    expect(box.max.x - box.min.x).toBeGreaterThan(0.24);
    expect(box.max.x - box.min.x).toBeLessThan(0.36);
    expect(box.max.z).toBeGreaterThan(-box.min.z - 0.03);
    expect(box.max.y).toBeLessThan(0.21);
  });

  it('has one bar of light in it, the whole width of the glass', () => {
    const wide: number[] = [];
    group.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshBasicMaterial)) return;
      if (o.material.blending === THREE.AdditiveBlending) return;
      const box = new THREE.Box3().setFromObject(o, true);
      wide.push(box.max.x - box.min.x);
    });
    expect(Math.max(...wide)).toBeGreaterThan(0.12);
  });
});
