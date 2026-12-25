import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  type Boarder,
  type Boarding,
  CRAWL_TIME,
  LEAP_TIME,
  newBoarding,
} from '@/lib/art/boarders';
import { boardersView, hullAt } from './boarders';

/** A flat ship 6 across and 8 long, its deck 1 up, somewhere out in space. */
function ship() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(6, 2, 8), new THREE.MeshStandardMaterial()));
  g.position.set(500, 40, -300);
  g.updateMatrixWorld(true);
  return g;
}
const one = (o: Partial<Boarder>): Boarding => ({
  ...newBoarding(),
  list: [
    {
      id: 7,
      kind: 'mason',
      phase: 'gnaw',
      t: 1,
      from: [480, 90, -300],
      vel: [0, 0, 0],
      part: 'engine',
      at: [1, -2],
      start: [0, 0],
      grip: 1,
      bite: 0.5,
      ...o,
    },
  ],
});

describe('aliens drawn on the ship', () => {
  it('finds the top of the hull, and draws in to it from beyond its edge', () => {
    expect(hullAt(ship(), 1, 1).at.toArray()).toEqual([1, expect.closeTo(1), 1]);
    const edge = hullAt(ship(), 5, 0).at;
    expect(edge.x).toBeLessThanOrEqual(3);
    expect(edge.y).toBeCloseTo(1);
  });

  it('stands them on it, and goes with it when it turns over', () => {
    const v = boardersView(null);
    const g = ship();
    v.update(one({}), g, 1, 0.016);
    expect(v.where(7)?.distanceTo(new THREE.Vector3(501, 41, -302))).toBeLessThan(0.05);
    g.rotation.z = Math.PI;
    v.update(one({}), g, 1, 0.016);
    expect(v.where(7)?.y).toBeCloseTo(39);
    v.dispose();
  });

  it('brings them in from where they leapt to where they land, then across', () => {
    const v = boardersView(null);
    const g = ship();
    v.update(one({ phase: 'leap', t: 0 }), g, 1, 0.016);
    expect(v.where(7)?.x).toBeCloseTo(480);
    v.update(one({ phase: 'leap', t: LEAP_TIME }), g, 1, 0.016);
    expect(v.where(7)?.distanceTo(new THREE.Vector3(500, 41, -300))).toBeLessThan(0.05);
    v.update(one({ phase: 'crawl', t: CRAWL_TIME / 2 }), g, 1, 0.016);
    expect(v.where(7)?.z).toBeCloseTo(-301);
  });

  it('lets them fall away, and shows none when there is no fight', () => {
    const v = boardersView(null);
    const g = ship();
    v.update(one({}), g, 1, 0.016);
    v.update(one({ phase: 'thrown', t: 0.1, vel: [0, 30, 0] }), g, 1, 0.5);
    expect(v.where(7)?.y).toBeCloseTo(56);
    v.update(newBoarding(), g, 2, 0.016);
    expect(v.where(7)).toBeNull();
    v.update(null, g, 2, 0.016);
    expect(v.group.visible).toBe(false);
  });
});
