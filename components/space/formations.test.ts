import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FORMATIONS, PILLARS, STYLES } from '@/lib/art/mars-formations';
import { formations, pillars } from './formations';

const G = -320;
const group = formations(G);

describe('the formations as drawn', () => {
  it('draws every one where it stands, with a lighter copy for far off', () => {
    expect(group.children).toHaveLength(FORMATIONS.length);
    group.children.forEach((o, i) => {
      const f = FORMATIONS[i];
      const lod = o as THREE.LOD;
      expect(lod.userData.formation).toBe(f.kind);
      expect(lod.position.toArray()).toEqual([f.x, G, f.z]);
      const size = lod.levels.map((l) => {
        const g = (l.object as THREE.Mesh).geometry;
        return g.index?.count ?? g.attributes.position.count;
      });
      expect(size[1]).toBeLessThan(size[0]);
      const g = (lod.levels[0].object as THREE.Mesh).geometry;
      g.computeBoundingBox();
      const box = g.boundingBox as THREE.Box3;
      // It goes down under the sand and stays inside its own box.
      expect(box.min.y).toBeLessThan(0);
      expect(box.max.x).toBeLessThanOrEqual(STYLES[f.kind].half[0] + 40);
      expect(box.max.y).toBeGreaterThan(30);
    });
  });

  it('works out shade in the hollows and marks where the foot is sand', () => {
    for (const o of group.children) {
      const g = ((o as THREE.LOD).levels[0].object as THREE.Mesh).geometry;
      const { aBake, uv, position } = g.attributes;
      expect(aBake.count).toBe(position.count);
      expect(uv.count).toBe(position.count);
      let [low, high, sand] = [1, 0, 0];
      for (let i = 0; i < aBake.count; i++) {
        low = Math.min(low, aBake.getX(i));
        high = Math.max(high, aBake.getX(i));
        if (uv.getX(i) > 1.5) sand++;
        expect(aBake.getW(i)).toBe(0);
      }
      expect(low).toBeLessThan(0.75);
      expect(high).toBeGreaterThan(0.9);
      expect(sand).toBeGreaterThan(0);
    }
  });

  it('builds the basalt as six-sided pillars, dark where they crowd', () => {
    const g = pillars();
    const { position: p, aBake } = g.attributes;
    expect(p.count).toBeGreaterThan(PILLARS.length * 6 * 12);
    const top = Math.max(...PILLARS.map((q) => q.h));
    g.computeBoundingBox();
    expect((g.boundingBox as THREE.Box3).max.y).toBeLessThan(top + 4);
    expect(Math.min(...Array.from({ length: p.count }, (_, i) => aBake.getX(i)))).toBeLessThan(0.4);
  });
});
