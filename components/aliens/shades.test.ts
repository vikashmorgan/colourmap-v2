import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ALIENS, alienHead } from './looks';
import type { Shades } from './shades';

const FINE = 0.3;
/** The points of what it wears alone: they come after the head's own. */
const worn = (who: 'twin' | 'trio', kind: Shades) => {
  const own = alienHead(who, FINE).attributes.position.count;
  const p = alienHead(who, FINE, kind).attributes.position as THREE.BufferAttribute;
  return Array.from({ length: p.count - own }, (_, i) => [
    p.getX(i + own),
    p.getY(i + own),
    p.getZ(i + own),
  ]);
};

describe('the glasses of the aliens', () => {
  for (const who of ['twin', 'trio'] as const)
    for (const kind of ['surf', 'speed', 'weld'] as const)
      it(`${kind} sit before the eyes of ${who}, and go back to its ears`, () => {
        const all = worn(who, kind);
        expect(all.length).toBeGreaterThan(100);
        expect(all.length).toBeLessThan(4000);
        const x = 'lone' in ALIENS[who].face ? 0 : 0.043;
        expect(all.some(([a, b, c]) => Math.hypot(a - x, b - 0.014) < 0.04 && c > 0.07)).toBe(true);
        expect(Math.min(...all.map(([, , c]) => c))).toBeLessThan(0);
        // The same on both sides.
        const [left, right] = [
          Math.min(...all.map((q) => q[0])),
          Math.max(...all.map((q) => q[0])),
        ];
        expect(left + right).toBeCloseTo(0, 2);
        // The mouth stays free: they are in a good mood.
        for (const [, b, c] of all) if (c > 0.05) expect(b).toBeGreaterThan(-0.045);
      });
});
