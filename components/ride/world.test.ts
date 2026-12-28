import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Slices } from '@/components/space/slices';
import { Ground } from './ground';
import { looseRocks, rideWorld } from './world';

describe('the loose rocks of the ride', () => {
  it('are walls where each one is drawn, as wide as it is', () => {
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1), undefined, 2);
    const at = (x: number, z: number, k: number) =>
      new THREE.Matrix4().makeScale(k, k, k).setPosition(x, 0, z);
    mesh.setMatrixAt(0, at(10, 20, 4));
    mesh.setMatrixAt(1, at(-5, 7, 1));
    const rocks = looseRocks(new THREE.Group().add(mesh));
    expect(rocks.map((r) => [r.x, r.z])).toEqual([
      [10, 20],
      [-5, 7],
    ]);
    expect(rocks[0].r).toBeCloseTo(3, 1);
    expect(rocks[1].r).toBeCloseTo(0.75, 1);
  });
});

describe('the dunes made in turns', () => {
  it('are whole at the end, on the same ground as made at once', { timeout: 60_000 }, () => {
    const making = new Slices(rideWorld);
    let turns = 0;
    for (; !making.done; turns++) making.next();
    const world = making.finish();
    expect(turns).toBeGreaterThan(10);
    expect(world.group.getObjectByName('eggs')).toBeDefined();
    const ground = new Ground();
    for (const [x, z] of [
      [0, 0],
      [310, -40],
      [-120, 260],
    ])
      expect(world.ground.floor(x, z)).toBe(ground.floor(x, z));
  });
});
