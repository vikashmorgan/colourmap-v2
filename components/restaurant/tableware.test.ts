import { describe, expect, it } from 'vitest';
import { Kit, place } from '@/components/lake/kit';
import {
  ashtray,
  bread,
  candle,
  carafe,
  cards,
  cigar,
  FLAME,
  fork,
  knife,
  ledger,
  POINT,
  pasta,
  pencil,
  plate,
  stakes,
  wineGlass,
} from './tableware';

const at = place(0, 0, 0);
const boxOf = (draw: (k: Kit) => void) => {
  const k = new Kit(false);
  draw(k);
  const g = k.done();
  g.computeBoundingBox();
  return g.boundingBox as NonNullable<typeof g.boundingBox>;
};

describe('what stands on the tables', () => {
  it.each([
    ['plate', (k: Kit) => plate(k, at), 0.005, 0.06],
    ['pasta', (k: Kit) => pasta(k, at), 0.03, 0.14],
    ['wine glass', (k: Kit) => wineGlass(k, k, at), 0.12, 0.26],
    ['carafe', (k: Kit) => carafe(k, k, at), 0.15, 0.34],
    ['bread', (k: Kit) => bread(k, at), 0.04, 0.2],
    ['candle', (k: Kit) => candle(k, at), FLAME - 0.06, FLAME + 0.08],
    ['ashtray', (k: Kit) => ashtray(k, at), 0.01, 0.1],
    ['ledger', (k: Kit) => ledger(k, at), 0.01, 0.05],
    ['stakes', (k: Kit) => stakes(k, at), 0.005, 0.1],
  ] as const)('a %s stands on the cloth, as big as a real one', (_, draw, low, high) => {
    const b = boxOf(draw);
    expect(b.min.y).toBeGreaterThan(-0.03);
    expect(b.max.y).toBeGreaterThan(low);
    expect(b.max.y).toBeLessThan(high);
  });

  it('has a pencil whose point is where the hand expects it', () => {
    expect(boxOf((k) => pencil(k, at)).min.y).toBeCloseTo(-POINT);
  });

  it('has things for a hand', () => {
    for (const draw of [
      (k: Kit) => fork(k, at),
      (k: Kit) => knife(k, at),
      (k: Kit) => cigar(k, at),
      (k: Kit) => cards(k, at),
    ]) {
      const b = boxOf(draw);
      expect(b.max.distanceTo(b.min)).toBeGreaterThan(0.05);
      expect(b.max.distanceTo(b.min)).toBeLessThan(0.4);
    }
  });

  it('leaves a smaller heap of pasta with every mouthful', () => {
    const strands = [0.2, 0.6, 1].map((left) => {
      const k = new Kit(false);
      pasta(k, at, 20, left);
      return k.done().getAttribute('position').count;
    });
    expect(strands[0]).toBeLessThan(strands[1]);
    expect(strands[1]).toBeLessThan(strands[2]);
  });
});
