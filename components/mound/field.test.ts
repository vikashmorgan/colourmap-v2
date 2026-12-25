import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MOUND_FIELD } from '@/lib/art/mound-hunt';
import { MOUNDS, moundField } from './field';

describe('the mounds from far off', () => {
  it('stand on the sand at their spot, in one drawing', () => {
    const m = moundField();
    expect(m.position.toArray()).toEqual([MOUND_FIELD.x, MOUND_FIELD.y, MOUND_FIELD.z]);
    const box = new THREE.Box3().setFromObject(m);
    expect(box.min.y).toBeLessThan(MOUND_FIELD.y);
    expect(box.max.y).toBeGreaterThan(MOUND_FIELD.y + 90);
    expect((m.material as THREE.Material).userData.air).toBe(true);
    // Level sand under every one of them.
    for (const a of MOUNDS)
      expect(Math.hypot(a.x, a.z) + 20 * a.size).toBeLessThanOrEqual(MOUND_FIELD.r + 25);
  });

  it('leaves out the great one at its own foot, where it is drawn finer', () => {
    const [all, others] = [moundField(), moundField(false)].map(
      (m) => m.geometry.attributes.position.count,
    );
    expect(others).toBeCloseTo((all * (MOUNDS.length - 1)) / MOUNDS.length, -1);
  });
});
