import { describe, expect, it } from 'vitest';

import {
  DRAG_TURN,
  dragTurn,
  framing,
  newTurntable,
  RIDE_HALF,
  SPIN,
  stepTurntable,
  TILT,
  TORCHES,
  tiltBy,
  torchFlame,
  ZOOM,
  zoomBy,
} from './garage';

describe('the turntable', () => {
  it('spins slowly by itself', () => {
    let t = newTurntable();
    for (let i = 0; i < 60; i++) t = stepTurntable(t, 1 / 60);
    expect(t.angle).toBeCloseTo(SPIN.idle, 3);
  });

  it('follows a drag, then carries the fling and eases back to the idle spin, same way round', () => {
    let t = dragTurn(newTurntable(), -100, 0.05);
    expect(t.angle).toBeCloseTo(-100 * DRAG_TURN);
    expect(t.speed).toBeLessThan(-SPIN.idle);
    const held = stepTurntable(t, 0.5);
    expect(held.angle).toBe(t.angle);
    t = { ...t, held: false };
    for (let i = 0; i < 600; i++) t = stepTurntable(t, 1 / 60);
    expect(t.speed).toBeCloseTo(-SPIN.idle, 2);
  });

  it('caps a wild fling', () => {
    expect(dragTurn(newTurntable(), 5000, 0.01).speed).toBe(SPIN.max);
  });

  it('keeps the camera tilt and distance in range', () => {
    expect(tiltBy(TILT.start, 1e6)).toBe(TILT.max);
    expect(tiltBy(TILT.start, -1e6)).toBe(TILT.min);
    expect(zoomBy(ZOOM.start, 1e6)).toBe(ZOOM.max);
    expect(zoomBy(ZOOM.start, -1e6)).toBe(ZOOM.min);
  });
});

describe('framing the ride', () => {
  it('leaves a wide screen as it was', () => {
    expect(framing(1280, 800)).toEqual({ fov: 36, distScale: 1, shiftY: 0 });
  });

  it('steps back on a phone until the ride fits across, and lifts it above the panel', () => {
    const f = framing(390, 844, 400);
    expect(f.fov).toBe(50);
    expect(f.distScale).toBeGreaterThan(1);
    const across = Math.tan((25 * Math.PI) / 180) * (390 / 844) * ZOOM.start * f.distScale;
    expect(across).toBeCloseTo(RIDE_HALF);
    expect(f.shiftY).toBe(200);
  });

  it('never lifts by more than the panel could cover', () => {
    expect(framing(390, 844, 5000).shiftY).toBeCloseTo(844 * 0.3);
    expect(framing(390, 844, -10).shiftY).toBe(0);
  });

  it('centres the ride between the title and the panel', () => {
    expect(framing(390, 844, 400, 100).shiftY).toBe(150);
    expect(framing(1280, 800, 0, 100).shiftY).toBe(0);
  });
});

describe('the flamethrowers', () => {
  it('stand clear of the view: none between the ride and the camera', () => {
    for (const a of TORCHES.angles) {
      expect(a).toBeGreaterThan(60);
      expect(a).toBeLessThan(300);
    }
    expect(TORCHES.radius).toBeGreaterThan(4.2 + 1);
  });

  it('burn small at rest and roar tall when you rev', () => {
    for (let i = 0; i < TORCHES.angles.length; i++) {
      for (const t of [0, 0.3, 1.7, 5]) {
        const idle = torchFlame(0, t, i);
        const roar = torchFlame(1, t, i);
        expect(idle.len).toBeGreaterThan(0.4);
        expect(idle.len).toBeLessThan(0.7);
        expect(roar.len).toBeGreaterThan(3);
        expect(roar.power).toBeGreaterThan(idle.power);
      }
    }
  });

  it('flicker, each out of step with the others', () => {
    expect(torchFlame(0, 0.2, 0).len).not.toBeCloseTo(torchFlame(0, 0.25, 0).len, 3);
    expect(torchFlame(1, 0.2, 0).len).not.toBeCloseTo(torchFlame(1, 0.2, 1).len, 3);
  });
});
