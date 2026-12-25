import { describe, expect, it } from 'vitest';
import { MINE } from '@/lib/art/deep-mine';
import { MARS_GROUND, type Vec3 } from '@/lib/art/space';
import { GLOW_UP, GroundLight, glowAt, SHADOW_UP, shadowAt } from './ground-light';

const over = (up: number): Vec3 => [-300, MARS_GROUND + up, 3300];

describe('your ship on the sand', () => {
  it('has a darker shadow the lower it flies, and none high up', () => {
    expect(shadowAt(6)).toBeGreaterThan(shadowAt(60));
    expect(shadowAt(SHADOW_UP + 1)).toBe(0);
  });

  it('lights the sand under its engines when low, more on boost', () => {
    expect(glowAt(8, true)).toBeGreaterThan(glowAt(8, false));
    expect(glowAt(GLOW_UP + 1, true)).toBe(0);
  });

  it('shows only near the sand of Mars, and not over the deep mine', () => {
    const g = new GroundLight();
    g.update(true, over(10), 0, false);
    expect(g.group.visible).toBe(true);
    g.update(true, over(SHADOW_UP + 20), 0, false);
    expect(g.group.visible).toBe(false);
    g.update(false, over(10), 0, false);
    expect(g.group.visible).toBe(false);
    g.update(true, [MINE.x, MARS_GROUND + 10, MINE.z], 0, false);
    expect(g.group.visible).toBe(false);
  });
});
