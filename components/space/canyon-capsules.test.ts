import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  canyonHalf,
  canyonProfile,
  caveRoof,
  HALL,
  inCave,
  onCanyon,
} from '@/lib/art/space-canyon-land';
import { CAPSULES, capsulesView, ROVERS } from './canyon-capsules';

describe('what the miners left in the cave', () => {
  const v = capsulesView();
  const part = (name: string) => v.children.filter((o) => o.userData.canyon === name);
  const each = (g: THREE.Object3D, see: (s: number, off: number, y: number) => void) =>
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 5) {
        const { s, off } = onCanyon(p.getX(i), p.getZ(i));
        see(s, off, p.getY(i));
      }
    });

  it('has capsules in the cave, rovers, and lamps on the ceiling', () => {
    expect(part('capsules')).toHaveLength(2);
    expect(part('rover')).toHaveLength(ROVERS.length);
    expect(part('ceiling')).toHaveLength(1);
    for (const c of CAPSULES) expect(inCave(c.s)).toBeGreaterThan(20);
  });

  it('leaves the yellow hall as it was', () => {
    for (const o of v.children.filter((c) => c.userData.canyon))
      each(o, (s) => expect(s > HALL.from && s < HALL.to).toBe(false));
  });

  it('leaves the way free', () => {
    for (const o of [...part('capsules'), ...part('rover')])
      each(o, (s, off) => expect(Math.abs(off)).toBeGreaterThan(canyonHalf(s) - 1));
  });

  it('hangs the lamps under the roof and high over the riders', () => {
    each(part('ceiling')[0], (s, off, y) => {
      expect(y).toBeLessThan(caveRoof(s, off) + 1);
      expect(y - canyonProfile(s, off)).toBeGreaterThan(18);
    });
  });
});
