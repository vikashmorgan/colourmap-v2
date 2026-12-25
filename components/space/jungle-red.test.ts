import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { jungleLand } from '@/lib/art/jungle-land';
import {
  cascade,
  clearGlass,
  fallSkin,
  groundAt,
  redGlass,
  redLake,
  tubeGeometry,
  vapour,
} from './jungle-red';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

describe('the red', () => {
  it('fills the lake and the rivers, flat, and nowhere but there', () => {
    const lake = redLake();
    expect(lake.userData.redLake).toBe(true);
    const [p, shore] = [lake.geometry.attributes.position, lake.geometry.attributes.aShore];
    let wet = 0;
    for (const i of lake.geometry.index?.array ?? []) {
      expect(Math.abs(p.getY(i))).toBeLessThan(1);
      expect(shore.getX(i)).toBeLessThan(90);
      if (shore.getX(i) < 0) wet++;
    }
    expect(wet).toBeGreaterThan(1000);
  });

  it('runs along a tube: the length goes on from where the last one ended', () => {
    const a = tubeGeometry([V(0, 0, 0), V(50, 10, 0), V(100, 0, 0)], 4);
    const b = tubeGeometry([V(0, 0, 0), V(50, 10, 0), V(100, 0, 0)], 4, a.l);
    expect(a.l).toBeGreaterThan(100);
    const starts = (g: THREE.BufferGeometry) => {
      let least = 1e9;
      const run = g.attributes.aRun;
      for (let i = 0; i < run.count; i++) least = Math.min(least, run.getX(i));
      return least;
    };
    expect(starts(a.g)).toBeCloseTo(0);
    expect(starts(b.g)).toBeCloseTo(a.l, 0);
    expect(a.g.attributes.aRun.count).toBe(a.g.attributes.position.count);
  });

  it('falls from the lip down to where it is told, away from the rock', () => {
    const g = cascade([10, 200, 0], 0, 8, 20, 0);
    g.computeBoundingBox();
    const box = g.boundingBox as THREE.Box3;
    expect(box.max.y).toBeGreaterThan(195);
    expect(box.min.y).toBeLessThan(26);
    expect(box.max.x).toBeGreaterThan(20);
    expect(g.attributes.aSide.count).toBe(g.attributes.position.count);
  });

  it('is seen through glass, and lets steam rise where it lands', () => {
    for (const m of [redGlass(), clearGlass(), fallSkin()]) expect(m.transparent).toBe(true);
    const v = vapour([{ at: V(0, 0, 0), r: 5, up: 40, n: 6, rose: 0.5 }]);
    expect(v.userData.vents).toBe(1);
    expect(v.frustumCulled).toBe(false);
  });

  it('never counts the lake bed as ground to stand on', () => {
    expect(groundAt(0, 0)).toBe(0);
    expect(groundAt(1500, 900)).toBeCloseTo(Math.max(0, jungleLand(1500, 900)));
  });
});
