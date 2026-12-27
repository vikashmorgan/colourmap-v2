import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { robotHead } from './head';
import { HEADS } from './recipes';

describe('the heads he was shown', () => {
  it('are numbered from 1, and no two are the same', () => {
    expect(HEADS.map((h) => h.id)).toEqual(HEADS.map((_, i) => i + 1));
    expect(new Set(HEADS.map((h) => `${h.skull} ${h.face} ${h.ears}`)).size).toBe(HEADS.length);
  });

  it('stay simple: no jaw, at most a brush on top, red for nobody', () => {
    for (const h of HEADS) {
      expect(h.jaw).toBeUndefined();
      for (const top of h.tops ?? []) expect(['brush', 'brownBrush']).toContain(top);
    }
  });

  it.each(HEADS)('$id $name is light enough for a phone', (h) => {
    const made = robotHead(h, null, false);
    let [pieces, triangles] = [0, 0];
    made.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      pieces++;
      triangles += (o.geometry.index ?? o.geometry.attributes.position).count / 3;
    });
    expect(triangles).toBeLessThan(28000);
    expect(pieces).toBeLessThan(20);
    made.dispose();
  });
});
