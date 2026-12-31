import { describe, expect, it } from 'vitest';
import { TRACKS } from './race-track';
import { SMALL_ROBOTS } from './small-robots';
import { GROUNDS, pressAt } from './space-race-fans';
import { doingNow, kidsAt, kidTo, OFF, RUN } from './space-race-kids';

const IDS = ['canyon', 'rally'] as const;
const calm = { film: false, clear: false, count: 3, racing: false, back: false };

describe('the little robots with the flags', () => {
  it('are real small robots, as many on each side, fewer on a phone', () => {
    const all = kidsAt();
    expect(all).toHaveLength(6);
    expect(kidsAt(true)).toHaveLength(4);
    for (const k of all) expect(SMALL_ROBOTS.some((r) => r.id === k.id)).toBe(true);
    expect(all.reduce((s, k) => s + Math.sign(k.front[1]), 0)).toBe(0);
  });

  it('stand before the first rider, between the fans, clear of the fires of the lights', () => {
    for (const id of IDS) {
      const first = -Math.min(...TRACKS[id].grid.map(([back]) => back));
      for (const { front } of kidsAt()) {
        expect(front[0]).toBeGreaterThan(first + 10);
        expect(front[0]).toBeLessThan(-14);
        expect(Math.abs(front[1])).toBeLessThan(pressAt(id, front[0]));
      }
    }
  });

  it('wait while the soldiers march in the canyon, and march themselves in the Rally', () => {
    expect(doingNow('canyon', { ...calm, film: true })).toBe('wait');
    expect(doingNow('rally', { ...calm, film: true })).toBe('march');
  });

  it('come to the front for the count, run at the last light, and go back once all are gone', () => {
    for (const id of IDS) {
      expect(doingNow(id, { ...calm, film: true, clear: true })).toBe('front');
      expect(doingNow(id, calm)).toBe('front');
      expect(doingNow(id, { ...calm, count: OFF - 0.01 })).toBe('off');
      expect(doingNow(id, { ...calm, racing: true })).toBe('off');
      expect(doingNow(id, { ...calm, racing: true, back: true })).toBe('back');
    }
  });

  it('are out of every lane before a rider can reach them', () => {
    for (const id of IDS) {
      const widest = Math.max(...TRACKS[id].lanes.map(Math.abs));
      kidsAt().forEach((k, i) => {
        const [along, left] = kidTo(id, k, i, 6, 'off', 0);
        expect(Math.sign(left)).toBe(Math.sign(k.front[1]));
        expect(Math.abs(left)).toBeGreaterThan(widest + 3);
        expect(Math.abs(left)).toBeLessThan(GROUNDS[id].back);
        // The way there: the first rider needs more than a third of a second after the go.
        const far = Math.hypot(along - k.front[0], left - k.front[1]);
        expect(far / RUN).toBeLessThan(OFF + 0.4);
      });
    }
  });
});
