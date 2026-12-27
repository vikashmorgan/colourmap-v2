import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  CAVE,
  canyonEdge,
  canyonProfile,
  HALL,
  onCanyon,
  SPLITS,
  STREAM,
  WATER,
} from '@/lib/art/space-canyon-land';
import { caveCrystals, caveGlow, clearAt, stillWater } from './canyon-glow';

describe('the crystals of the old mine', () => {
  const list = caveCrystals();

  it('are rocky at first and clear in the hall', () => {
    expect(clearAt(CAVE.from + 60)).toBeLessThan(0.3);
    expect(clearAt((HALL.from + HALL.to) / 2)).toBeGreaterThan(0.8);
  });

  it('crowd both sides of the hall and leave the way free', () => {
    const sides = { left: 0, right: 0, elsewhere: 0 };
    for (const c of list) {
      const { s, off } = onCanyon(c.at.x, c.at.z);
      if (s < HALL.from - 5 || s > HALL.to + 5) sides.elsewhere++;
      else if (off > 0) sides.left++;
      else sides.right++;
    }
    expect(sides.left).toBeGreaterThan(300);
    expect(sides.right).toBeGreaterThan(300);
    expect(sides.elsewhere).toBeLessThan(sides.left + sides.right);
  });

  it('stand in the way only where the rules hold you off, and else pass over your head', () => {
    const great = SPLITS.filter((p) => p.crystal);
    for (const c of list)
      for (let k = 0; k <= 1; k += 0.1) {
        const p = c.at.clone().addScaledVector(c.up, c.long * k);
        const { s, off } = onCanyon(p.x, p.z);
        if (p.y > canyonProfile(s, off) + 5 || Math.abs(off) > canyonEdge(s) - 14) continue;
        const near = great.some((g) => Math.hypot(s - g.from, off - g.off) < g.half + 5);
        expect(near, `${s.toFixed()} ${off.toFixed()}`).toBe(true);
      }
  });

  it('are fewer on a phone', () => {
    expect(caveCrystals(0.6).length).toBeLessThan(list.length);
  });
});

describe('the light of the cave', () => {
  it('has rays, motes, still water, and all of it again under the water', () => {
    const g = caveGlow(true);
    const down = g.children.find((o) => o.userData.mirror);
    expect(down?.scale.y).toBe(-1);
    expect(down?.children.length).toBe(2);
    expect(g.children.some((o) => o instanceof THREE.Points)).toBe(true);
  });

  it('lays the water flat at its level, past the stream', () => {
    const p = stillWater().geometry.attributes.position;
    for (let i = 0; i < p.count; i++) expect(p.getY(i)).toBe(WATER);
    expect(HALL.to).toBeGreaterThan(STREAM.to);
  });
});
