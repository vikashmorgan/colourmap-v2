import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { V } from '@/components/dali/solids';
import { guides, type Mane, strands } from './mane';

const mane: Mane = {
  clumps: 40,
  strands: 3,
  bends: 6,
  long: 0.5,
  sweep: [0.2, 0.26, -0.8],
  wave: 0.05,
  tint: (u) => new THREE.Color(u, 0, 0),
  wide: 0.002,
  part: 0.12,
  front: 0.4,
  seed: 7,
};
const head = V(0, 1.8, 0);
/** A skull, and shoulders flat at 1.6. */
const blocked = (x: number, y: number, z: number) =>
  Math.min(Math.hypot(x, y - 1.82, z) - 0.09, y - 1.6);

describe('long hair', () => {
  const lines = guides(mane, head, blocked);

  it('grows from the scalp and falls, never into the head or the shoulders', () => {
    expect(lines).toHaveLength(40);
    for (const l of lines) {
      expect(l[0].distanceTo(head)).toBeLessThan(0.16);
      expect(l[l.length - 1].y).toBeLessThan(l[0].y);
      for (const p of l.slice(3)) expect(blocked(p.x, p.y, p.z)).toBeGreaterThan(-0.004);
    }
  });

  it('is as long as asked, give or take', () => {
    for (const l of lines) {
      let long = 0;
      for (let i = 1; i < l.length; i++) long += l[i].distanceTo(l[i - 1]);
      expect(long).toBeGreaterThan(0.2);
      expect(long).toBeLessThan(0.75);
    }
  });

  it('has a dark band under the loose strands of every lock', () => {
    const g = strands(mane, lines, head);
    expect(g.index?.count).toBe(40 * (3 + 1) * 6 * 6);
    const at = g.attributes.position;
    const wide = (row: number) =>
      V(at.getX(row), at.getY(row), at.getZ(row)).distanceTo(
        V(at.getX(row + 1), at.getY(row + 1), at.getZ(row + 1)),
      );
    // The band comes first, then the strands: 7 rows of two each.
    expect(wide(4)).toBeGreaterThan(wide(14 + 4) * 2);
  });
});
