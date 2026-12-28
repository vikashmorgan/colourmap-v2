import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import { canyonAt } from '@/lib/art/space-canyon-land';
import { GLASS } from '@/lib/art/space-canyon-sights';
import { glassView } from './canyon-glass';

describe('the broken dome of glass', () => {
  const v = glassView();
  const panes = v.children.find((o) => o.name === 'glass dome panes') as THREE.Mesh;

  it('has ribs and panes over the desert floor, light enough', () => {
    expect(v.position.y).toBe(MARS_GROUND);
    let tris = 0;
    v.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      tris += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
    });
    expect(tris).toBeGreaterThan(1000);
    expect(tris).toBeLessThan(80_000);
    expect(panes.material).toMatchObject({ transparent: true, depthWrite: false });
  });

  it('is open where you fly out, and you see through every pane', () => {
    const p = panes.geometry.attributes.position;
    expect(p.count).toBeGreaterThan(300);
    const { yaw } = canyonAt(GLASS.s);
    expect(panes.rotation.y).toBeCloseTo(yaw);
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      // Straight ahead, to where a jump takes you.
      if (z > 0 && Math.abs(x) < 22 && y > 0 && y < 38) throw new Error(`glass at ${x} ${y}`);
    }
  });
});
