import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import { canyonHalf, canyonProfile, onCanyon } from '@/lib/art/space-canyon-land';
import { sightsView } from './canyon-sights';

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

describe('the sights along the canyon', () => {
  const v = sightsView().group;

  it('stands on the desert floor, leaves the way free, and is light enough', () => {
    expect(v.position.y).toBe(MARS_GROUND);
    const { bad, tris } = inTheWay(v);
    expect(bad).toBe(0);
    expect(tris).toBeGreaterThan(30_000);
    expect(tris).toBeLessThan(500_000);
  });

  it('has all of them', () => {
    const names = new Set<string>();
    v.traverse((o) => {
      if (typeof o.userData.canyon === 'string') names.add(o.userData.canyon);
    });
    for (const n of [
      'scaffold',
      'catwalks',
      'headframe',
      'rails',
      'rocket',
      'double dome',
      'wreck camp',
    ])
      expect(names).toContain(n);
  });

  it('turns the windmill, faster in the storm', () => {
    const s = sightsView();
    const turned = (gale: number) => {
      const was = new Map<THREE.Object3D, number>();
      s.group.traverse((o) => was.set(o, o.rotation.z));
      s.update(gale, 0.5);
      return Math.max(...[...was].map(([o, z]) => o.rotation.z - z));
    };
    const calm = turned(0);
    expect(calm).toBeGreaterThan(0.1);
    expect(turned(1)).toBeGreaterThan(calm * 2);
  });
});
