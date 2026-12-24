import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HULL_MATERIAL } from '@/components/drive/vehicles';
import { HULL_HALF } from '@/lib/art/space';
import { carrier } from './capital-ships';
import { carrierHull, cowl, HALO_ENGINES, haloHull, loft, ringHull } from './carrier-hulls';
import { Forge } from './copper';

const levels = (g: THREE.Object3D) => {
  let lod: THREE.LOD | null = null;
  g.traverse((o) => {
    if (o instanceof THREE.LOD) lod = o;
  });
  return (lod as unknown as THREE.LOD).levels.map((l) => l.object);
};
const triangles = (g: THREE.Object3D) => {
  let n = 0;
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) n += (o.geometry.index?.count ?? 0) / 3;
  });
  return n;
};

describe('the great motherships in copper', () => {
  const halo = carrierHull(haloHull, null);
  const ring = carrierHull(ringHull, null);

  it('draws a closed skin that faces out, whichever way its slices run', () => {
    for (const way of [1, -1]) {
      const f = new Forge();
      const slice = (z: number, r: number) => ({
        at: new THREE.Vector3(0, 0, z * way),
        side: new THREE.Vector3(r, 0, 0),
        up: new THREE.Vector3(0, r, 0),
      });
      loft(f, [slice(0, 10), slice(20, 14), slice(40, 10)], 'copper');
      const g = f.finish(new THREE.Vector3(0, 1, 0), [], [], new THREE.MeshStandardMaterial());
      const { position: p, normal: n } = (g.children[0] as THREE.Mesh).geometry.attributes;
      for (let i = 0; i < p.count; i++)
        expect(p.getX(i) * n.getX(i) + p.getY(i) * n.getY(i)).toBeGreaterThan(0);
    }
  });

  it('gives the Halo a round hull and stern: as far out on every side, seen from behind', () => {
    const [near] = levels(halo.group);
    near.updateWorldMatrix(true, true);
    const reach = new Array(12).fill(0);
    const p = new THREE.Vector3();
    near.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o.material.name !== HULL_MATERIAL) return;
      const at = o.geometry.attributes.position;
      for (let i = 0; i < at.count; i++) {
        p.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld);
        // The shoulder, just ahead of where the stern closes.
        if (Math.abs(p.z + 0.68 * HULL_HALF + 52) > 6 || Math.hypot(p.x, p.y) > 90) continue;
        const k = Math.floor((Math.atan2(p.y, p.x) / (2 * Math.PI) + 1) * 12) % 12;
        reach[k] = Math.max(reach[k], Math.hypot(p.x, p.y));
      }
    });
    expect(Math.min(...reach)).toBeGreaterThan(60);
    expect(Math.max(...reach) / Math.min(...reach)).toBeLessThan(1.1);
  });

  it('keeps both light on a phone, with a coarse copy for far away', () => {
    for (const hull of [halo, ring]) {
      const [near, far] = levels(hull.group).map(triangles);
      expect(near).toBeLessThan(200_000);
      expect(far).toBeLessThan(25_000);
    }
  });

  it('lets the copper weather with the ship, and lights a flame at every engine', () => {
    for (const hull of [halo, ring]) {
      let hulls = 0;
      hull.group.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material.name === HULL_MATERIAL) hulls++;
      });
      expect(hulls).toBe(2);
    }
    const v = carrier('halo', null);
    let flames = 0;
    v.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.geometry instanceof THREE.ConeGeometry) flames++;
    });
    expect(flames).toBe(HALO_ENGINES.length * 2);
    v.update(3);
  });

  it('builds a cowl with its light in the throat', () => {
    const f = new Forge();
    cowl(f, 12);
    expect(f.spills).toHaveLength(1);
  });
});
