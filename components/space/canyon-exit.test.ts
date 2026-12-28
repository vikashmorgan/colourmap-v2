import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import { canyonHalf, canyonProfile, onCanyon } from '@/lib/art/space-canyon-land';
import { exitView } from './canyon-exit';

describe('the way out of the mine', () => {
  const v = exitView();

  it('stands on the desert floor with all its parts', () => {
    expect(v.position.y).toBe(MARS_GROUND);
    const names = new Set<string>();
    v.traverse((o) => {
      if (typeof o.userData.canyon === 'string') names.add(o.userData.canyon);
    });
    expect(names).toEqual(new Set(['mouth', 'broken']));
  });

  it('leaves the way free, and is light enough', () => {
    let tris = 0;
    v.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !o.geometry.attributes.aBake) return;
      const p = o.geometry.attributes.position;
      tris += (o.geometry.index?.count ?? p.count) / 3;
      for (let i = 0; i < p.count; i += 53) {
        const { s, off } = onCanyon(p.getX(i), p.getZ(i));
        const over = p.getY(i) - canyonProfile(s, off);
        // Below the sand, over the riders' heads, or beside them.
        if (over > 0.5 && over < 9) expect(Math.abs(off)).toBeGreaterThan(canyonHalf(s) - 1);
      }
    });
    expect(tris).toBeGreaterThan(5000);
    expect(tris).toBeLessThan(250000);
  });
});
