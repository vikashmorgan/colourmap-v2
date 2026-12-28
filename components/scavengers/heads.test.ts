import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PAINT, SCAVENGER_HEADS, type ScavengerName } from './heads';

describe('heads of the Scavengers', () => {
  it.each(Object.keys(SCAVENGER_HEADS) as ScavengerName[])('%s is the size of a head', (name) => {
    const h = SCAVENGER_HEADS[name](PAINT[name], null, false);
    h.update(1);
    const s = new THREE.Box3().setFromObject(h.group, true).getSize(new THREE.Vector3());
    expect(s.y).toBeGreaterThan(0.25);
    expect(Math.max(s.x, s.y, s.z)).toBeLessThan(0.62);
    h.dispose();
  });
});
