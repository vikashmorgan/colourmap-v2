import { describe, expect, it } from 'vitest';
import {
  bowled,
  CANYON_DECKS,
  CATCH,
  DECK_HALF,
  DECK_RAMP,
  deckHalf,
  deckOff,
  deckRise,
  deckTop,
  deckUnder,
  RALLY_DECKS,
} from './race-decks';
import { CANYON_TRACK, RALLY_TRACK, type RaceTrack } from './race-track';
import { canyonEdge, canyonRoof, HALL, SHELVES, SPLITS } from './space-canyon-land';

const every = (from: number, to: number, step: number) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

describe.each([
  ['the Canyon Race', CANYON_TRACK],
  ['the Mars Rally', RALLY_TRACK],
] as [string, RaceTrack][])('the other lines of %s', (_, track) => {
  const decks = track.decks ?? [];

  it('has pipes and high roads, one at a time', () => {
    expect(decks.filter((d) => d.kind === 'pipe').length).toBeGreaterThan(1);
    expect(decks.filter((d) => d.kind === 'road').length).toBeGreaterThan(1);
    for (const d of decks) {
      expect(d.to - d.from).toBeGreaterThan(DECK_RAMP + 60);
      for (const e of decks) if (e !== d) expect(d.from > e.to || d.to < e.from).toBe(true);
    }
  });

  it('comes up out of the sand, and is high over it at its end, never level', () => {
    for (const d of decks) {
      const over = (s: number) => {
        const [x, y, z] = deckTop(track, d, s);
        return y - track.floor(x, z);
      };
      expect(over(d.from)).toBeLessThan(1.5);
      // The ship's floor drops on the way through it.
      expect(over(d.to)).toBeGreaterThan(d.kind === 'ship' ? 3 : 6);
      const tops = every(d.from + DECK_RAMP, d.to, 10).map((s) => deckTop(track, d, s)[1]);
      expect(Math.max(...tops) - Math.min(...tops)).toBeGreaterThan(1.5);
    }
  });

  it('holds you on top, and lets you by under it and beside it', () => {
    for (const d of decks) {
      const s = (d.from + DECK_RAMP + d.to) / 2;
      const [x, y, z] = deckTop(track, d, s);
      const on = deckUnder(track, decks, x, y, z);
      expect(on?.deck.id).toBe(d.id);
      expect(Math.abs(on?.away ?? 9)).toBeLessThan(1);
      expect(on?.top).toBeCloseTo(y, 0);
      expect(deckUnder(track, decks, x, y - 5, z)).toBeNull();
      const { yaw } = track.at(s);
      // Not where the ship's floor goes on up its outer wall.
      const w = (DECK_HALF[d.kind] + 2) * -(d.wall ?? -1);
      expect(deckUnder(track, decks, x + Math.cos(yaw) * w, y, z - Math.sin(yaw) * w)).toBeNull();
    }
    expect(deckUnder(track, [], 0, 0, 0)).toBeNull();
  });

  it('catches you from wide of its start, and from no wider than itself later on', () => {
    for (const d of decks) {
      const wide = (s: number, w: number) => {
        const [x, y, z] = deckTop(track, d, s);
        const { yaw } = track.at(s);
        return deckUnder(track, decks, x + Math.cos(yaw) * w, y, z - Math.sin(yaw) * w)?.deck.id;
      };
      const w = (DECK_HALF[d.kind] + CATCH[d.kind] * 0.6) * -(d.wall ?? -1);
      expect(wide(d.from + 6, w)).toBe(d.id);
      expect(wide(d.from + 6, -w)).toBe(d.id);
      expect(wide(d.from + DECK_RAMP, w)).toBeUndefined();
    }
  });

  it('keeps clear of everything solid', () => {
    const solid = track.solids(0);
    for (const d of decks)
      for (const s of every(d.from, d.to, 12)) {
        const [x, , z] = deckTop(track, d, s);
        for (const o of solid) {
          if (o.kind === 'box') continue;
          const [ox, oz] = o.kind === 'column' ? [o.x, o.z] : [o.pos[0], o.pos[2]];
          expect(Math.hypot(ox - x, oz - z)).toBeGreaterThan(o.r + DECK_HALF[d.kind]);
        }
      }
  });
});

it('fits between the canyon’s walls, round its rock fins, and leaves the yellow hall alone', () => {
  for (const d of CANYON_TRACK.decks ?? []) {
    expect(d.to < HALL.from || d.from > HALL.to).toBe(true);
    for (const s of every(d.from, d.to, 8)) {
      const off = deckOff(d, s);
      const half = DECK_HALF[d.kind];
      expect(Math.abs(off) + half).toBeLessThan(canyonEdge(s) + 1);
      for (const p of SPLITS)
        if (s > p.from - 10 && s < p.to + 10)
          expect(Math.abs(off - p.off)).toBeGreaterThan(p.half + half + 3);
      for (const h of SHELVES) if (s > h.from && s < h.to) expect(Math.sign(off)).not.toBe(h.side);
      const [x, y, z] = deckTop(CANYON_TRACK, d, s);
      expect(canyonRoof(x, z) - y).toBeGreaterThan(8);
    }
  }
});

describe('the half pipe in the ship', () => {
  const ship = CANYON_DECKS.filter((d) => d.kind === 'ship');

  it('goes up both walls the same, steeper the further out, from a flat ramp', () => {
    expect(ship).toHaveLength(2);
    for (const d of ship) {
      const s = (d.from + d.to) / 2;
      expect(bowled(d, d.from)).toBe(0);
      expect(bowled(d, s)).toBe(1);
      expect(deckRise(d, s, 0)).toBe(0);
      expect(Math.abs(deckRise(d, s, -9) - deckRise(d, s, 9))).toBeLessThan(0.5);
      const step = (a: number) => deckRise(d, s, a + 3) - deckRise(d, s, a);
      expect(step(12)).toBeGreaterThan(step(6) * 1.5);
      expect(deckRise(d, s, 15)).toBeGreaterThan(6);
    }
  });

  it('has a higher wall on the outside of its bend, that holds you to its top', () => {
    for (const d of ship) {
      const s = (d.from + d.to) / 2;
      expect(d.wall).toBe(-1);
      expect(deckHalf(d, -1)).toBeGreaterThan(deckHalf(d, 1) + 3);
      expect(deckRise(d, s, -20)).toBeGreaterThan(14);
      expect(deckRise(d, s, -20)).toBeGreaterThan(deckRise(d, s, 17) + 4);
    }
    expect(deckHalf(RALLY_DECKS[0], -1)).toBe(deckHalf(RALLY_DECKS[0], 1));
  });

  it('is only in the ship', () => {
    for (const d of [...CANYON_DECKS, ...RALLY_DECKS])
      if (d.kind !== 'ship') expect(deckRise(d, (d.from + d.to) / 2, 5)).toBe(0);
  });
});
