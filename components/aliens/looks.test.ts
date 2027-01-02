import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  ALIEN_NAMES,
  ALIENS,
  alienArm,
  alienColours,
  alienHead,
  SKINS,
  type SkinName,
} from './looks';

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

  it('can have the skin of another, and hair in the colours of that, never green', () => {
    const skins = Object.keys(SKINS) as SkinName[];
    expect(alienColours('quiff', 'red')).toMatchObject({ skin: '#c8443c', mood: 'smirk' });
    expect(alienColours('pine')).toBe(ALIENS.pine.face);
    const c = new THREE.Color();
    for (const who of ALIEN_NAMES)
      for (const skin of skins) {
        const g = alienHead(who, 0.1, undefined, skin);
        const { color, aLook } = g.attributes;
        let green = 0;
        for (let i = 0; i < color.count; i++) {
          // Skin and what grows on it; not eyes, gold and lamps.
          if (aLook.getX(i) !== 20 && aLook.getX(i) !== 23) continue;
          const { h, s, l } = c.fromBufferAttribute(color, i).getHSL({ h: 0, s: 0, l: 0 });
          if (s > 0.25 && l > 0.05 && h > 0.2 && h < 0.44) green++;
        }
        expect(green, `${who} ${skin}`).toBe(0);
      }
  }, 60_000);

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
