import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { JAW_KINDS, JAW_WINS, JAWS } from './jaws';
import { shop } from './kit';
import { SKULL_KINDS, SKULLS } from './skulls';
import { TONES } from './tones';

const p = shop(null, false);

describe('the jaws', () => {
  it('cuts an opening at the mouth and leaves the chin and the eyes alone', () => {
    for (const cut of Object.values(JAW_WINS)) {
      const open = cut(-0.07);
      expect(open(0.011, -0.07)).toBeLessThan(0);
      expect(open(0, -0.02)).toBeGreaterThan(0);
      expect(open(0, -0.105)).toBeGreaterThan(0);
    }
  });

  it("speaks in the robot's own light, and is dark for one without a light", () => {
    const lit = (t: (typeof TONES)[keyof typeof TONES]) => {
      const g = new THREE.Group();
      JAWS.voice({ p, g, t }, SKULLS.block.whole, SKULLS.block.mouth);
      let n = 0;
      g.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial) n++;
      });
      return n;
    };
    expect(lit(TONES.yellow)).toBe(7);
    expect(lit(TONES.pirate)).toBe(0);
  });

  it.each(JAW_KINDS)('%s sits under the face of every skull, in front', (kind) => {
    for (const skull of SKULL_KINDS) {
      const g = new THREE.Group();
      const k = SKULLS[skull];
      JAWS[kind]({ p, g, t: TONES.rebel }, k.whole, k.mouth);
      const box = new THREE.Box3().setFromObject(g, true);
      if (box.isEmpty()) continue; // only an opening in the skull
      expect(box.max.z).toBeGreaterThan(0.04);
      expect(box.min.y).toBeLessThan(k.mouth);
      expect(box.min.y).toBeGreaterThan(-0.2);
    }
  });
});
