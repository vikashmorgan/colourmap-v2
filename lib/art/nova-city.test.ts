import { describe, expect, it } from 'vitest';
import { autopilotControls } from '@/lib/art/autopilot';
import { WORLDS } from '@/lib/art/drive-design';
import { WORLD_CFG } from '@/lib/art/drive-worlds';
import {
  bankOf,
  frameAt,
  heightAt,
  makeTrackWorld,
  NOVA_CITY,
  NOVA_LAP,
  project,
} from '@/lib/art/track';
import { type TrackData, validateTrackData } from '@/lib/art/track-data';
import { trackList } from '@/lib/art/track-registry';
import nova from '@/lib/art/tracks/nova.json';
import { newVehicle, speedOf, stepVehicle } from '@/lib/art/vehicle';

const DOC = nova as TrackData;

describe('Nova City, the road (docs/specs/drive-nova-city.md, step 1)', () => {
  it('passes its own checks', () => {
    expect(validateTrackData(DOC, NOVA_LAP)).toEqual([]);
  });

  it('is a world of its own: in the menu, at night, in the rain', () => {
    expect(WORLDS.some((w) => w.id === 'nova' && w.name === 'Nova City')).toBe(true);
    expect(trackList().some((t) => t.id === 'nova' && t.night)).toBe(true);
    const cfg = WORLD_CFG.nova;
    expect(cfg.track).toBe(NOVA_CITY);
    expect(cfg.wet).toBe(true);
    expect(cfg.backdrop).toBe('night');
  });

  it('banks harder than any other track: tilt is the feel (2026-12-13)', () => {
    expect(DOC.bank.max).toBe(0.7);
    let steepest = 0;
    for (let s = 200; s < NOVA_LAP; s += 10) {
      steepest = Math.max(steepest, Math.abs(bankOf(NOVA_CITY, s)));
    }
    expect(steepest).toBeGreaterThan(0.45);
  });
});

describe('Nova City, the lap test: the autopilot drives it clean, car and ship', () => {
  for (const kind of ['ship', 'car'] as const) {
    it(kind, () => {
      const w = makeTrackWorld(NOVA_CITY);
      const tr = w.track;
      const s0 = 40;
      const f = frameAt(tr, s0);
      const v = newVehicle(kind, f.x, f.y, f.h, heightAt(tr, s0, 0));
      let s = s0;
      let lost = 0;
      let slowest = 1e9;
      let worstOff = 0;
      for (let i = 0; i < 60 * 240 && s < NOVA_LAP; i++) {
        const t = i / 60;
        tr.hint = s;
        stepVehicle(v, autopilotControls(v, tr, s, t, false, 0), 1 / 60, w, t);
        const q = project(tr, v.x, v.y, s);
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
      expect(s).toBeGreaterThan(NOVA_LAP);
      expect(slowest).toBeGreaterThan(30);
      expect(worstOff).toBeLessThan(2);
    }, 120_000);
  }
});
