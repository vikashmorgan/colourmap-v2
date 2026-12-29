import { describe, expect, it } from 'vitest';
import { shop } from '@/components/robots/kit';
import { Hand, type HandShape } from './hands';

const p = shop(null, false);
const look = { plate: '#8f6a3c', joint: '#2a211c' };
const all = (k: number): HandShape => ({
  fingers: [0, 1, 2, 3].map(() => [k, k, k] as [number, number, number]),
  thumb: [k, k, k],
});

describe('a hand that can play', () => {
  it('curls each finger by itself', () => {
    const hand = new Hand(p, 1, look);
    hand.shape(all(0.1));
    const flat = [0, 1, 2, 3].map((i) => hand.tip(i).clone());
    const one = all(0.1);
    one.fingers[2] = [1, 1, 1];
    hand.shape(one);
    const moved = [0, 1, 2, 3].map((i) => hand.tip(i).distanceTo(flat[i]));
    expect(moved[2]).toBeGreaterThan(0.03);
    for (const i of [0, 1, 3]) expect(moved[i]).toBeLessThan(1e-6);
  });

  it('is mirrored: left and right are the same hand the other way round', () => {
    const [left, right] = ([1, -1] as const).map((side) => {
      const h = new Hand(p, side, look);
      h.shape(all(0.6));
      return h.tip(0).clone();
    });
    expect(left.x).toBeCloseTo(-right.x);
    expect(left.y).toBeCloseTo(right.y);
    expect(left.z).toBeCloseTo(right.z);
  });
});
