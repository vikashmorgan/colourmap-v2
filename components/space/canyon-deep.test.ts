import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  canyonEdge,
  canyonProfile,
  caveRoof,
  inCave,
  onCanyon,
  PORTALS,
} from '@/lib/art/space-canyon-land';
import { CABLE, cableAt, deepView, LINE, railAt } from './canyon-deep';

describe('the old mine past its works', () => {
  const v = deepView();
  const moving = v.group.children.find((o) => o.userData.moving) as THREE.Group;
  const spots = () => moving.children.map((o) => o.position.clone());

  it('keeps its train line beside the way and goes into the rock at both ends', () => {
    for (let s = LINE.from + 40; s < LINE.to - 40; s += 10) {
      const p = railAt(s);
      expect(p.y).toBeGreaterThan(canyonProfile(s, 0) + 6);
      expect(caveRoof(s, onCanyon(p.x, p.z).off)).toBeGreaterThan(p.y + 3);
    }
    for (const s of [LINE.from, LINE.to]) {
      const p = railAt(s);
      expect(Math.abs(onCanyon(p.x, p.z).off)).toBeGreaterThan(canyonEdge(s) + 15);
    }
  });

  it('hangs its cable high over the riders and under the roof', () => {
    for (let s = CABLE.from; s < CABLE.to; s += 7) {
      const y = cableAt(s).y - canyonProfile(s, CABLE.off);
      expect(y).toBeGreaterThan(20);
      expect(cableAt(s).y).toBeLessThan(caveRoof(s, CABLE.off));
    }
  });

  it('moves: the train runs and the buckets ride along', () => {
    v.update(5);
    const was = spots();
    v.update(6);
    const now = spots();
    expect(now.filter((p, i) => p.distanceTo(was[i]) > 3).length).toBeGreaterThan(12);
  });

  it('swings the bucket you go under, and it hangs still again after a while', () => {
    const lean = (you: number | null) => {
      let most = 0;
      for (let t = 0; t < 4; t += 0.05) {
        v.update(t, 0.05, you);
        for (const o of moving.children) most = Math.max(most, Math.abs(o.rotation.x));
      }
      return most;
    };
    // The wheel and the train do not lean, so what is left are the buckets.
    v.update(0, 60, null);
    const calm = lean(null);
    expect(lean((CABLE.from + CABLE.to) / 2)).toBeGreaterThan(calm + 0.15);
    v.update(4, 60, null);
    expect(lean(null)).toBeCloseTo(calm, 1);
  });

  it('has its side tunnels in the cave', () => {
    for (const p of PORTALS) expect(inCave(p.s)).toBeGreaterThan(0);
    expect(v.group.children.some((o) => o.userData.canyon === 'deep')).toBe(true);
    expect(v.group.children.some((o) => o.userData.canyon === 'line')).toBe(true);
  });
});
