import { describe, expect, it } from 'vitest';
import {
  alongAt,
  hazeAt,
  RING_GAP,
  shortAt,
  TUNNEL_LONG,
  TUNNEL_SWAP,
  TUNNEL_TIME,
} from './gate-tunnel';

const speed = (u: number) => (alongAt(u + 0.01) - alongAt(u)) / 0.01;

describe('the energy tunnel', () => {
  it('lasts between two and three seconds', () => {
    expect(TUNNEL_TIME).toBeGreaterThanOrEqual(2);
    expect(TUNNEL_TIME).toBeLessThanOrEqual(3);
  });

  it('always goes on, fastest half way', () => {
    for (let u = 0; u < TUNNEL_TIME; u += 0.05) expect(speed(u)).toBeGreaterThan(200);
    expect(speed(TUNNEL_TIME / 2)).toBeGreaterThan(speed(0) * 1.3);
    expect(speed(TUNNEL_TIME / 2)).toBeGreaterThan(speed(TUNNEL_TIME) * 1.3);
  });

  it('lets no more than three rings of lamps pass in a second, so it never flickers', () => {
    expect(speed(TUNNEL_TIME / 2) / RING_GAP).toBeLessThan(3);
  });

  it('starts in the gate and ends at the far end', () => {
    expect(alongAt(0)).toBe(0);
    expect(TUNNEL_LONG - alongAt(TUNNEL_TIME)).toBeLessThan(20);
  });

  it('thins the haze of the gate smoothly, before the other place is swapped in', () => {
    expect(hazeAt(0)).toBe(1);
    for (let u = 0; u < TUNNEL_SWAP; u += 1 / 60) {
      const less = hazeAt(u) - hazeAt(u + 1 / 60);
      expect(less).toBeGreaterThanOrEqual(0);
      expect(less).toBeLessThan(0.1);
    }
    expect(hazeAt(TUNNEL_SWAP * 0.95)).toBe(0);
  });

  it('brings the world nearer as you leave, and leaves you exactly where you come out', () => {
    expect(shortAt(TUNNEL_TIME)).toBeCloseTo(0);
    for (let u = TUNNEL_SWAP; u < TUNNEL_TIME; u += 0.1)
      expect(shortAt(u)).toBeGreaterThan(shortAt(u + 0.1));
  });
});
