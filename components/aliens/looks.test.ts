import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ALIEN_NAMES, ALIENS, alienArm, alienHead } from './looks';

const count = (g: THREE.BufferGeometry) => (g.index as THREE.BufferAttribute).count / 3;

describe('the aliens of the game', () => {
  it('are twelve, no two alike, and never the guitarist', () => {
    expect(ALIEN_NAMES).toHaveLength(12);
    const all = ALIEN_NAMES.map((n) => ALIENS[n]);
    expect(new Set(all.map((a) => a.nr)).size).toBe(12);
    expect(all.map((a) => a.nr)).not.toContain(47);
    expect(new Set(all.map((a) => a.paw)).size).toBe(5);
  });

  it('are mostly blue, two of them red, and none is green', () => {
    const hue = ALIEN_NAMES.map((n) => {
      const h = { h: 0, s: 0, l: 0 };
      new THREE.Color(ALIENS[n].face.skin).getHSL(h);
      return h.h * 360;
    });
    expect(hue.filter((h) => h < 20 || h > 340)).toHaveLength(2);
    for (const h of hue) expect(h < 20 || h > 180, `${h}`).toBe(true);
  });

  it('are light enough for the game', () => {
    for (const who of ALIEN_NAMES) {
      const at = (fine: number) => {
        const [l, r] = [1, -1].map((s) => alienArm(who, s as 1 | -1, 0.33, 'easy', fine));
        return [alienHead(who, fine), l.forearm, l.hand, r.forearm, r.hand]
          .map(count)
          .reduce((a, b) => a + b);
      };
      expect(at(0.3), who).toBeLessThan(20_000);
      expect(at(0.4), who).toBeLessThan(46_000);
    }
  }, 30_000);
});
