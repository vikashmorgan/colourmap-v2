import { describe, expect, it } from 'vitest';
import { LAND_CHUNK, landChunk } from '@/lib/art/fiji-land';
import { BURN, burning, COLD, LAVA_ROAD, lavaChunk, onLava, stepBurn } from '@/lib/art/fiji-lava';
import { LAP, VOLCANO } from '@/lib/art/fiji-volcano';

describe('Fiji’s lava road (2026-12-06: "make the tracks lava in the volcano")', () => {
  it('covers the spiral round the fire and its way down, every lap, never the land road', () => {
    expect(onLava(VOLCANO.SPIRAL.at + 10)).toBe(true);
    expect(onLava(VOLCANO.SPIRAL.at + VOLCANO.SPIRAL.length + 300)).toBe(true);
    expect(onLava(LAP + VOLCANO.SPIRAL.at + 500)).toBe(true);
    expect(onLava(9000)).toBe(false);
    expect(LAVA_ROAD.FROM % LAND_CHUNK).toBe(0);
    expect(LAVA_ROAD.TO % LAND_CHUNK).toBe(0);
    for (let s = 0; s < LAP; s += LAND_CHUNK) expect(lavaChunk(s) && landChunk(s)).toBe(false);
  });
});

describe('catching fire on it ("your ship is in a ball of fire")', () => {
  it('catches after a while on lava and burns 20 s, dying at the end', () => {
    let b = COLD;
    let t = 0;
    for (; t < BURN.CATCH - 0.5; t += 0.1) b = stepBurn(b, true, t, 0.1);
    expect(burning(b, t)).toBe(0);
    for (; t < BURN.CATCH + 0.2; t += 0.1) b = stepBurn(b, true, t, 0.1);
    expect(burning(b, t)).toBe(1);
    const lit = t;
    for (; t < lit + 10; t += 0.1) b = stepBurn(b, false, t, 0.1);
    expect(burning(b, t)).toBe(1);
    expect(burning(b, lit + BURN.LAST - 1)).toBeGreaterThan(0);
    expect(burning(b, lit + BURN.LAST + 0.5)).toBe(0);
  });

  it('lets the heat go off you if you leave the lava before catching', () => {
    let b = stepBurn(COLD, true, 0, 2);
    b = stepBurn(b, false, 2, 2);
    expect(b.heat).toBeLessThan(BURN.CATCH - 2);
  });
});
