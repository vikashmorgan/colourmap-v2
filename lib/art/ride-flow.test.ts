import { describe, expect, it } from 'vitest';
import {
  FLOW_LASTS,
  fadeFlow,
  fadeSling,
  flowPace,
  HOP,
  hillPace,
  holdUp,
  hopOf,
  keepUp,
  MOST_FLOW,
  newFlow,
  offWall,
  SLING,
  swungOff,
  thrown,
  tumbled,
} from './ride-flow';

describe('a tumble', () => {
  it('goes over the front head on, and away from the rock when it is met from the side', () => {
    expect(thrown(0.9, 1)).toBe('over');
    expect(thrown(0.4, 1)).toBe('right');
    expect(thrown(0.4, -1)).toBe('left');
  });

  it('turns you once all the way round, and back to how you were', () => {
    expect(tumbled(null)).toEqual([0, 0]);
    for (const kind of ['over', 'left', 'right'] as const) {
      const sum = (u: number) => tumbled({ kind, u }).reduce((n, v) => n + Math.abs(v), 0);
      expect(sum(0)).toBe(0);
      expect(sum(1 / 3)).toBeCloseTo(Math.PI);
      expect(sum(1)).toBeCloseTo(Math.PI * 2);
    }
    expect(tumbled({ kind: 'over', u: 0.5 })[0]).toBeLessThan(0);
    expect(tumbled({ kind: 'left', u: 0.5 })[1]).toBeLessThan(0);
  });
});

describe('off a wall', () => {
  /** Up to `top` metres and down again in ten steps. */
  const swing = (top: number, worth = 1, across = 3) => {
    const f = newFlow();
    offWall(f, top, worth, across);
    let sum = 0;
    for (let i = 9; i >= 0; i--) sum += offWall(f, (top * i) / 10, worth, across);
    return { f, sum };
  };

  const first = (from: number, to: number) => {
    const f = newFlow();
    offWall(f, from, 1, 3);
    return offWall(f, to, 1, 3);
  };

  it('pays for each metre you come down, more from higher up, and never too much', () => {
    expect(swing(3).sum).toBe(0);
    expect(swing(8).sum).toBeGreaterThan(5);
    expect(swing(12).sum / 12).toBeGreaterThan(swing(8).sum / 8);
    expect(swing(60).sum).toBeLessThanOrEqual(SLING.most);
    expect(swing(12, 0).sum).toBe(0);
    expect(swing(12, 0.45).sum).toBeLessThan(swing(12).sum * 0.7);
    // A wall that ends beside you gives nothing.
    expect(swing(12, 1, 0).sum).toBe(0);
    // On a slower track it pays less.
    const f = newFlow();
    offWall(f, 12, 1, 3, 0.5);
    expect(offWall(f, 10, 1, 3, 0.5)).toBeCloseTo(0.5 * first(12, 10));
  });

  it('is told once at the bottom, and fades', () => {
    const { f, sum } = swing(12);
    expect(swungOff(f)).toBeCloseTo(sum);
    expect(swungOff(f)).toBe(0);
    fadeSling(f, SLING.lasts);
    expect(f.sling).toBeCloseTo(sum / Math.E, 1);
  });
});

describe('flow', () => {
  it('grows with each good thing up to a most, makes you faster, and fades one by one', () => {
    const f = newFlow();
    expect(flowPace(f)).toBe(1);
    for (let i = 0; i < MOST_FLOW + 3; i++) keepUp(f);
    expect(f.chain).toBe(MOST_FLOW);
    expect(flowPace(f)).toBeGreaterThan(1.05);
    expect(flowPace(f)).toBeLessThan(1.12);
    fadeFlow(f, FLOW_LASTS - 0.1);
    expect(f.chain).toBe(MOST_FLOW);
    fadeFlow(f, 0.2);
    expect(f.chain).toBe(MOST_FLOW - 1);
    for (let i = 0; i < 100; i++) fadeFlow(f, 1);
    expect(f.chain).toBe(0);
  });

  it('is kept going by a gate, which starts none', () => {
    const f = newFlow();
    holdUp(f);
    expect(f.chain).toBe(0);
    keepUp(f);
    fadeFlow(f, FLOW_LASTS - 1);
    holdUp(f);
    fadeFlow(f, 2);
    expect(f.chain).toBe(1);
  });

  it('jumps higher out of a deeper crouch', () => {
    expect(hopOf(0)).toBe(HOP.least);
    expect(hopOf(1)).toBe(HOP.most);
  });

  it('gains down a hill and loses up it, never much', () => {
    expect(hillPace(0)).toBe(1);
    expect(hillPace(-0.15)).toBeGreaterThan(1.05);
    expect(hillPace(0.15)).toBeLessThan(0.95);
    expect(hillPace(-1.5)).toBeCloseTo(1.14);
    expect(hillPace(1.5)).toBeCloseTo(0.9);
  });
});
