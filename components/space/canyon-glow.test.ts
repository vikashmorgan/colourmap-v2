import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAVE, HALL, onCanyon, STREAM, WATER } from '@/lib/art/space-canyon-land';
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

  it('never lie across the hall: it stays open overhead and before you', () => {
    for (const c of list) expect(c.long).toBeLessThan(26);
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
