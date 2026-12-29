import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import { CABIN, CABLE, CABLE_RUN } from '@/lib/art/space-canyon-cable';
import { canyonProfile, onCanyon } from '@/lib/art/space-canyon-land';
import { cableView } from './canyon-cable';

describe('the cable car', () => {
  const v = cableView();
  const part = (name: string) => {
    let found: THREE.Object3D | null = null;
    v.group.traverse((o) => {
      if (o.userData.canyon === name && !(o instanceof THREE.Mesh)) found ??= o;
    });
    if (!found) throw new Error(`no ${name}`);
    return found as THREE.Object3D;
  };
  const boxOf = (name: string) => {
    v.group.updateMatrixWorld(true);
    return new THREE.Box3().setFromObject(part(name));
  };

  it('has two houses with ropes, and one big cabin high over the way', () => {
    const way = MARS_GROUND + canyonProfile(CABLE.s, 0);
    expect(boxOf('cable').getSize(new THREE.Vector3()).length()).toBeGreaterThan(200);
    const cabin = boxOf('cabin');
    expect(cabin.getSize(new THREE.Vector3()).length()).toBeGreaterThan(CABIN.long);
    expect(cabin.min.y - way).toBeGreaterThan(40);
  });

  it('takes the cabin to the right when a rider comes out of the mine', () => {
    const off = () => {
      const c = boxOf('cabin').getCenter(new THREE.Vector3());
      return onCanyon(c.x, c.z).off;
    };
    v.update(40, null);
    v.update(0.02, CABLE_RUN.near - 1);
    v.update(0.02, CABLE_RUN.near + 1);
    const first = off();
    expect(first).toBeGreaterThan(5);
    v.update(4, CABLE_RUN.near + 100);
    expect(off()).toBeLessThan(first - 15);
  });
});
