import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HELM_TONES, type HelmName, helmHead } from './helms';

describe('the robot heads of the Scavengers', () => {
  it.each(Object.keys(HELM_TONES) as HelmName[])('%s is a head, on a neck, facing forward', (n) => {
    const { group } = helmHead(n, null, false);
    group.updateMatrixWorld(true);
    const all = new THREE.Box3().setFromObject(group, true);
    // The neck goes down into the collar: no head floats.
    expect(all.min.y).toBeLessThan(-0.18);
    expect(all.min.y).toBeGreaterThan(-0.26);
    expect(all.max.y).toBeGreaterThan(0.12);
    expect(all.max.x - all.min.x).toBeGreaterThan(0.15);
    expect(all.max.x - all.min.x).toBeLessThan(0.42);
    expect(all.max.z).toBeGreaterThan(0.06);
    expect(all.max.z).toBeLessThan(0.2);
  });

  it('wears rust or dust, and no two share their paint', () => {
    const keys = (Object.keys(HELM_TONES) as HelmName[]).map((n) => {
      const met = new Set<string>();
      helmHead(n, null, false).group.traverse((m) => {
        if (m instanceof THREE.Mesh)
          for (const one of [m.material].flat()) met.add(one.customProgramCacheKey());
      });
      return [...met].some((k) => /-(rust|dust)$/.test(k));
    });
    expect(keys.every(Boolean)).toBe(true);
    expect(new Set(Object.values(HELM_TONES).map((t) => t.plate)).size).toBe(keys.length);
  });
});
