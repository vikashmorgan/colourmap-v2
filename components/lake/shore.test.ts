import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { shoreAt } from '@/lib/art/jack-lake';
import { skin } from './kit';
import { palmSpots, palms, villas } from './shore';

describe('the shore of the lake', () => {
  it('has palms on the sand, none in your way or before the first look', () => {
    const spots = palmSpots();
    expect(spots.length).toBeGreaterThan(50);
    for (const [x, z] of spots) {
      expect(shoreAt(x, z)).toBeLessThanOrEqual(-3);
      if (z > 40) expect(Math.abs(x)).toBeGreaterThanOrEqual(24);
    }
  });

  it('draws them in two goes', () => {
    const g = palms();
    expect(g.children).toHaveLength(2);
    const n = g.children.reduce((s, m) => s + (m as THREE.InstancedMesh).count, 0);
    expect(n).toBe(palmSpots().length);
  });

  it('has a few quiet houses far behind, and no city', () => {
    const b = new THREE.Box3().setFromObject(villas(skin(null, false)));
    expect(b.max.z).toBeLessThan(-50);
    expect(b.max.y).toBeLessThan(25);
  });
});
