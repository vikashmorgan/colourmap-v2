import { describe, expect, it } from 'vitest';
import { Kit, place, V } from '@/components/lake/kit';
import { POKER, POOL } from '@/lib/art/biker-bar';
import { card, cue, pokerTable, poolTable, pot } from './games';

const boxOf = (draw: (k: Kit) => void) => {
  const k = new Kit(false);
  draw(k);
  const g = k.done();
  g.computeBoundingBox();
  return g.boundingBox as NonNullable<typeof g.boundingBox>;
};
const at = place(0, 0, 0);

describe('what they play at', () => {
  it('stands a pool table on the floor, longer than it is wide', () => {
    const { min, max } = boxOf((k) => poolTable(k, at));
    expect(min.y).toBeCloseTo(0, 1);
    expect(max.y).toBeGreaterThan(POOL.high);
    expect(max.z - min.z).toBeGreaterThan((max.x - min.x) * 1.5);
  });

  it('lays the cards and what they play for on the table', () => {
    const soft = new Kit(false);
    const { min, max } = boxOf((k) => pokerTable(k, soft, at));
    expect(min.y).toBeCloseTo(0, 1);
    expect(max.y).toBeGreaterThan(POKER.high + 0.05);
    expect(soft.done().attributes.position.count).toBeGreaterThan(0);
  });

  it('reaches with a cue from its butt to its tip', () => {
    const { min, max } = boxOf((k) => cue(k, V(0, 1, 0), V(0, 1, 1.4)));
    expect(min.z).toBeCloseTo(0, 1);
    expect(max.z).toBeCloseTo(1.4, 1);
  });

  it('shows a card its sign only when it lies face up', () => {
    const points = (up: boolean) => {
      const k = new Kit(false);
      card(k, at, up, false);
      return k.done().attributes.position.count;
    };
    expect(points(true)).toBeGreaterThan(points(false));
  });

  it('makes a pot of the engine as high as asked', () => {
    expect(boxOf((k) => pot(k, at, 0.3, 0.7, 6)).max.y).toBeCloseTo(0.7);
  });
});
