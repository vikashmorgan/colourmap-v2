import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { shop } from './kit';
import { SKULL_KINDS, SKULLS } from './skulls';
import { TONES } from './tones';
import { TOP_KINDS, TOPS } from './tops';

const p = shop(null, false);

describe('the tops', () => {
  it.each(TOP_KINDS)('%s stands over the crown of every skull', (kind) => {
    for (const skull of SKULL_KINDS) {
      const g = new THREE.Group();
      TOPS[kind]({ p, g, t: TONES.rebel }, SKULLS[skull]);
      const box = new THREE.Box3().setFromObject(g, true);
      expect(box.max.y).toBeGreaterThan(0.1);
      expect(box.max.y).toBeLessThan(0.45);
    }
  });
});
