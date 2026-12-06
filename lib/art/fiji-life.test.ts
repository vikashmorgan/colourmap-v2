import { describe, expect, it } from 'vitest';

import { flameColour } from '@/components/drive/fiji-life-view';
import {
  BIRDS,
  birdAt,
  birdLift,
  flameAt,
  flyingFishAt,
  GRID_POTS,
  gridFlame,
  LEAPS,
  leapAt,
  openSea,
  POTS,
  potHit,
  pots,
} from '@/lib/art/fiji-life';
import { inDeep } from '@/lib/art/fiji-sea';
import { islandFade, LAP } from '@/lib/art/fiji-volcano';
import { FIJI, FIJI_SEA, heightAt, makeTrackWorld } from '@/lib/art/track';

const track = makeTrackWorld(FIJI).track;

describe('Fiji’s start-line fire pots (docs/specs/drive-fiji.md, step 6)', () => {
  it('stand along both edges from the line, alternating, inside the rails', () => {
    const p = pots();
    expect(p[0].s).toBe(POTS.FROM);
    expect(p.at(-1)?.s).toBeLessThanOrEqual(POTS.TO);
    for (let i = 1; i < p.length; i++) expect(p[i].side).toBe(-p[i - 1].side);
    expect(POTS.IN).toBeLessThan(FIJI.half(POTS.FROM));
  });

  it('go off as you come at one in its lane, so you drive into the fireball, and not otherwise', () => {
    expect(potHit(-12.8, -12, -30)).toBe(true);
    expect(potHit(-12.8, -12, 0)).toBe(true);
    expect(potHit(-12.8, -12, -POTS.AHEAD - 1)).toBe(false);
    expect(potHit(-12.8, -12, POTS.HIT + 1)).toBe(false);
    expect(potHit(-12.8, 0, -10)).toBe(false);
    expect(potHit(12.8, -12, -10)).toBe(false);
  });

  it('burst into a ball of fire that rises, cools and burns out', () => {
    let alive = 0;
    for (let j = 0; j < POTS.N; j++) {
      const a = flameAt(j, 0.1);
      const b = flameAt(j, 0.8);
      expect(a).not.toBeNull();
      if (a && b) {
        expect(b.heat).toBeLessThan(a.heat);
        expect(Math.hypot(b.a, b.c, b.z)).toBeGreaterThan(Math.hypot(a.a, a.c, a.z));
        alive++;
      }
      expect(flameAt(j, POTS.LIFE + 0.01)).toBeNull();
      expect(flameAt(j, -0.1)).toBeNull();
    }
    expect(alive).toBeGreaterThan(POTS.N / 2);
  });

  it('is yellow at the heart, orange, then dark smoke; never white', () => {
    const hot = flameColour(1);
    const mid = flameColour(0.6);
    const cold = flameColour(0);
    expect(hot.r).toBeGreaterThan(hot.b);
    expect(mid.g).toBeLessThan(hot.g);
    expect(cold.r).toBeLessThan(0.1);
    expect(hot.b).toBeLessThan(0.5);
  });

  it('flares the grid pots with the throttle', () => {
    expect(gridFlame(0)).toBe(GRID_POTS.LOW);
    expect(gridFlame(1)).toBe(GRID_POTS.HIGH);
    expect(gridFlame(2)).toBe(GRID_POTS.HIGH);
  });
});

describe('Fiji’s fish (step 6)', () => {
  it('fly beside the car over the open sea only: not on the island, in the tunnel, nor the volcano', () => {
    expect(openSea(1800, 11)).toBe(true);
    expect(openSea(7000, 20)).toBe(false);
    expect(openSea(6100, -15)).toBe(false);
    expect(openSea(8400, 30)).toBe(false);
    for (let s = 0; s < LAP; s += 50)
      if (openSea(s, 10)) {
        expect(islandFade(s)).toBe(0);
        expect(inDeep(s, 120)).toBeNull();
      }
  });

  it('glide out beyond the road, low over the water, and dive back in', () => {
    let out = 0;
    for (let i = 0; i < 9; i++)
      for (let t = 0; t < 20; t += 0.13) {
        const f = flyingFishAt(i, t);
        expect(Math.abs(f.across)).toBeGreaterThanOrEqual(5);
        if (f.k >= 0) {
          out++;
          expect(f.z).toBeGreaterThan(0);
          expect(f.z).toBeLessThan(3);
        }
      }
    expect(out).toBeGreaterThan(0);
  });

  it('leap over the road where it runs low, from side to side, clearing the deck', () => {
    for (const at of LEAPS.AT) expect(heightAt(track, at, 0) - FIJI_SEA).toBeLessThanOrEqual(21);
    // Plenty of them along the glass road (2026-12-06).
    expect(LEAPS.AT.length).toBeGreaterThanOrEqual(12);
    for (let n = 0; n < 5; n++)
      for (let t = 0; t < 10; t += 0.05) {
        const f = leapAt(0, n, t);
        if (!f.out) continue;
        expect(Math.abs(f.u)).toBeLessThanOrEqual(1);
        // Over the road's middle the arc is near its top: well over the deck.
        if (Math.abs(f.u) < 0.3) expect(f.up).toBeGreaterThan(0.85);
      }
  });
});

describe('Fiji’s birds (step 6)', () => {
  it('circle their island, then lift and scatter as the car comes near', () => {
    expect(birdLift(BIRDS.LIFT + 10)).toBe(0);
    expect(birdLift(BIRDS.FULL - 10)).toBe(1);
    const calm = birdAt(0, 3, 0);
    const up = birdAt(0, 3, 1);
    expect(up.z).toBeGreaterThan(calm.z + 15);
    expect(Math.hypot(up.x, up.y)).toBeGreaterThan(Math.hypot(calm.x, calm.y) * 2);
    expect(Math.abs(calm.flap)).toBeLessThanOrEqual(1);
  });
});
