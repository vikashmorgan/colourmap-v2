import { describe, expect, it } from 'vitest';
import { DUNE_HIGH, DUNES, duneLift, holdIn, posts, START } from './lizard-land';
import { FALLEN_RING } from './mars-ring';

describe('the dunes you ride in', () => {
  it('rise as high as they are painted, and lie down where the desert is level', () => {
    let top = 0;
    for (let i = 0; i < 4000; i++) {
      const h = duneLift(DUNES.x + (i % 63) * 17, DUNES.z + Math.floor(i / 63) * 17, 0);
      expect(h).toBeGreaterThan(0);
      expect(h).toBeLessThanOrEqual(DUNE_HIGH + 0.12);
      top = Math.max(top, h);
    }
    expect(top).toBeGreaterThan(DUNE_HIGH * 0.6);
    expect(duneLift(DUNES.x, DUNES.z, 1)).toBeCloseTo(0.12);
  });

  it('start you inside them, clear of everything, facing the fallen ring', () => {
    const [x, z] = START.at;
    expect(Math.hypot(x - DUNES.x, z - DUNES.z)).toBeLessThan(DUNES.r);
    expect(holdIn(posts(), START.at, 2)).toEqual(START.at);
    const to = Math.atan2(FALLEN_RING.x - x, FALLEN_RING.z - z);
    expect(Math.abs(to - START.yaw)).toBeLessThan(0.3);
  });

  it('has the ring’s feet standing in it as something solid', () => {
    const near = posts().filter(
      (p) => Math.hypot(p.x - FALLEN_RING.x, p.z - FALLEN_RING.z) < FALLEN_RING.r + 60,
    );
    expect(near.length).toBeGreaterThan(0);
  });

  it('pushes you out of a post, even from its middle, and back in from the edge', () => {
    const post = { x: DUNES.x, z: DUNES.z, r: 10 };
    const gap = (p: [number, number]) => Math.hypot(p[0] - post.x, p[1] - post.z);
    expect(gap(holdIn([post], [post.x + 3, post.z + 1], 2))).toBeCloseTo(12);
    expect(gap(holdIn([post], [post.x, post.z], 2))).toBeCloseTo(12);
    expect(holdIn([post], [post.x + 11, post.z + 11], 2)).toEqual([post.x + 11, post.z + 11]);
    expect(gap(holdIn([], [DUNES.x + DUNES.r * 2, DUNES.z], 2))).toBeCloseTo(DUNES.r);
  });

  it('lets you over a post when you are higher than its top', () => {
    const post = { x: DUNES.x, z: DUNES.z, r: 10, top: 5 };
    const p: [number, number] = [post.x + 3, post.z];
    expect(holdIn([post], p, 2, 6)).toEqual(p);
    expect(holdIn([post], p, 2, 1)).not.toEqual(p);
    expect(holdIn([post], p, 2)).not.toEqual(p);
  });
});
