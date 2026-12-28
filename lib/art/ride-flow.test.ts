import { describe, expect, it } from 'vitest';
import {
  asks,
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
  stuntOf,
  swungOff,
  TRICK_NAMES,
  type TrickKind,
} from './ride-flow';

const pad = (over = {}) => ({ turn: 0, climb: 0, fire: false, ...over });

describe('tricks', () => {
  it('starts one on the press, not while the button is held', () => {
    const f = newFlow();
    expect(asks(f, pad({ fire: true }))).toBe('spin');
    expect(asks(f, pad({ fire: true }))).toBeNull();
    expect(asks(f, pad())).toBeNull();
    expect(asks(f, pad({ fire: true }))).toBe('spin');
  });

  it('goes the way you hold', () => {
    const first = (over: object) => asks(newFlow(), pad(over));
    expect(first({ climb: 1 })).toBe('back');
    expect(first({ climb: -1 })).toBe('front');
    // Down is the brake's key too.
    expect(first({ climb: -1, fire: true })).toBe('front');
    expect(first({ fire: true, turn: 1 })).toBe('right');
    expect(first({ fire: true, turn: -1 })).toBe('left');
    expect(first({ turn: 1 })).toBeNull();
  });

  it('turns you once all the way round, and back to how you were', () => {
    expect(stuntOf(null)).toEqual([0, 0, 0]);
    for (const kind of Object.keys(TRICK_NAMES) as TrickKind[]) {
      const sum = (u: number) => stuntOf({ kind, u }).reduce((n, v) => n + Math.abs(v), 0);
      expect(sum(0)).toBe(0);
      expect(sum(0.5)).toBeCloseTo(Math.PI);
      expect(sum(1)).toBeCloseTo(Math.PI * 2);
    }
    expect(stuntOf({ kind: 'back', u: 0.5 })[0]).toBeGreaterThan(0);
    expect(stuntOf({ kind: 'left', u: 0.5 })[2]).toBeLessThan(0);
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

  it('pays for each metre you come down, more from higher up, and never too much', () => {
    expect(swing(3).sum).toBe(0);
    expect(swing(8).sum).toBeGreaterThan(5);
    expect(swing(12).sum / 12).toBeGreaterThan(swing(8).sum / 8);
    expect(swing(60).sum).toBeLessThanOrEqual(SLING.most);
    expect(swing(12, 0).sum).toBe(0);
    expect(swing(12, 0.45).sum).toBeLessThan(swing(12).sum * 0.7);
    // A wall that ends beside you gives nothing.
    expect(swing(12, 1, 0).sum).toBe(0);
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
