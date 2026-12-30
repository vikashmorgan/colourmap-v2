import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CALM_HEADS, CHROME, calmHead, RUST } from './calm-heads';

describe('plain faces', () => {
  it.each(CALM_HEADS)('%s sits on a neck, whole, and light enough for a phone', (name) => {
    const h = calmHead(name, name === 'slit' ? CHROME : RUST, null, false);
    h.update(1);
    const b = new THREE.Box3().setFromObject(h.group, true);
    // The neck reaches down into the body: no head of theirs floats.
    expect(b.min.y).toBeLessThan(-0.19);
    expect(b.max.y).toBeGreaterThan(0.12);
    expect(b.max.y).toBeLessThan(0.3);
    let triangles = 0;
    h.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const { index, attributes } = o.geometry as THREE.BufferGeometry;
      triangles += (index ?? attributes.position).count / 3;
      expect((attributes.position.array as Float32Array).every(Number.isFinite)).toBe(true);
    });
    expect(triangles).toBeLessThan(40_000);
    h.dispose();
  });
});
