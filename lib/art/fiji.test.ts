import { describe, expect, it } from 'vitest';
import { autopilotControls } from '@/lib/art/autopilot';
import { WORLD_CFG } from '@/lib/art/drive-worlds';
import { inDeep } from '@/lib/art/fiji-sea';
import { LAP } from '@/lib/art/fiji-volcano';
import {
  FIJI,
  FIJI_SEA,
  frameAt,
  gapAround,
  heightAt,
  makeTrackWorld,
  project,
} from '@/lib/art/track';
import { compileTrack, type TrackData, validateTrackData } from '@/lib/art/track-data';
import fiji from '@/lib/art/tracks/fiji.json';
import { newVehicle, speedOf, stepVehicle } from '@/lib/art/vehicle';

const DOC = fiji as TrackData;

describe('Fiji, the road (docs/specs/drive-fiji.md, step 1)', () => {
  it('passes its own checks', () => {
    expect(validateTrackData(DOC, LAP)).toEqual([]);
  });

  it('widens onto runoff aprons on the big bends, and only there', () => {
    let widest = 0;
    let narrowest = 99;
    for (let s = 0; s < LAP; s += 5) {
      const half = FIJI.half(s);
      expect(FIJI.lane?.(s)).toBe(DOC.half);
      expect(half).toBeGreaterThanOrEqual(DOC.half);
      expect(half).toBeLessThanOrEqual(DOC.half + (DOC.apron?.extra ?? 0) + 1e-9);
      widest = Math.max(widest, half);
      narrowest = Math.min(narrowest, half);
      // Wider exactly where it bends harder.
      const k = Math.min(1, Math.abs(FIJI.curv(s)) / (DOC.apron?.k ?? 1));
      expect(half).toBeCloseTo(DOC.half + (DOC.apron?.extra ?? 0) * k * k, 9);
    }
    expect(widest).toBeGreaterThan(DOC.half + 4);
    expect(narrowest).toBeLessThan(DOC.half + 0.5);
  });

  it('keeps its barriers just past the apron, wherever the road is', () => {
    for (let s = 0; s < LAP; s += 97) {
      const w = FIJI.walls(s);
      expect(w.left?.u).toBeCloseTo(FIJI.half(s) + (DOC.barrier ?? 0), 9);
      expect(w.right?.u).toBeCloseTo(-(FIJI.half(s) + (DOC.barrier ?? 0)), 9);
    }
  });

  it('runs from low over the water to high above it, under it only in its deep stretch', () => {
    const track = makeTrackWorld(FIJI).track;
    let low = 99;
    let high = -99;
    for (let s = 0; s < LAP; s += 3) {
      if (FIJI.gap?.(s) || inDeep(s, 200) !== null) continue;
      const over = heightAt(track, s, 0) - FIJI_SEA;
      low = Math.min(low, over);
      high = Math.max(high, over);
    }
    expect(low).toBeGreaterThan(0.5);
    expect(low).toBeLessThan(12);
    expect(high).toBeGreaterThan(18);
  });

  it('banks hard (2026-12-05: "strong tilt is essential")', () => {
    expect(DOC.bank.max).toBeGreaterThanOrEqual(0.55);
    const track = makeTrackWorld(FIJI).track;
    let most = 0;
    for (let s = 0; s < LAP; s += 5) most = Math.max(most, Math.abs(frameAt(track, s).bank));
    expect(most).toBeGreaterThan(0.4);
  });

  it('is a world of its own over the sea, in the dusty sunset', () => {
    const cfg = WORLD_CFG.fiji;
    expect(cfg.track).toBe(FIJI);
    expect(cfg.backdrop).toBe('fiji');
    expect(cfg.planeY).toBe(FIJI_SEA);
    expect(cfg.theme).toBeNull();
  });

  it('compiles the same with or without aprons where the road runs straight', () => {
    const plain = compileTrack({ ...DOC, apron: undefined });
    expect(plain.lane).toBeUndefined();
    expect(plain.half(0)).toBe(DOC.half);
    // On the start's straight there is no bend to widen for.
    expect(FIJI.half(0)).toBeCloseTo(DOC.half, 6);
  });
});

describe('Fiji, the lap test: the autopilot drives it clean, car and ship', () => {
  for (const kind of ['ship', 'car'] as const) {
    it(kind, () => {
      const w = makeTrackWorld(FIJI);
      const tr = w.track;
      const s0 = 40;
      const f = frameAt(tr, s0);
      const v = newVehicle(kind, f.x, f.y, f.h, heightAt(tr, s0, 0));
      let s = s0;
      let lost = 0;
      let slowest = 1e9;
      let worstOff = 0;
      for (let i = 0; i < 60 * 240 && s < LAP; i++) {
        const t = i / 60;
        tr.hint = s;
        const pick = { bypass: false, balcony: false, side: false };
        stepVehicle(v, autopilotControls(v, tr, s, t, false, 0, pick), 1 / 60, w, t);
        const q = project(tr, v.x, v.y, s);
        // Lost to a jump's void: what the engine puts back on the road.
        if (v.z < heightAt(tr, Math.max(0, q.s), q.u, true) - 6) {
          lost++;
          break;
        }
        if (t > 8) {
          slowest = Math.min(slowest, speedOf(v));
          worstOff = Math.max(worstOff, Math.abs(q.u) - tr.def.half(q.s));
        }
        s = q.s;
      }
      expect(lost).toBe(0);
      expect(s).toBeGreaterThan(LAP);
      expect(slowest).toBeGreaterThan(35);
      expect(worstOff).toBeLessThan(2);
      expect(gapAround(tr, 10970 + 70)).not.toBeNull();
    }, 120_000);
  }
});
