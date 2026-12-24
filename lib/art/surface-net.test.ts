import { describe, expect, it } from 'vitest';
import { surfaceNet } from './surface-net';

const ball = (x: number, y: number, z: number) => Math.hypot(x, y, z) - 10;
const net = surfaceNet(ball, [-14, -14, -14], [14, 14, 14], 1.5);

describe('the surface net', () => {
  it('lays every point on the surface', () => {
    const p = net.position;
    expect(p.length).toBeGreaterThan(300);
    for (let i = 0; i < p.length; i += 3)
      expect(Math.abs(ball(p[i], p[i + 1], p[i + 2]))).toBeLessThan(0.4);
  });

  it('is one closed skin, every face looking out', () => {
    const { position: p, index } = net;
    const sides = new Map<string, number>();
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((q) => p[index[t + k] * 3 + q]));
      const [u, v] = [b, c].map((w) => w.map((n, q) => n - a[q]));
      const out =
        a[0] * (u[1] * v[2] - u[2] * v[1]) +
        a[1] * (u[2] * v[0] - u[0] * v[2]) +
        a[2] * (u[0] * v[1] - u[1] * v[0]);
      expect(out).toBeGreaterThan(-1e-3);
      for (const [i, j] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ]) {
        const key = [index[t + i], index[t + j]].sort((m, n) => m - n).join();
        sides.set(key, (sides.get(key) ?? 0) + 1);
      }
    }
    expect([...sides.values()].every((n) => n === 2)).toBe(true);
  });

  it('reads the shape back from its grid, and holds at the edge of the box', () => {
    expect(net.look(3, 11, 2)).toBeCloseTo(ball(3, 11, 2), 0);
    expect(net.look(0, 0, 9)).toBeLessThan(0);
    expect(net.look(500, 0, 0)).toBeGreaterThan(0);
  });
});
