import { describe, expect, it } from 'vitest';
import { skin } from './nets';

const ball = (x: number, y: number, z: number) => Math.hypot(x, y, z) - 3;

/** The volume a closed skin holds: below 0 when it faces inward. */
function volume(g: ReturnType<typeof skin>) {
  const p = g.attributes.position;
  const i = g.index?.array ?? [];
  let v = 0;
  for (let t = 0; t < i.length; t += 3) {
    const [a, b, c] = [i[t], i[t + 1], i[t + 2]];
    v +=
      (p.getX(a) * (p.getY(b) * p.getZ(c) - p.getZ(b) * p.getY(c)) -
        p.getY(a) * (p.getX(b) * p.getZ(c) - p.getZ(b) * p.getX(c)) +
        p.getZ(a) * (p.getX(b) * p.getY(c) - p.getY(b) * p.getX(c))) /
      6;
  }
  return v;
}

describe('skinning a shape', () => {
  it('lies on the surface and holds what the shape holds', () => {
    const g = skin(ball, [-5, -5, -5], [5, 5, 5], 0.5);
    const p = g.attributes.position;
    expect(p.count).toBeGreaterThan(200);
    for (let i = 0; i < p.count; i++)
      expect(Math.abs(ball(p.getX(i), p.getY(i), p.getZ(i)))).toBeLessThan(0.12);
    expect(volume(g)).toBeGreaterThan(105);
    expect(volume(g)).toBeLessThan(118);
  });

  it('can face inward, for a hollow', () => {
    expect(volume(skin(ball, [-5, -5, -5], [5, 5, 5], 0.5, true))).toBeLessThan(-105);
  });
});
