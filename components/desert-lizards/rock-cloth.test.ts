import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { RISE, RockCloth, rockAt, rockClothMaterial } from './rock-cloth';

const floor = () => 2;
const material = rockClothMaterial();
const box = (c: RockCloth) =>
  new THREE.Box3().setFromBufferAttribute(
    c.mesh.geometry.attributes.position as THREE.BufferAttribute,
  );

describe('a cloth that looks like a rock', () => {
  it('is high in the middle and lies on the sand all round, no two alike', () => {
    expect(rockAt(0, 0, 1)[1]).toBeGreaterThan(0.8);
    for (const [u, v] of [
      [1, 0],
      [0, -1],
      [-1, 1],
    ])
      expect(rockAt(u, v, 1)[1]).toBeLessThan(0.25);
    expect(rockAt(0.3, 0.2, 1)).not.toEqual(rockAt(0.3, 0.2, 2));
  });

  it('lies still until he stands up, and then flies off him and stays lying', () => {
    const c = new RockCloth(material, 1, 1, false);
    expect(c.mesh.visible).toBe(false);
    c.lay([5, 6], 0, floor);
    expect(c.mesh.position.toArray()).toEqual([5, 2, 6]);
    const rock = box(c);
    c.step(0.5, null);
    expect(box(c)).toEqual(rock);
    c.t = 0;
    let top = 0;
    for (let t = 0; t < RISE.still + 0.2; t += 1 / 30) {
      const up = Math.min(1, t / RISE.up);
      c.step(1 / 30, { feet: -1.4 * (1 - up), top: 0.9 + 1.4 * up });
      top = Math.max(top, box(c).max.y);
    }
    expect(top).toBeGreaterThan(rock.max.y + 1);
    const lying = box(c);
    // Flat on the sand, and away from where he stands.
    expect(lying.max.y).toBeLessThan(1);
    expect(lying.getCenter(new THREE.Vector3()).setY(0).length()).toBeGreaterThan(0.8);
    expect(lying.min.y).toBeGreaterThanOrEqual(0);
    c.step(0.5, null);
    expect(box(c)).toEqual(lying);
    c.hide();
    expect([c.mesh.visible, c.t]).toEqual([false, null]);
    c.dispose();
  });
});
