import { describe, expect, it } from 'vitest';
import {
  beforeHer,
  betweenCurtains,
  CHAIR,
  DRAWN,
  FORTUNES,
  fromTellerTent,
  inTellerTent,
  nextFortune,
  READING,
  READING_LONG,
  reading,
  TELLER,
  TENT,
  tellerBoom,
  tellerPosts,
  tellerRoof,
  VISION_SIZE,
  VISIONS,
  visionMap,
} from './fortune';
import { drift, LOUNGE, MIDDLE, ringAt } from './rebel-plan';

describe('the fortune teller’s tent', () => {
  it('opens toward the middle of town', () => {
    const off = ([x, z]: readonly [number, number]) => Math.hypot(x - MIDDLE.x, z - MIDDLE.z);
    expect(off(inTellerTent(0, 10))).toBeCloseTo(off([TELLER.x, TELLER.z]) - 10, 5);
  });

  it('knows a place in it both ways', () => {
    const [a, b] = fromTellerTent(...inTellerTent(1.3, -2.7));
    expect(a).toBeCloseTo(1.3);
    expect(b).toBeCloseTo(-2.7);
  });

  it('stands on level sand, clear of what the wind banked against the lounge', () => {
    for (let a = 0; a < 6.28; a += 0.3)
      expect(drift(...inTellerTent(Math.sin(a) * TENT.r, Math.cos(a) * TENT.r))).toBe(0);
    const [x, z] = ringAt(LOUNGE.rad, LOUNGE.deg);
    expect(Math.hypot(TELLER.x - x, TELLER.z - z)).toBeGreaterThan(LOUNGE.r + TENT.r);
  });

  it('lets you in by its opening and nowhere else', () => {
    const hit = (x: number, z: number) => {
      const [a, b] = inTellerTent(x, z);
      return tellerPosts().some((p) => Math.hypot(p.x - a, p.z - b) < p.r);
    };
    for (let z = 8; z > 1.2; z -= 0.2) expect(hit(0, z)).toBe(false);
    for (let a = TENT.open; a < 6.28 - TENT.open; a += 0.05)
      expect(hit(Math.sin(a) * TENT.r, Math.cos(a) * TENT.r)).toBe(true);
    // Her table stops you.
    expect(hit(0, -1.2)).toBe(true);
  });

  it('asks you only when you stand before her', () => {
    expect(beforeHer(...CHAIR)).toBe(true);
    expect(beforeHer(...inTellerTent(0, 6))).toBe(false);
  });

  it('keeps the camera under the cloth and between the curtains', () => {
    expect(tellerRoof(...inTellerTent(0, 3))).toBeLessThan(TENT.eaves - 1);
    expect(tellerRoof(...inTellerTent(0, 30))).toBe(Number.POSITIVE_INFINITY);
    expect(tellerBoom(...CHAIR)).toBeLessThan(tellerBoom(...inTellerTent(0, 4.4)));
    expect(tellerBoom(...inTellerTent(20, 0))).toBe(Number.POSITIVE_INFINITY);
    const [a, b] = fromTellerTent(...betweenCurtains(...inTellerTent(2.5, 4.8)));
    expect(a).toBeCloseTo(0.9);
    expect(b).toBeCloseTo(4.8);
    const out = inTellerTent(2.5, 12);
    expect(betweenCurtains(...out)).toEqual(out);
  });
});

describe('what she says', () => {
  it('is never the same as one of the last few', () => {
    const told: number[] = [];
    for (let i = 0; i < 60; i++) {
      const n = nextFortune(told, (i * 0.37) % 1);
      expect(told.slice(-4)).not.toContain(n);
      told.push(n);
    }
    expect(new Set(told).size).toBe(FORTUNES.length);
    expect(nextFortune([], 1)).toBe(FORTUNES.length - 1);
  });

  it('is short enough to read before the next line', () => {
    // A slow reader takes 14 letters a second.
    for (const { says } of FORTUNES)
      for (const line of says) expect(line.length).toBeLessThan(READING.line * 16);
  });
});

describe('a reading', () => {
  it('opens the smoke, says three lines, and looks up for the last', () => {
    expect(reading(0)).toMatchObject({ line: -1, clear: 0, close: 0, looksUp: 0, over: false });
    const first = reading(READING.looks + 1);
    expect(first).toMatchObject({ line: 0, clear: 1, close: 1, looksUp: 0 });
    expect(reading(READING.looks + READING.line + 1).line).toBe(1);
    const last = reading(READING.looks + 2 * READING.line + 2.5);
    expect(last).toMatchObject({ line: 2, clear: 0, looksUp: 1 });
    expect(reading(READING_LONG)).toMatchObject({ close: 0, over: true });
  });
});

describe('the pictures in the glass', () => {
  it('all lie within their square, and every one is told of', () => {
    for (const v of VISIONS) {
      for (const [x, y] of DRAWN[v].flat())
        expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThan(0.95);
      expect(FORTUNES.some((f) => f.shows === v)).toBe(true);
    }
  });

  it('are light on their lines and dark away from them', () => {
    const map = visionMap();
    const wide = VISION_SIZE * VISIONS.length;
    expect(map).toHaveLength(wide * VISION_SIZE);
    // The sun's horizon runs through its lower half; its corner is empty.
    const at = (x: number, y: number) =>
      map[Math.floor(((y + 1) / 2) * VISION_SIZE) * wide + Math.floor(((x + 1) / 2) * VISION_SIZE)];
    expect(at(0.7, -0.12)).toBeGreaterThan(220);
    expect(at(-0.95, 0.95)).toBe(0);
  });
});
