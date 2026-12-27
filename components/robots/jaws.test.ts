import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { JAW_KINDS, JAWS } from './jaws';
import { shop } from './kit';
import { SKULL_KINDS, SKULLS } from './skulls';
import { TONES } from './tones';

const p = shop(null, false);

describe('the jaws', () => {
  it.each(JAW_KINDS)('%s sits under the face of every skull, in front', (kind) => {
    for (const skull of SKULL_KINDS) {
      const g = new THREE.Group();
      const k = SKULLS[skull];
      JAWS[kind]({ p, g, t: TONES.rebel }, k.whole, k.mouth);
      const box = new THREE.Box3().setFromObject(g, true);
      expect(box.max.z).toBeGreaterThan(0.04);
      expect(box.min.y).toBeLessThan(k.mouth);
      expect(box.min.y).toBeGreaterThan(-0.2);
    }
  });
});
