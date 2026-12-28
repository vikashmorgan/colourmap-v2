import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import { canyonEdge, onCanyon } from '@/lib/art/space-canyon-land';
import { townView } from './canyon-town';

describe('the town in the canyon', () => {
  const v = townView();

  it('has homes, blocks of machinery and walks between them', () => {
    expect(v.position.y).toBe(MARS_GROUND);
    const names = new Set<string>();
    v.traverse((o) => {
      if (typeof o.userData.canyon === 'string') names.add(o.userData.canyon);
    });
    expect(names).toEqual(new Set(['homes', 'camps', 'works', 'walks']));
  });

  it('leaves the way free, and is light enough', () => {
    let tris = 0;
    v.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !o.geometry.attributes.aBake) return;
      const p = o.geometry.attributes.position;
      tris += (o.geometry.index?.count ?? p.count) / 3;
      for (let i = 0; i < p.count; i += 97) {
        const { s, off } = onCanyon(p.getX(i), p.getZ(i));
        expect(Math.abs(off)).toBeGreaterThan(canyonEdge(s) - 1);
      }
    });
    expect(tris).toBeGreaterThan(20_000);
    expect(tris).toBeLessThan(300_000);
  });
});
