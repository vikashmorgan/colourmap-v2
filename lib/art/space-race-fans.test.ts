import { describe, expect, it } from 'vitest';
import { TRACKS } from './race-track';
import { BANNERS, CROWD, fansAt, GROUNDS, PARADE, paradeAt } from './space-race-fans';

const IDS = ['canyon', 'rally'] as const;

describe('the fans at the start of a race on Mars', () => {
  it('are a crowd on both sides, with flags and red smoke, fewer on a phone', () => {
    for (const id of IDS) {
      const all = fansAt(id);
      expect(all.length).toBeGreaterThan(150);
      for (const side of [1, -1]) {
        const here = all.filter((f) => Math.sign(f.close[1]) === side);
        expect(here.length).toBeGreaterThan(70);
        expect(here.filter((f) => f.flag).length).toBeGreaterThan(8);
        expect(here.filter((f) => f.torch).length).toBeGreaterThan(4);
      }
      expect(fansAt(id, true).length).toBeLessThan(all.length / 2);
    }
  });

  it('are the same people every time', () => {
    expect(fansAt('canyon')).toEqual(fansAt('canyon'));
  });

  it('leave the riders their room on the grid, and the whole way later', () => {
    for (const id of IDS) {
      const track = TRACKS[id];
      const widest = Math.max(...track.lanes.map(Math.abs));
      for (const f of fansAt(id)) {
        expect(Math.abs(f.close[1])).toBeGreaterThan(widest + 3);
        expect(Math.abs(f.back[1])).toBeGreaterThanOrEqual(GROUNDS[id].back);
        expect(f.close[0]).toBeGreaterThan(CROWD.from - 3);
        // To the same side: nobody crosses the way.
        expect(Math.sign(f.back[1])).toBe(Math.sign(f.close[1]));
        for (const [s, o, r] of GROUNDS[id].clear)
          expect(Math.hypot(f.close[0] - s, f.close[1] - o)).toBeGreaterThanOrEqual(r);
      }
    }
  });

  it('puts banners on both sides, for a rider of that race too', () => {
    for (const id of IDS) expect(new Set(BANNERS[id].map((b) => b.side))).toEqual(new Set([1, -1]));
  });
});

describe('the flag bearers', () => {
  it('march round before the riders, spread out, the way they face', () => {
    for (let t = 0; t < 20; t += 0.7) {
      const spots = Array.from({ length: PARADE.many }, (_, i) => paradeAt(i, PARADE.many, t).at);
      // The first rider waits 26 m before the line.
      for (const [along] of spots) expect(along).toBeGreaterThan(-20);
      expect(Math.hypot(spots[0][0] - spots[1][0], spots[0][1] - spots[1][1])).toBeGreaterThan(2);
      const a = paradeAt(2, PARADE.many, t);
      const b = paradeAt(2, PARADE.many, t + 0.01);
      const way = Math.atan2(b.at[1] - a.at[1], b.at[0] - a.at[0]);
      expect(Math.cos(way - a.turn)).toBeGreaterThan(0.99);
    }
  });
});
