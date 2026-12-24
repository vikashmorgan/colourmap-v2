import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MINE } from '@/lib/art/deep-mine';
import { deepMine } from './deep-mine';
import { LIQUID, LIQUIDS, pour } from './deep-mine-skin';
import { harvestTerraces } from './harvest-terraces';

/** Where everything that can move is, as one list of numbers. */
const pose = (g: THREE.Object3D) => {
  const out: number[] = [];
  g.traverse((o) => {
    out.push(...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z);
  });
  return out;
};

describe('the deep mine and the harvest terraces', () => {
  it.each([
    ['mine', deepMine],
    ['terraces', harvestTerraces],
  ])(
    'the %s has machines that keep moving, and no broken points',
    (_, build) => {
      const view = build();
      view.update(1);
      const before = pose(view.group);
      view.update(3);
      const after = pose(view.group);
      expect(after.filter((v, i) => Math.abs(v - before[i]) > 1e-3).length).toBeGreaterThan(5);
      view.group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.computeBoundingSphere();
        expect(Number.isFinite(o.geometry.boundingSphere?.radius)).toBe(true);
      });
    },
    30_000,
  );

  it('goes down below the desert floor', () => {
    const box = new THREE.Box3().setFromObject(deepMine().group);
    expect(box.min.y).toBeLessThan(-MINE.deep);
  }, 30_000);

  it('pours one liquid everywhere at once, red unless told otherwise', () => {
    expect(LIQUID.uBody.value.toArray()).toEqual([...LIQUIDS.lava.body]);
    pour('amber');
    expect(LIQUID.uBody.value.toArray()).toEqual([...LIQUIDS.amber.body]);
    pour('lava');
    expect(LIQUID.uCrust.value).toBe(1);
  });
});
