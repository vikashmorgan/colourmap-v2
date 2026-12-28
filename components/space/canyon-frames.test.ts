import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import { FRAMES } from '@/lib/art/space-canyon-frames';
import { canyonEdge, canyonProfile, caveRoof, HALL, onCanyon } from '@/lib/art/space-canyon-land';
import { cornersOf, framesView, JOINTS } from './canyon-frames';

describe('the frames that hold the mine', () => {
  it('goes from wall to wall under the rock, clear of the race', () => {
    for (const m of FRAMES) {
      const at = cornersOf(m);
      expect(at).toHaveLength(JOINTS.length);
      at.forEach((p, i) => {
        const { s, off } = onCanyon(p.x, p.z);
        // The feet stand beyond where anybody rides, the rest is high over them, under the rock.
        if (i === 0 || i === at.length - 1) expect(Math.abs(off)).toBeGreaterThan(canyonEdge(s));
        else {
          expect(p.y).toBeLessThan(caveRoof(s, off));
          expect(p.y - canyonProfile(s, 0)).toBeGreaterThan(17);
        }
      });
      // No beam over the way is level.
      for (let i = 2; i < at.length - 1; i++)
        expect(Math.abs(at[i].y - at[i - 1].y)).toBeGreaterThan(0.5);
    }
  });

  it('is of steel and of timber, with lamps, and stays out of the yellow hall', () => {
    const v = framesView();
    expect(v.position.y).toBe(MARS_GROUND);
    const names = new Set<string>();
    v.traverse((o) => {
      if (typeof o.userData.canyon === 'string') names.add(o.userData.canyon);
      if (!(o instanceof THREE.Mesh) || !o.geometry.attributes.aBake) return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 211) {
        const { s } = onCanyon(p.getX(i), p.getZ(i));
        expect(s < HALL.from || s > HALL.to).toBe(true);
      }
    });
    expect(names).toEqual(new Set(['frames of steel', 'frames of timber']));
  });
});
