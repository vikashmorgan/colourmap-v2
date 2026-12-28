import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import { canyonHalf, canyonProfile, onCanyon } from '@/lib/art/space-canyon-land';
import { furnacesView } from './canyon-furnaces';

/** How near the middle of the way a view comes, low over it. */
const inTheWay = (v: THREE.Object3D, ok = 0) => {
  let bad = 0;
  let tris = 0;
  v.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.geometry.attributes.aBake) return;
    const p = o.geometry.attributes.position;
    tris += (o.geometry.index?.count ?? p.count) / 3;
    for (let i = 0; i < p.count; i += 53) {
      const { s, off } = onCanyon(p.getX(i), p.getZ(i));
      const over = p.getY(i) - canyonProfile(s, off);
      if (over > 0.5 && over < 9 && Math.abs(off) < canyonHalf(s) - 1 - ok) bad++;
    }
  });
  return { bad, tris };
};

describe('the three blast furnaces', () => {
  const v = furnacesView();

  it('stands on the desert floor, leaves the way free, and is light enough', () => {
    expect(v.position.y).toBe(MARS_GROUND);
    const { bad, tris } = inTheWay(v);
    expect(bad).toBe(0);
    expect(tris).toBeGreaterThan(5_000);
    expect(tris).toBeLessThan(250_000);
  });

  it('stands high against the wall', () => {
    expect(new THREE.Box3().setFromObject(v).max.y - MARS_GROUND).toBeGreaterThan(50);
  });
});
