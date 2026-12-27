import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CHAMBERS, detectiveGun, MUZZLE } from './detective-gun';

describe('the detective’s gun', () => {
  const triangles = (o: THREE.Object3D) => {
    let n = 0;
    o.traverse((m) => {
      if (m instanceof THREE.Mesh)
        n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
    });
    return n;
  };

  it('is a hand’s gun: small, light to draw, the light leaving at its mouth', () => {
    const { group, tip } = detectiveGun();
    expect(triangles(group)).toBeLessThan(6000);
    expect(tip.position.z).toBe(MUZZLE);
    group.children.at(-1)?.removeFromParent();
    const size = new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3());
    expect(size.z).toBeLessThan(0.45);
    expect(size.x).toBeLessThan(0.1);
  });

  it('turns its drum on by one chamber a shot, and swings it out to load', () => {
    const gun = detectiveGun();
    const crane = gun.group.children.find((c) => c.children.some((d) => d instanceof THREE.Group));
    const drum = crane?.children[0] as THREE.Object3D;
    gun.update(0, 0, 0);
    const start = drum.rotation.z;
    gun.update(1, 1, 0);
    expect(drum.rotation.z).toBeCloseTo(start);
    gun.update(0, 1, 0);
    expect(start - drum.rotation.z).toBeCloseTo((Math.PI * 2) / CHAMBERS);
    expect(crane?.rotation.z).toBeCloseTo(0);
    gun.update(0, 1, 1);
    expect(Math.abs(crane?.rotation.z ?? 0)).toBeGreaterThan(1);
  });
});
