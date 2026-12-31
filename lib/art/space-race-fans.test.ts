import { describe, expect, it } from 'vitest';
import { TRACKS } from './race-track';
import { EDGE } from './space-race-drill';
import { CROWD, fansAt, GROUNDS, openAt, paradeAt, pressAt } from './space-race-fans';

const IDS = ['canyon', 'rally'] as const;

describe('the fans at the start of a race on Mars', () => {
  it('are a crowd on both sides, with red smoke, fewer on a phone', () => {
    for (const id of IDS) {
      const all = fansAt(id);
      expect(all.length).toBeGreaterThan(400);
      for (const side of [1, -1]) {
        const here = all.filter((f) => Math.sign(f.close[1]) === side);
        expect(here.length).toBeGreaterThan(200);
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
      const pack = Math.max(...track.grid.map(([, right]) => Math.abs(right)));
      const widest = Math.max(...track.lanes.map(Math.abs));
      for (const f of fansAt(id)) {
        // An arm's length from the riders, and never on them.
        expect(Math.abs(f.close[1])).toBeGreaterThan(pack + 3);
        expect(Math.abs(f.open[1])).toBeGreaterThan(widest + 1);
        expect(Math.sign(f.open[1])).toBe(Math.sign(f.close[1]));
        expect(Math.abs(f.back[1])).toBeGreaterThanOrEqual(GROUNDS[id].back);
        expect(f.close[0]).toBeGreaterThan(CROWD.from - 3);
        // To the same side: nobody crosses the way.
        expect(Math.sign(f.back[1])).toBe(Math.sign(f.close[1]));
        for (const [s, o, r] of GROUNDS[id].clear)
          expect(Math.hypot(f.close[0] - s, f.close[1] - o)).toBeGreaterThanOrEqual(r);
      }
    }
  });
});

describe('the crowd of a mountain race', () => {
  it('presses in on the riders, and leaves only a lane up the way', () => {
    for (const id of IDS) {
      const pack = Math.max(...TRACKS[id].grid.map(([, right]) => Math.abs(right)));
      for (const [back] of TRACKS[id].grid) expect(pressAt(id, -back)).toBeLessThan(pack + 6);
      expect(pressAt(id, 45)).toBeLessThan(11);
    }
  });

  it('leaves the line to the soldiers and the fires of the three lights', () => {
    for (const along of [-9, -4.6, 3.2])
      expect(pressAt('canyon', along)).toBeGreaterThan(EDGE + 4.2 + 1);
    expect(pressAt('rally', -9)).toBeGreaterThan(16 + 3);
  });

  it('opens like a wave before the first rider, and is open when he is there', () => {
    expect(openAt(0, -47, 0)).toBe(0);
    let was = 0;
    for (let lead = -40; lead < 120; lead += 5) {
      const now = openAt(60, lead, 2);
      expect(now).toBeGreaterThanOrEqual(was);
      was = now;
      if (lead > 40) expect(now).toBe(1);
    }
    expect(openAt(90, -10, 1)).toBeLessThan(openAt(30, -10, 1));
  });
});

const MANY = 6;
describe('the march with the flags', () => {
  it('march round before the riders, spread out, the way they face', () => {
    for (let t = 0; t < 20; t += 0.7) {
      const spots = Array.from({ length: MANY }, (_, i) => paradeAt(i, MANY, t).at);
      // The first rider waits further back.
      for (const [along] of spots) expect(along).toBeGreaterThan(-20);
      expect(Math.hypot(spots[0][0] - spots[1][0], spots[0][1] - spots[1][1])).toBeGreaterThan(2);
      const a = paradeAt(2, MANY, t);
      const b = paradeAt(2, MANY, t + 0.01);
      const way = Math.atan2(b.at[1] - a.at[1], b.at[0] - a.at[0]);
      expect(Math.cos(way - a.turn)).toBeGreaterThan(0.99);
    }
  });
});
