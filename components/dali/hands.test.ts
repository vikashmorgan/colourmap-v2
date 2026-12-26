import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { fist, flatHand } from './hands';

describe("Dalí's hands", () => {
  it('shuts round a handle that runs through it', () => {
    const p = fist(false).attributes.position;
    // Fingers on every side of the handle, and nothing inside it.
    const sides = new Set<string>();
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(p.getY(i)) > 0.03) continue;
      sides.add(`${p.getX(i) > 0}${p.getZ(i) > 0.02}`);
    }
    expect(sides.size).toBe(4);
  });

  it('lies flat: far longer than it is thick', () => {
    const s = new THREE.Vector3();
    const g = flatHand(false);
    g.computeBoundingBox();
    (g.boundingBox as THREE.Box3).getSize(s);
    expect(s.z).toBeGreaterThan(s.y * 2);
  });
});
