import { describe, expect, it } from 'vitest';
import { CAM_MODES, camMode, nextCamMode } from './camera-modes';

describe('camera modes (2026-11-30: "one higher and from higher above")', () => {
  it('starts on the chase, each next mode further back and higher, looking further ahead', () => {
    expect(CAM_MODES[0].id).toBe('chase');
    expect(CAM_MODES[0].dist).toBe(1);
    expect(CAM_MODES[0].lift).toBe(0);
    for (let i = 1; i < CAM_MODES.length; i++) {
      expect(CAM_MODES[i].dist).toBeGreaterThan(CAM_MODES[i - 1].dist);
      expect(CAM_MODES[i].lift).toBeGreaterThan(CAM_MODES[i - 1].lift);
      expect(CAM_MODES[i].ahead).toBeGreaterThan(CAM_MODES[i - 1].ahead);
    }
  });

  it('cycles round, and falls back to the chase', () => {
    expect(nextCamMode(0)).toBe(1);
    expect(nextCamMode(CAM_MODES.length - 1)).toBe(0);
    expect(camMode(99).id).toBe('chase');
  });
});
