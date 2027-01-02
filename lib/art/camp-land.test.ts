import { describe, expect, it } from 'vitest';
import {
  among,
  CLEAR,
  CLUMPS,
  campLand,
  FIELD,
  hueAt,
  inLake,
  LAKE,
  onSands,
  REACHES,
  stems,
  TURN,
} from './camp-land';
import { GROVE, LOOP, nearest, onLine, RIVER, SANDS } from './camp-race';

/** A desert that leans, with dunes of 12 m on it. */
const plain = (x: number, z: number) => -40 + 0.05 * (3600 - z) + 0.01 * x;
const camp = campLand(plain);
const dunes = (x: number, z: number) => plain(x, z) + 12;
const high = (x: number, z: number) => camp.high(x, z, dunes(x, z));

describe('the water', () => {
  it('runs down from the lake, and has a bed under it all the way', () => {
    for (let i = 1; i < camp.river.length; i++)
      expect(camp.river[i]).toBeGreaterThanOrEqual(camp.river[i - 1] - 1e-9);
    expect(camp.river.at(-1)).toBeCloseTo(camp.lake);
    for (const [i, r] of REACHES.entries())
      if (r.half > 15 && inLake(...r.at) < 0)
        expect(high(...r.at)).toBeLessThan(camp.river[i] - 1.5);
    expect(high(LAKE.x, LAKE.z)).toBeLessThan(camp.lake - 2);
  });
  it('lies under the whole of the race’s stretch on it, and nowhere else', () => {
    for (let s = RIVER.from + 40; s < nearest([330, 2881]); s += 10)
      expect(camp.water(...onLine(s).at)).not.toBeNull();
    for (const s of [0, 200, GROVE.from, 2000]) expect(camp.water(...onLine(s).at)).toBeNull();
  });
  it('leaves the dunes as they were further off', () => {
    const { at } = onLine(600, 150);
    expect(high(...at)).toBe(dunes(...at));
    expect(camp.bare(...at)).toBe(false);
    expect(camp.bare(...onLine(600).at)).toBe(true);
  });
});

describe('the aliens’ valley', () => {
  it('makes room under the magnetic sand, and melts into the desert at its edges', () => {
    const mid = (SANDS.from + SANDS.to) / 2;
    for (const off of [-20, 0, 20]) expect(camp.sunk(...onLine(mid, off).at)).toBeGreaterThan(0.8);
    for (const off of [-FIELD.half + 0.5, FIELD.half + 5])
      expect(camp.sunk(...onLine(mid, off).at)).toBeLessThan(0.05);
    expect(camp.sunk(...onLine(GROVE.from).at)).toBe(0);
  });
  it('knows where on the sands you are', () => {
    const mid = (SANDS.from + SANDS.to) / 2;
    const at = onSands(...onLine(mid, 5).at);
    expect(at?.s).toBeCloseTo(mid, 0);
    expect(at?.off).toBeCloseTo(5, 0);
    expect(onSands(...onLine(mid, FIELD.half + 3).at)).toBeNull();
    expect(onSands(...onLine(SANDS.from - 20).at)).toBeNull();
  });
  it('gets dark only among the mushrooms', () => {
    expect(among(300)).toBe(0);
    expect(among(2200)).toBe(0);
    expect(among((GROVE.from + GROVE.to) / 2)).toBe(1);
    expect(among((SANDS.from + SANDS.to) / 2)).toBe(0);
  });
  it('goes once round the colours in a turn', () => {
    expect(hueAt(500 + TURN) - hueAt(500)).toBeCloseTo(1);
  });
});

it('grows mushrooms on both sides, none of them in the way', () => {
  expect(CLUMPS.length).toBeGreaterThan(18);
  expect(new Set(CLUMPS.map((c) => c.side)).size).toBe(2);
  for (const { x, z, r } of stems()) {
    const s = nearest([x, z]);
    const { at } = onLine(s);
    expect(s).toBeLessThan(LOOP);
    expect(Math.hypot(at[0] - x, at[1] - z) - r).toBeGreaterThan(CLEAR - 4);
  }
});
