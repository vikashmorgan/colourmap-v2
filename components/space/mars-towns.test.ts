import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { marsTowns } from './mars-towns';

describe('the three towns together', () => {
  it('stands the cliff city, the crater city and the mesa towns on the floor', () => {
    const { group } = marsTowns(-320);
    expect(group.position.y).toBe(-320);
    expect(group.userData.marsTowns).toBe(true);
    for (const key of ['cliffCity', 'crater', 'mesas'])
      expect(group.children.filter((c) => c.userData[key])).toHaveLength(1);
    let meshes = 0;
    group.traverse((o) => {
      if (o instanceof THREE.Mesh) meshes++;
    });
    expect(meshes).toBeLessThan(40);
  });
});
