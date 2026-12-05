import { describe, expect, it } from 'vitest';

import { TRIP_LOOK } from '@/components/drive/trip-pass';
import { RINGS, TRIP, TRIP_STEP, throughRing, tripAmount } from '@/lib/art/fiji-trip';
import { FIJI, FIJI_SEA, heightAt, makeTrackWorld } from '@/lib/art/track';

const track = makeTrackWorld(FIJI).track;

describe('Fiji’s psychedelic mode (docs/specs/drive-fiji.md, step 7)', () => {
  it('stands its rings over low, open road, wide enough to drive through', () => {
    for (const at of RINGS.AT) {
      expect(FIJI.gap?.(at)).toBeFalsy();
      expect(heightAt(track, at, 0) - FIJI_SEA).toBeLessThan(25);
    }
    expect(RINGS.THROUGH).toBeLessThan(RINGS.R);
    expect(RINGS.UP).toBeLessThan(RINGS.R);
  });

  it('starts when the car crosses a ring through its middle, not round it', () => {
    expect(throughRing(1700, 1699, 1701, 2)).toBe(true);
    expect(throughRing(1700, 1699, 1701, RINGS.THROUGH + 1)).toBe(false);
    expect(throughRing(1700, 1701, 1703, 0)).toBe(false);
    expect(throughRing(1700, 1690, 1699, 0)).toBe(false);
  });

  it('comes on, holds, and eases back to nothing', () => {
    expect(tripAmount(-1)).toBe(0);
    expect(tripAmount(0)).toBe(0);
    expect(tripAmount(TRIP.IN)).toBeCloseTo(1, 9);
    expect(tripAmount(TRIP.LIFE / 2)).toBe(1);
    expect(tripAmount(TRIP.LIFE)).toBe(0);
    expect(tripAmount(TRIP.LIFE + 1)).toBe(0);
  });

  it('never flashes: no frame changes it by more than a sliver (the mellow rule)', () => {
    let most = 0;
    for (let t = -1; t < TRIP.LIFE + 1; t += 1 / 60)
      most = Math.max(most, Math.abs(tripAmount(t + 1 / 60) - tripAmount(t)));
    expect(most).toBeLessThan(TRIP_STEP);
  });

  it('turns its hues slowly: well under a turn every ten seconds', () => {
    expect(TRIP_LOOK.HUE_SPEED * 10).toBeLessThan(1);
    expect(TRIP_LOOK.RIPPLE).toBeLessThan(0.03);
  });
});
