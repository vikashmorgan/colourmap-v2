import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildRebel } from '@/components/mothership/rebels';
import { CANYON_CAST, type CanyonName } from './cast';

const NAMES = Object.keys(CANYON_CAST) as CanyonName[];
const build = (name: CanyonName) => {
  const { kind, choice } = CANYON_CAST[name];
  return buildRebel(kind, null, choice, false);
};
const triangles = (o: THREE.Object3D) => {
  let n = 0;
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    n += (m.geometry.index ?? m.geometry.attributes.position).count / 3;
  });
  return n;
};
/** Every number of every point, to see that none went missing. */
const sound = (o: THREE.Object3D) => {
  let ok = true;
  o.traverse((m) => {
    if (m instanceof THREE.Mesh)
      for (const v of m.geometry.attributes.position.array) ok &&= Number.isFinite(v);
  });
  return ok;
};

describe('the people of the canyon', () => {
  it('has Halo twice, the same but for the eye', () => {
    const colors = (['halo', 'ingot'] as const).map((n) => {
      const v = build(n);
      const all = new Set<string>();
      v.group.traverse((m) => {
        if (m instanceof THREE.Mesh)
          all.add((m.material as THREE.MeshPhysicalMaterial).color?.getHexString());
      });
      const count = triangles(v.group);
      v.dispose();
      return { all, count };
    });
    expect(colors[0].count).toBe(colors[1].count);
    expect(colors[0].all.has('f0925a')).toBe(false);
    expect(colors[1].all.has('f0925a')).toBe(true);
  });

  it.each(
    NAMES,
  )('%s stands and walks on the floor, whole, and light enough for a phone', (name) => {
    const v = build(name);
    for (const [t, walk] of [
      [0, 0],
      [0.3, 1],
      [0.8, 1],
    ]) {
      v.update(t, walk);
      const legs = new THREE.Box3().setFromObject(v.group, true);
      expect(Math.abs(legs.min.y)).toBeLessThan(0.1);
      expect(legs.max.y).toBeGreaterThan(1.9);
      expect(sound(v.group)).toBe(true);
    }
    expect(triangles(v.group)).toBeLessThan(150_000);
    v.dispose();
  });

  it.each(NAMES)('%s can ride and get off again', (name) => {
    const v = build(name);
    v.update(0, 0);
    v.ride({
      grip: new THREE.Vector3(0.3, 1.2, 0.6),
      yaw: 0,
      tilt: 0,
      up: 0,
      kick: 0,
      lean: 0.3,
      bank: 0,
    });
    v.group.updateMatrixWorld(true);
    expect(sound(v.group)).toBe(true);
    v.ride(null);
    v.update(1, 0);
    expect(Math.abs(new THREE.Box3().setFromObject(v.group, true).min.y)).toBeLessThan(0.1);
    v.dispose();
  });
});
