import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PAINT } from './heads';
import { LEADER_HEADS, leaderHead } from './leader-heads';

describe('heads for the leader', () => {
  it.each(LEADER_HEADS)('%s is the size of a head, whole, and light enough for a phone', (name) => {
    const h = leaderHead(name, PAINT.treads, null, false);
    h.update(1);
    const s = new THREE.Box3().setFromObject(h.group, true).getSize(new THREE.Vector3());
    expect(s.y).toBeGreaterThan(0.25);
    expect(Math.max(s.x, s.y, s.z)).toBeLessThan(0.62);
    let triangles = 0;
    h.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const { index, attributes } = o.geometry as THREE.BufferGeometry;
      triangles += (index ?? attributes.position).count / 3;
      expect((attributes.position.array as Float32Array).every(Number.isFinite)).toBe(true);
    });
    expect(triangles).toBeLessThan(60_000);
    h.dispose();
  });
});
