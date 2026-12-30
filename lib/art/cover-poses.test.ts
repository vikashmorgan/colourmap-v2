import { describe, expect, it } from 'vitest';
import { type CoverSide, type CoverStance, coverPose, mixPose } from './cover-poses';

const STANCES: CoverStance[] = ['stand', 'crouch', 'wall', 'low'];

describe('how he holds himself in cover', () => {
  it('has his eyes on the target only when he is out', () => {
    for (const s of STANCES) {
      expect(coverPose(s, 1, 0).aim).toBe(0);
      expect(coverPose(s, 1, 1).aim).toBeCloseTo(1);
    }
  });

  it('turns round to shoot from cover, by the edge he leans round', () => {
    for (const s of ['wall', 'low'] as const) {
      expect(coverPose(s, 1, 0).face).toBe(0);
      expect(coverPose(s, 1, 1).face).toBeCloseTo(Math.PI);
      expect(coverPose(s, -1, 1).face).toBeCloseTo(-Math.PI);
      expect(coverPose(s, 1, 1).hips[0]).toBeGreaterThan(0.2);
      expect(coverPose(s, -1, 1).hips[0]).toBeLessThan(-0.2);
    }
  });

  it('looks toward the edge he waits at', () => {
    expect(coverPose('low', 1, 0).head[1]).toBeGreaterThan(0.5);
    expect(coverPose('low', -1, 0).head[1]).toBeLessThan(-0.5);
  });

  it('never jumps on the way out', () => {
    for (const s of STANCES)
      for (const side of [-1, 0, 1] as CoverSide[]) {
        let was = coverPose(s, side, 0);
        for (let i = 1; i <= 100; i++) {
          const now = coverPose(s, side, i / 100);
          for (const k of ['hips', 'gun'] as const)
            expect(Math.hypot(...now[k].map((x, j) => x - was[k][j]))).toBeLessThan(0.05);
          was = now;
        }
      }
  });

  it('sits low in the slide, his gun up even before he shoots', () => {
    const slide = coverPose('slide', 0, 0);
    expect(slide.hips[1]).toBeLessThan(coverPose('crouch', 0, 0).hips[1] / 2);
    expect(slide.aim).toBeGreaterThan(0);
    expect(coverPose('slide', 0, 1).aim).toBe(1);
  });

  it('mixes two ways to stand', () => {
    const [a, b] = [coverPose('stand', 0, 0), coverPose('low', 0, 0)];
    expect(mixPose(a, b, 0)).toEqual(a);
    expect(mixPose(a, b, 0.5).hips[1]).toBeCloseTo((a.hips[1] + b.hips[1]) / 2);
  });
});
