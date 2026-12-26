import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { drayHead, scalp } from './dray-head';
import { paints } from './paint';

describe("Dray's head", () => {
  it('grows hair over the crown and the nape, none on the face', () => {
    expect(scalp(0, 0.12, 0)).toBeGreaterThan(0);
    expect(scalp(0, 0.05, -0.1)).toBeGreaterThan(0);
    expect(scalp(0, 0, 0.09)).toBeLessThan(0);
  });

  it('has two eyes, and a beard that stays under them', () => {
    const g = drayHead(paints(null, false));
    const eyes = g.children.filter((o) => o.userData.eye);
    expect(eyes).toHaveLength(2);
    const beard = g.children[g.children.length - 1] as THREE.Mesh;
    const at = beard.geometry.attributes.position;
    let low = 0;
    for (let i = 0; i < at.count; i++) if (at.getY(i) < -0.03) low++;
    expect(low).toBeGreaterThan(at.count * 0.7);
  });
});
