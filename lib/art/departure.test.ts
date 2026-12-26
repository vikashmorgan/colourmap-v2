import { describe, expect, it } from 'vitest';
import { DEPART_TIME, departAt, EXIT_AT, EXIT_GATE } from './departure';
import { CRUISE } from './space';

describe('out of the triangle gate', () => {
  it('starts inside the tunnel, on its line, your squadron wide of it', () => {
    const d = departAt(0);
    expect(d.inside).toBe(true);
    expect(d.left).toBeGreaterThan(EXIT_AT);
    expect(d.left).toBeLessThan(EXIT_AT + EXIT_GATE.long);
    expect(d.line).toBe(1);
    expect(d.lean).toBeCloseTo(0);
    expect(d.apart).toBe(1);
  });

  it('ends as plain flying, in your place, at cruising speed', () => {
    for (const t of [DEPART_TIME, DEPART_TIME + 1]) {
      const d = departAt(t);
      expect(d.left).toBeCloseTo(0);
      expect(d.speed).toBeCloseTo(CRUISE);
      expect(d.line).toBeCloseTo(0);
      expect(d.lean).toBeCloseTo(0);
      expect(d.apart).toBeCloseTo(0);
      expect(d.inside).toBe(false);
    }
  });

  it('only ever flies on, as fast as it says, and slides aside only once it is out', () => {
    const dt = 1 / 60;
    for (let t = 0; t < DEPART_TIME - dt; t += dt) {
      const [a, b] = [departAt(t), departAt(t + dt)];
      expect((a.left - b.left) / dt).toBeCloseTo((a.speed + b.speed) / 2, 0);
      expect(b.speed).toBeLessThanOrEqual(a.speed);
      if (a.inside) expect(a.line).toBe(1);
    }
  });
});
