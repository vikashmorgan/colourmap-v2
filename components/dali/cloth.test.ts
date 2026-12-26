import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { daliCloth } from './cloth';

describe("Dalí's cloth", () => {
  it('weaves suns and stripes that repeat, in more than one colour', () => {
    const m = daliCloth(null);
    for (const cloth of [m.vest, m.trousers, m.lining]) {
      const map = cloth.map as THREE.DataTexture;
      expect(map.wrapS).toBe(THREE.RepeatWrapping);
      const px = map.image.data as Uint8Array;
      const reds = new Set<number>();
      for (let i = 0; i < px.length; i += 4) reds.add(px[i]);
      expect(reds.size).toBeGreaterThan(1);
    }
  });

  it('is velvet outside and gold silk inside', () => {
    const m = daliCloth(null);
    expect(m.outside.side).not.toBe(m.lining.side);
    expect(m.painted.vertexColors).toBe(true);
  });
});
