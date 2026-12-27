import { describe, expect, it } from 'vitest';
import type { V3 } from './blade-moves';
import { flesh, heldBy, type Lump, lumpAt, onto, outAt, skinAt } from './flesh';

const ball: Lump = { bone: 0, a: [0, 0, 0], r0: 0.1 };
const arm: Lump = { bone: 1, a: [0, 0, 0], b: [0.4, 0, 0], r0: 0.08, r1: 0.04 };
const egg: Lump = { bone: 0, a: [0, 0, 0], r0: 0, r3: [0.1, 0.2, 0.1] };

describe('bodies of flesh', () => {
  it('knows how far a point is from a ball, a rod and an egg', () => {
    expect(lumpAt(ball, 0.3, 0, 0)).toBeCloseTo(0.2);
    expect(lumpAt(ball, 0, 0, 0)).toBeCloseTo(-0.1);
    // Thinner toward its end, and round beyond it.
    expect(lumpAt(arm, 0.2, 0.1, 0)).toBeCloseTo(0.04);
    expect(lumpAt(arm, 0.5, 0, 0)).toBeCloseTo(0.06);
    expect(lumpAt(egg, 0, 0.2, 0)).toBeCloseTo(0);
    expect(lumpAt(egg, 0.1, 0, 0)).toBeCloseTo(0);
    expect(lumpAt(egg, 0, 0, 0)).toBeLessThan(0);
  });

  it('lets one lump flow into the next, and takes hollows out', () => {
    const two: Lump[] = [ball, { ...ball, a: [0.21, 0, 0], soft: 0.06 }];
    // Between the two there is skin where neither reaches.
    expect(skinAt(two, 0.105, 0, 0)).toBeLessThan(lumpAt(ball, 0.105, 0, 0));
    expect(skinAt([ball, { ...ball, r0: 0.05, hollow: true }], 0, 0, 0)).toBeGreaterThan(0);
  });

  it('feels which way is out, and lays things on the skin', () => {
    const n = outAt([ball], [0.1, 0, 0]);
    expect(n[0]).toBeCloseTo(1, 2);
    const p = onto([ball], [0.3, 0.3, 0], 0.01);
    expect(Math.hypot(...p)).toBeCloseTo(0.11, 2);
  });

  it('shares a point between the bones near it', () => {
    const near = heldBy([ball, arm], [0.09, 0.07, 0]);
    expect(near).toHaveLength(4);
    expect(near.reduce((a, [, w]) => a + w, 0)).toBeCloseTo(1);
    expect(near[1][1]).toBeGreaterThan(0.01);
    expect(heldBy([ball, arm], [0.42, 0, 0])[0][0]).toBe(1);
  });

  it('draws one closed skin round it all, facing out', () => {
    const lumps = [ball, arm];
    const f = flesh(lumps, 0.02);
    const count = f.position.length / 3;
    expect(count).toBeGreaterThan(100);
    expect(Math.max(...f.index)).toBeLessThan(count);
    const edges = new Map<string, number>();
    for (let i = 0; i < f.index.length; i += 3) {
      const t = [f.index[i], f.index[i + 1], f.index[i + 2]];
      for (const k of [0, 1, 2]) {
        const [a, b] = [t[k], t[(k + 1) % 3]];
        edges.set(`${a} ${b}`, (edges.get(`${a} ${b}`) ?? 0) + 1);
      }
      const [a, b, c] = t.map((n) => f.position.slice(n * 3, n * 3 + 3) as unknown as V3);
      const u = [0, 1, 2].map((n) => b[n] - a[n]);
      const w = [0, 1, 2].map((n) => c[n] - a[n]);
      const face = [
        u[1] * w[2] - u[2] * w[1],
        u[2] * w[0] - u[0] * w[2],
        u[0] * w[1] - u[1] * w[0],
      ];
      const out = outAt(lumps, a);
      const size = Math.hypot(...face);
      if (size > 1e-6)
        expect((face[0] * out[0] + face[1] * out[1] + face[2] * out[2]) / size).toBeGreaterThan(0);
    }
    // Every edge is walked once each way: no holes.
    for (const key of edges.keys()) {
      const [a, b] = key.split(' ');
      expect(edges.get(`${b} ${a}`)).toBe(edges.get(key));
    }
    for (let i = 0; i < count; i++) {
      const p = f.position.slice(i * 3, i * 3 + 3);
      expect(Math.abs(skinAt(lumps, p[0], p[1], p[2]))).toBeLessThan(0.006);
      const w = f.weights.slice(i * 4, i * 4 + 4);
      expect(w[0] + w[1] + w[2] + w[3]).toBeCloseTo(1, 4);
    }
  });
});
