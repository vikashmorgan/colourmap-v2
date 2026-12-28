import { describe, expect, it } from 'vitest';
import { DEFAULT_SMALL } from '@/lib/art/small-robots';
import { Helper } from './helper';

const walk = (h: Helper, secs: number, from = 0, speed = 3) => {
  let z = from;
  for (let t = 0; t < secs; t += 1 / 30) {
    z += speed / 30;
    h.step({ pos: [10, z], yaw: 0, speed }, 1 / 30);
  }
  return z;
};

describe('the small robot that comes with you', () => {
  it('is out of sight while you ride, and runs up once you are on your feet', () => {
    const h = new Helper(DEFAULT_SMALL, null, { fine: false, floor: () => 5 });
    h.step(null, 1 / 30);
    expect(h.group.visible).toBe(false);
    h.step({ pos: [10, 0], yaw: 0, speed: 0 }, 1 / 30);
    expect(h.group.visible).toBe(true);
    expect(h.group.position.z).toBeLessThan(-4);
    expect(h.group.position.y).toBe(5);
    const z = walk(h, 6);
    expect(Math.hypot(h.group.position.x - 10, h.group.position.z - z)).toBeLessThan(3);
    h.step(null, 1 / 30);
    expect(h.group.visible).toBe(false);
    h.dispose();
  });

  it('goes up a slope with you, and as big as you are there', () => {
    const h = new Helper(DEFAULT_SMALL, null, { scale: 2, fine: false, floor: (_, z) => z * 0.2 });
    walk(h, 5, 0, 5);
    const { x, y, z } = h.group.position;
    expect(h.group.scale.x).toBe(2);
    expect(Math.abs(y - z * 0.2)).toBeLessThan(0.25);
    expect(Math.abs(x - 10)).toBeGreaterThan(1.4);
    h.dispose();
  });

  it('asks where it can stand, in the metres of the place', () => {
    const asked: number[] = [];
    const h = new Helper(DEFAULT_SMALL, null, {
      scale: 2,
      fine: false,
      floor: () => 0,
      hold: ([x, z], from) => {
        asked.push(x, from[0]);
        return [Math.max(11, x), z];
      },
    });
    walk(h, 3);
    expect(h.group.position.x).toBeGreaterThanOrEqual(11 - 1e-9);
    expect(asked.at(-1)).toBeGreaterThanOrEqual(11 - 1e-9);
    h.dispose();
  });
});
