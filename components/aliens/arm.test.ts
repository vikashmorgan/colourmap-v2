import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { alienForearm, alienHand, joints, PAWS, type PawKind } from './arm';

const TONE = { skin: '#2f6fc0', deep: '#16387e', pale: '#92bce8' };
const KINDS = Object.keys(PAWS) as PawKind[];
const box = (g: THREE.BufferGeometry) => {
  g.computeBoundingBox();
  return g.boundingBox as THREE.Box3;
};

describe('an alien’s arm', () => {
  it('has as many fingers as its kind, and a thumb on the side of the index finger', () => {
    for (const kind of KINDS)
      for (const side of [1, -1] as const) {
        const all = joints(PAWS[kind], side, 'easy');
        expect(all).toHaveLength(PAWS[kind].fingers + 1);
        const [index, last, thumb] = [all[0][0], all[PAWS[kind].fingers - 1][0], all.at(-1)];
        const tip = thumb?.[3].x ?? 0;
        expect(Math.abs(tip - index.x)).toBeLessThan(Math.abs(tip - last.x));
      }
  });

  it('has three or four fingers, whatever its kind', () => {
    for (const kind of KINDS) expect([3, 4]).toContain(PAWS[kind].fingers);
  });

  it('hangs with its thumb ahead and its palm inward, right and left', () => {
    for (const side of [1, -1] as const) {
      const b = box(alienHand('long', side, 'easy', TONE, 0.3));
      expect(b.max.z).toBeGreaterThan(-b.min.z);
      expect(b.min.y).toBeLessThan(-0.15);
      // The fingers bend toward the body.
      expect(side > 0 ? -b.min.x : b.max.x).toBeGreaterThan(side > 0 ? b.max.x : -b.min.x);
    }
  });

  it('closes round something upright ahead of the wrist', () => {
    const g = alienHand('pads', -1, 'gun', TONE, 0.3);
    const p = g.attributes.position;
    let near = 1;
    for (let i = 0; i < p.count; i++)
      if (Math.abs(p.getY(i)) < 0.03)
        near = Math.min(near, Math.hypot(p.getX(i), p.getZ(i) - 0.098));
    expect(near).toBeGreaterThan(0.012);
    expect(near).toBeLessThan(0.05);
    expect(box(g).max.z).toBeGreaterThan(0.12);
  });

  it('is thick under the elbow and thin at the wrist', () => {
    for (const kind of KINDS) {
      const p = alienForearm(kind, 1, 0.33, TONE, 0.3).attributes.position;
      const wide = (y0: number, y1: number) => {
        let w = 0;
        for (let i = 0; i < p.count; i++)
          if (p.getY(i) > y0 && p.getY(i) < y1) w = Math.max(w, Math.abs(p.getZ(i)));
        return w;
      };
      expect(wide(-0.12, -0.06), kind).toBeGreaterThan(wide(-0.33, -0.3) * 1.5);
    }
  });
});
