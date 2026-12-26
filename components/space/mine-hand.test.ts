import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PROPS } from '@/lib/art/old-mine';
import { mineHand } from './mine-hand';

const high = (g: THREE.Object3D) => new THREE.Box3().setFromObject(g, true).max.y;
const lampAt = (h: ReturnType<typeof mineHand>) => {
  h.group.updateMatrixWorld(true);
  return h.lamp.getWorldPosition(new THREE.Vector3());
};

describe('Lantern working in the mine', () => {
  it('fits under the lowest timber when it pushes a cart', () => {
    const h = mineHand(null);
    h.pose(0, 1);
    const lowest = Math.min(...PROPS.map((p) => p.high - 1.1 * p.thick - p.sag));
    expect(high(h.group)).toBeGreaterThan(1.4);
    expect(high(h.group)).toBeLessThan(lowest);
  });

  it('bends forward and down to push a cart', () => {
    const h = mineHand(null);
    h.pose(0, 0);
    const up = lampAt(h);
    h.pose(0, 1);
    const bent = lampAt(h);
    expect(bent.y).toBeLessThan(up.y - 0.05);
    expect(Math.hypot(bent.x - up.x, bent.z - up.z)).toBeGreaterThan(0.1);
  });

  it('walks as it goes along', () => {
    const h = mineHand(null);
    const legs = (gone: number) => {
      h.pose(gone, 1);
      const out: number[] = [];
      h.group.traverse((o) => {
        out.push(...o.quaternion.toArray());
      });
      return out;
    };
    expect(legs(0.3)).not.toEqual(legs(0));
  });

  it('puts every part in the air of the place it stands in', () => {
    const seen = new Set<THREE.Material>();
    mineHand(null, (m) => {
      seen.add(m);
      return m;
    });
    expect(seen.size).toBeGreaterThan(2);
  });
});
