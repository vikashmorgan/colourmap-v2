import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FLOATING, SKULL_TONES, type SkullName, skullHead } from './skulls';

const boxOf = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o, true);

describe('skulls of the Scavengers', () => {
  it.each(Object.keys(SKULL_TONES) as SkullName[])('%s is the size of a head', (name) => {
    const h = skullHead(name, null, false);
    h.update(0);
    const s = boxOf(h.group).getSize(new THREE.Vector3());
    expect(s.y).toBeGreaterThan(0.2);
    expect(Math.max(s.x, s.y, s.z)).toBeLessThan(0.45);
    h.dispose();
  });

  it('leaves air under a floating one, and gives the other a neck', () => {
    // A body begins 0.215 under the middle of a head.
    for (const name of Object.keys(SKULL_TONES) as SkullName[]) {
      const h = skullHead(name, null, false);
      let low = 9;
      for (let t = 0; t < 4; t += 0.5) {
        h.update(t);
        low = Math.min(low, boxOf(h.group).min.y);
      }
      if (FLOATING.has(name)) expect(low).toBeGreaterThan(-0.19);
      else expect(low).toBeLessThan(-0.2);
      h.dispose();
    }
  });
});
