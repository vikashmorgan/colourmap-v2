import { describe, expect, it } from 'vitest';
import { Kit, place } from '@/components/lake/kit';
import {
  bottles,
  chair,
  drums,
  horn,
  LOOKS,
  microphone,
  piano,
  stool,
  table,
  tableLamp,
  tumbler,
} from './furniture';

const at = place(0, 0, 0);
const boxOf = (draw: (k: Kit) => void) => {
  const k = new Kit(false);
  draw(k);
  const g = k.done();
  g.computeBoundingBox();
  return g.boundingBox as NonNullable<typeof g.boundingBox>;
};

describe('the furniture of the bars', () => {
  it.each([
    ['chair', (k: Kit) => chair(k, at), 0.7, 1.1],
    ['stool', (k: Kit) => stool(k, at), 0.7, 0.95],
    ['table', (k: Kit) => table(k, at, { lamp: false }), 0.65, 0.8],
    ['piano', (k: Kit) => piano(k, at), 0.9, 1.6],
    ['drums', (k: Kit) => drums(k, at, LOOKS.oxblood), 0.7, 1.7],
    ['microphone', (k: Kit) => microphone(k, at), 1.4, 1.8],
  ] as const)('a %s stands on the floor, as high as a real one', (_, draw, low, high) => {
    const b = boxOf(draw);
    expect(b.min.y).toBeGreaterThan(-0.03);
    expect(b.max.y).toBeGreaterThan(low);
    expect(b.max.y).toBeLessThan(high);
  });

  it('puts a lamp on a table when asked', () => {
    const [bare, lit] = [false, true].map((lamp) => boxOf((k) => table(k, at, { lamp })));
    expect(lit.max.y).toBeGreaterThan(bare.max.y + 0.1);
  });

  it('lays a row of bottles along a shelf', () => {
    const b = boxOf((k) => bottles(k, at, 2, 1, 3));
    expect(b.min.y).toBeCloseTo(1, 1);
    expect(b.max.x - b.min.x).toBeGreaterThan(1.4);
    expect(b.max.x - b.min.x).toBeLessThan(2.3);
  });

  it('has small things for hands and tables', () => {
    for (const draw of [
      (k: Kit) => tumbler(k, at, 0, 0, 0),
      (k: Kit) => tableLamp(k, at),
      (k: Kit) => horn(k, at),
    ]) {
      const b = boxOf(draw);
      expect(b.max.distanceTo(b.min)).toBeGreaterThan(0.05);
      expect(b.max.distanceTo(b.min)).toBeLessThan(1.5);
    }
  });
});
