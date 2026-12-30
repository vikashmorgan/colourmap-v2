import { describe, expect, it } from 'vitest';
import { FOLLOW, follow, newPal, type Pal, prowl, SHY, type Vec2 } from './small-follow';
import { gaitOf } from './small-gaits';

const g = gaitOf('monkey');
const gap = (p: Pal, at: Vec2) => Math.hypot(p.pos[0] - at[0], p.pos[1] - at[1]);
const you = (pos: Vec2, speed = 0, yaw = 0) => ({ pos, yaw, speed });

describe('your small robot beside you', () => {
  it('keeps up when you walk and when you sprint', () => {
    for (const speed of [4, 11]) {
      const p = newPal([1, 0]);
      let z = 0;
      for (let t = 0; t < 8; t += 1 / 30) {
        z += speed / 30;
        follow(p, g, you([0, z], speed), 1 / 30);
      }
      expect(gap(p, [0, z])).toBeLessThan(2.4);
      // At your left and not behind you, or the picture's edge cuts it off.
      expect(p.pos[0]).toBeGreaterThan(0.9);
      expect(p.pos[1] - z).toBeGreaterThan(-0.3);
      expect(p.go).toBe(1);
    }
  });

  it('comes to your side and stops there, not on your feet', () => {
    const p = newPal([0, -8]);
    for (let t = 0; t < 8; t += 1 / 30) follow(p, g, you([0, 0]), 1 / 30);
    expect(p.speed).toBeCloseTo(0);
    expect(p.go).toBe(0);
    expect(gap(p, [0, 0])).toBeGreaterThan(0.7);
    expect(gap(p, [0, 0])).toBeLessThan(2.4);
    const at = [...p.pos];
    // Turning round where you stand does not send it round you.
    for (let t = 0; t < 2; t += 1 / 30) follow(p, g, you([0, 0], 0, 3), 1 / 30);
    expect(p.pos).toEqual(at);
  });

  it('is there again when you left it far behind, on ground that holds it', () => {
    const p = newPal([0, 0]);
    expect(follow(p, g, you([0, 90], 9), 1 / 30, ([x, z]) => [x + 1, z])).toBe(true);
    expect(gap(p, [0, 90])).toBeLessThan(FOLLOW.back + 2);
    expect(follow(p, g, you([0, 90], 9), 1 / 30)).toBe(false);
  });

  it('does not run at a wall for ever', () => {
    const p = newPal([0, 0]);
    const wall = ([x, z]: Vec2): Vec2 => [x, z > 2 && z < 12 ? 2 : z];
    let jumped = false;
    for (let t = 0; t < 9 && !jumped; t += 1 / 30)
      jumped = follow(p, g, you([0, 20]), 1 / 30, wall);
    expect(jumped).toBe(true);
    expect(p.pos[1]).toBeGreaterThan(12);
  });
});

describe('one left alone in a mine', () => {
  const spots: Vec2[] = [
    [0, 0],
    [4, 0],
    [2, 3],
  ];
  it('creeps from place to place, and waits in between', () => {
    const p = newPal([0, 0]);
    let [moved, waited] = [0, 0];
    let i = 0;
    for (let t = 0; t < 60; t += 1 / 30) {
      const from = [...p.pos] as Vec2;
      prowl(p, g, spots, [], 1 / 30, () => (i++ * 0.37) % 1);
      if (gap(p, from) > 0) moved++;
      else waited++;
      expect(gap(p, [2, 1])).toBeLessThan(4);
    }
    expect(moved).toBeGreaterThan(100);
    expect(waited).toBeGreaterThan(100);
  });

  it('runs from whoever comes near', () => {
    const p = newPal([0, 0]);
    const near: Vec2 = [-1, 0];
    let top = 0;
    for (let t = 0; t < 2; t += 1 / 30) {
      prowl(p, g, spots, [near], 1 / 30, () => 0);
      top = Math.max(top, p.speed);
    }
    expect(gap(p, near)).toBeGreaterThan(SHY.from);
    expect(top).toBeGreaterThan(g.pace * 1.5);
  });

  it('stays when it knows no place', () => {
    const p = newPal([1, 1]);
    for (let t = 0; t < 3; t += 1 / 30) prowl(p, g, [], [], 1 / 30, () => 0);
    expect(gap(p, [1, 1])).toBeLessThan(0.4);
  });
});
