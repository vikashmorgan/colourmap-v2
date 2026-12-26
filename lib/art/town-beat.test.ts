import { describe, expect, it } from 'vitest';
import { townBeat } from './town-beat';

const times = Array.from({ length: 400 }, (_, i) => i * 0.1);

describe('the beat of a town’s lamps', () => {
  it('stays about full, so no lamp ever goes out or flares', () => {
    for (const side of ['rebel', 'pirate'] as const)
      for (const t of times) {
        expect(townBeat(side, t)).toBeGreaterThan(0.75);
        expect(townBeat(side, t)).toBeLessThan(1.25);
      }
  });

  it('is slow for the Rebels and hard for the Pirates', () => {
    const jump = (side: 'rebel' | 'pirate') =>
      Math.max(...times.map((t) => Math.abs(townBeat(side, t + 0.1) - townBeat(side, t))));
    expect(jump('rebel')).toBeLessThan(0.03);
    expect(jump('pirate')).toBeGreaterThan(0.15);
  });

  it('comes back to one breath for both', () => {
    for (const t of times) expect(townBeat('rebel', t, 1)).toBeCloseTo(townBeat('pirate', t, 1));
  });
});
