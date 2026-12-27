import { describe, expect, it } from 'vitest';
import {
  DECKS,
  deckAt,
  SEATS,
  STAIRS,
  STERN,
  STERN_DOOR,
  STERN_FLOOR,
  sternAt,
} from './rebel-decks';
import { ARENA, ringAt, ringOf } from './rebel-plan';

const at = (x: number, z: number) => {
  const p = sternAt([x, 0, z]);
  return deckAt(p[0], p[2]);
};

describe('what you walk on in the Rebel town', () => {
  it('lays the stern out from the middle of the town', () => {
    const [x, , z] = sternAt([-STERN.long, 0, 0]);
    expect(ringOf(x, z).deg).toBeCloseTo(ARENA);
    expect(ringOf(x, z).r).toBeGreaterThan(ringOf(STERN.x, STERN.z).r + 100);
  });

  it('climbs the wing from the sand to the door without a step', () => {
    let last = at(STERN_DOOR.x, -65.9);
    expect(last).toBeLessThan(0.4);
    for (let z = -65.5; z <= -SEATS.out + 1; z += 0.5) {
      expect(Math.abs(at(STERN_DOOR.x, z) - last)).toBeLessThan(0.6);
      last = at(STERN_DOOR.x, z);
    }
    expect(last).toBeCloseTo(STERN_DOOR.y, 0);
  });

  it('goes on down the seats to the arena’s floor', () => {
    for (const s of [-1, 1]) {
      expect(at(-40, s * (SEATS.out - 0.1))).toBeCloseTo(SEATS.high, 0);
      expect(at(-40, s * (STERN_FLOOR.half + 0.1))).toBeLessThan(0.6);
    }
    expect(at(-40, 0)).toBeCloseTo(0.14);
  });

  it('takes you over the pipes at both stairs', () => {
    for (const deg of STAIRS) {
      expect(deckAt(...ringAt(62, deg))).toBeCloseTo(4.6);
      expect(deckAt(...ringAt(50.05, deg))).toBeLessThan(0.1);
      expect(deckAt(...ringAt(74.45, deg))).toBeLessThan(0.1);
    }
  });

  it('is sand everywhere else', () => {
    expect(deckAt(0, 0)).toBe(0);
    expect(deckAt(-60, 0)).toBe(0);
    for (const d of DECKS) expect(d.half).toBeGreaterThan(1);
  });
});
