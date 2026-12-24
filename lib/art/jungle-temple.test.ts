import { describe, expect, it } from 'vitest';
import { openGround } from './jungle';
import { COURT_BACK, jungleLand, LEVELS, TEMPLE } from './jungle-land';
import {
  BELL,
  CROSSINGS,
  PAVED,
  RIVER_HALF,
  SIDE_TEMPLES,
  STAIR,
  STREAM_HALF,
  streamAt,
  templeSolids,
} from './jungle-temple';
import { insideSolid } from './mars-city';

describe('the great temple', () => {
  it('climbs from the lake to the clock temple, every level higher, farther and narrower', () => {
    expect(LEVELS).toHaveLength(7);
    for (let i = 1; i < LEVELS.length; i++) {
      expect(LEVELS[i].y).toBeGreaterThan(LEVELS[i - 1].y);
      expect(LEVELS[i].front).toBeLessThan(LEVELS[i - 1].front);
      expect(LEVELS[i].half).toBeLessThan(LEVELS[i - 1].half);
    }
    const court = LEVELS[6];
    expect(court.y).toBe(TEMPLE.y);
    expect(TEMPLE.z).toBeLessThan(court.front);
    expect(TEMPLE.z).toBeGreaterThan(COURT_BACK);
  });

  it('is cut into a hill that never comes up through its floors', () => {
    LEVELS.forEach((l, i) => {
      const back = LEVELS[i + 1]?.front ?? COURT_BACK;
      for (let z = l.front - 1; z > back; z -= 9)
        for (let x = -l.half; x <= l.half; x += 25)
          expect(jungleLand(x, z), `level ${i} at ${x}, ${z}`).toBeLessThan(l.y);
    });
  });

  it('is the same left and right', () => {
    for (const all of [SIDE_TEMPLES, PAVED])
      for (const a of all)
        expect(all.some((b) => b.x === -a.x && b.z === a.z && b.y === a.y)).toBe(true);
  });

  it('keeps the river, the stairs, the paving, the temples and the streams clear of each other', () => {
    expect(STAIR.x - STAIR.half).toBeGreaterThan(RIVER_HALF + 4);
    for (const t of SIDE_TEMPLES) {
      expect(Math.abs(t.x) - 46).toBeGreaterThan(STAIR.x + STAIR.half);
      expect(Math.abs(t.x) + 46).toBeLessThan(streamAt(t.level) - STREAM_HALF);
    }
    for (const p of PAVED) {
      const [stair, temple] = [STAIR.x + STAIR.half, LEVELS[p.level].half - 98 - 46];
      expect(p.r).toBeGreaterThan(8);
      expect(Math.abs(p.x) - p.r).toBeGreaterThan(stair);
      expect(Math.abs(p.x) + p.r).toBeLessThan(temple);
    }
  });

  it('bridges the river above every fall, and lands on the level both sides', () => {
    for (const l of LEVELS) {
      const c = CROSSINGS.find((b) => !b.great && b.z < l.front && b.z > l.front - 30);
      expect(c?.foot).toBe(l.y);
      expect(c?.half).toBeGreaterThan(RIVER_HALF + 6);
    }
    for (const c of CROSSINGS.filter((b) => b.great)) {
      const l = LEVELS.find((v) => v.y === c.foot);
      expect(c.half).toBeLessThan(l?.half ?? 0);
      expect(c.half).toBeGreaterThan(100);
    }
  });

  it('hangs the bell under its bridge, over the river, clear of both', () => {
    const over = CROSSINGS.find((c) => c.great && c.z === BELL.z);
    expect(BELL.y).toBeLessThan(over?.y ?? 0);
    expect(BELL.y - BELL.high).toBeGreaterThan((over?.foot ?? 0) + 10);
    expect(BELL.r).toBeLessThan(RIVER_HALF);
  });

  it('grows no trees on its floors or its stairs', () => {
    for (const l of LEVELS) expect(openGround(l.half - 5, l.front - 40, 0)).toBe(false);
    expect(openGround(STAIR.x, LEVELS[0].front + 40, 0)).toBe(false);
  });
});

describe('flying the great temple', () => {
  const solids = templeSolids(0);
  const hit = (x: number, y: number, z: number) => solids.some((s) => insideSolid(s, [x, y, z], 4));

  it('stops a ship at walls, temples, the bell and the great decks', () => {
    for (const l of LEVELS) expect(hit(0, l.y - 5, l.front - 20)).toBe(true);
    for (const t of SIDE_TEMPLES) expect(hit(t.x, t.y + 20, t.z)).toBe(true);
    for (const e of [-1, 1]) expect(hit(e * 90, TEMPLE.y + 20, TEMPLE.z)).toBe(true);
    expect(hit(0, BELL.y - 20, BELL.z)).toBe(true);
    for (const c of CROSSINGS.filter((b) => b.great)) expect(hit(50, c.y, c.z)).toBe(true);
  });

  it('leaves the roofs of the highest pair open to stand on', () => {
    const roofs = SIDE_TEMPLES.filter((t) => t.kind === 'roof');
    expect(roofs.map((t) => t.level)).toEqual([5, 5]);
    for (const t of roofs) {
      expect(hit(t.x, t.y + 50, t.z)).toBe(true);
      expect(hit(t.x, t.y + 64, t.z)).toBe(false);
    }
  });

  it('leaves the line up the river open, under the bridges, and out through the clock', () => {
    for (const l of LEVELS) {
      for (let z = l.front - 8; z > l.front - 100; z -= 6) {
        const [x, y] = [l.y + 40 < BELL.y - BELL.high ? 0 : 29, l.y + 26];
        expect(hit(x, y, z), `${x} ${y} ${z}`).toBe(false);
      }
    }
    for (let z = LEVELS[6].front; z > COURT_BACK - 200; z -= 8)
      expect(hit(0, TEMPLE.y + 110, z)).toBe(false);
  });
});
