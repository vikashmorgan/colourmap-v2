import { describe, expect, it } from 'vitest';
import { MARK_SIZE, Tracks, Trail } from './tracks';

const flat = () => 0;
const corners = (t: Tracks, mark: number) => {
  const p = t.mesh.geometry.attributes.position;
  return [0, 1, 2, 3].map((k) => [
    p.getX(mark * 4 + k),
    p.getY(mark * 4 + k),
    p.getZ(mark * 4 + k),
  ]);
};
const middle = (t: Tracks, mark: number) => {
  const c = corners(t, mark);
  return [0, 2].map((axis) => c.reduce((sum, p) => sum + p[axis], 0) / 4);
};

describe('marks in the sand', () => {
  it('lies on the slope of the sand, just over it', () => {
    const t = new Tracks(4, (x, z) => 0.3 * x - 0.1 * z);
    expect(t.press('paw', 10, 20, 0.7)).toBe(true);
    for (const [x, y, z] of corners(t, 0)) {
      expect(y).toBeGreaterThan(0.3 * x - 0.1 * z);
      expect(y).toBeLessThan(0.3 * x - 0.1 * z + 0.1);
    }
  });

  it('points the way it was made', () => {
    const t = new Tracks(4, flat);
    t.press('tail', 0, 0, Math.PI / 2);
    const xs = corners(t, 0).map((c) => c[0]);
    expect(Math.max(...xs)).toBeCloseTo(MARK_SIZE.tail[1]);
  });

  it('leaves nothing on rock', () => {
    const t = new Tracks(4, (x) => (x > 5 ? null : 0));
    expect(t.press('boot', 8, 0, 0)).toBe(false);
    expect(t.left).toBe(0);
  });

  it('leaves a small round dot for the point of a sword', () => {
    const t = new Tracks(4, flat);
    expect(t.press('dot', 3, 4, 0)).toBe(true);
    expect(middle(t, 0)).toEqual([expect.closeTo(3), expect.closeTo(4)]);
    expect(t.mesh.geometry.attributes.aKind.getX(0)).toBe(4);
    expect(MARK_SIZE.dot[0]).toBeLessThan(MARK_SIZE.boot[0]);
  });

  it('lays a single print low, so the foot standing in it is not covered', () => {
    const t = new Tracks(4, flat);
    for (const mark of ['sole', 'toes'] as const) expect(t.press(mark, 0, 0, 0)).toBe(true);
    for (const [, y] of [...corners(t, 0), ...corners(t, 1)]) {
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(0.03);
    }
  });

  it('gives the place of the oldest mark to a new one', () => {
    const t = new Tracks(2, flat);
    for (const x of [1, 2, 3]) t.press('boot', x, 0, 0);
    expect(middle(t, 0)[0]).toBeCloseTo(3);
    expect(middle(t, 1)[0]).toBeCloseTo(2);
  });
});

describe('a trail', () => {
  it('leaves evenly spaced steps, left and right, however fast it goes', () => {
    const t = new Tracks(40, flat);
    const v = new Trail(t, 'boot', 1, 0.2);
    v.go(0, 0, true);
    v.go(0, 0.4, true);
    expect(t.left).toBe(0);
    v.go(0, 4.5, true);
    expect(t.left).toBe(4);
    const [a, b] = [middle(t, 0), middle(t, 1)];
    expect(b[1] - a[1]).toBeCloseTo(1);
    // It walks toward +z, so its left is +x.
    expect(a[0]).toBeCloseTo(0.2);
    expect(b[0]).toBeCloseTo(-0.2);
  });

  it('breaks while it is off the sand', () => {
    const t = new Tracks(40, flat);
    const v = new Trail(t, 'tail', 1);
    v.go(0, 0, true);
    v.go(0, 5, false);
    v.go(0, 9, true);
    expect(t.left).toBe(0);
    v.go(0, 10.5, true);
    expect(t.left).toBe(1);
  });
});
