import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CANYON_TRACK } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { besideCanyon, canyonHalf, canyonProfile, onCanyon } from '@/lib/art/space-canyon-land';
import {
  CANYON_MOUTHS,
  CROSSINGS,
  crossingLines,
  LINES,
  ROW_OFF,
} from '@/lib/art/space-canyon-pipes';
import { newRally, yourRacer } from '@/lib/art/space-rally';
import { pipeCurve, pipesView } from './canyon-pipes';

/** How near the middle of the way a view comes, low over it. */
const inTheWay = (v: THREE.Object3D, ok = 0) => {
  let bad = 0;
  let tris = 0;
  v.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.geometry.attributes.aBake) return;
    const p = o.geometry.attributes.position;
    tris += (o.geometry.index?.count ?? p.count) / 3;
    for (let i = 0; i < p.count; i += 53) {
      const { s, off } = onCanyon(p.getX(i), p.getZ(i));
      const over = p.getY(i) - canyonProfile(s, off);
      if (over > 0.5 && over < 9 && Math.abs(off) < Math.min(canyonHalf(s) - 1, ROW_OFF - 4) - ok)
        bad++;
    }
  });
  return { bad, tris };
};

describe('the pipelines in the scene', () => {
  const v = pipesView(true);

  it('draws every crossing and every pipeline on the desert floor, off the way', () => {
    expect(v.group.position.y).toBe(MARS_GROUND);
    const names = new Set<string>();
    v.group.traverse((o) => {
      if (typeof o.userData.canyon === 'string') names.add(o.userData.canyon);
    });
    expect(names).toEqual(new Set(['crossing', 'pipeline', 'mouths']));
    const { bad, tris } = inTheWay(v.group);
    expect(bad).toBe(0);
    expect(tris).toBeGreaterThan(20_000);
    expect(tris).toBeLessThan(400_000);
    expect(LINES.length).toBeGreaterThan(3);
  });

  it('bends each pipe through its own corners', () => {
    const pts = crossingLines(CROSSINGS[0])[0];
    const curve = pipeCurve(pts);
    expect(curve.getPoint(0).toArray()).toEqual(pts[0]);
    expect(curve.getPoint(1).x).toBeCloseTo(pts[pts.length - 1][0]);
  });

  it('blasts before you as you race toward its mouths, and only then', () => {
    expect(v.update(null, 0)).toBeNull();
    const r = newRally(CANYON_TRACK);
    r.phase = 'race';
    const you = yourRacer(r);
    you.speed = 130;
    let heard = 0;
    const last = Math.min(...CANYON_MOUTHS.map((m) => m.s));
    for (let t = 0; t < 4; t += 0.05) {
      const [x, z] = besideCanyon(last - 260 + 130 * t, 0);
      you.pos = [x, you.pos[1], z];
      if (v.update(r, t)) heard++;
    }
    expect(heard).toBeGreaterThan(0);
  });
});
