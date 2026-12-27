import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { REACTOR, RINGS, reactorLight, reactorShell, ringGlow } from './shop-reactor';
import { sheetSkin, TownForge, V } from './town-kit';

const forge = () =>
  new TownForge(
    { sand: '#b3a695', copper: '#241d1a', burnt: '#30231e', iron: '#171210' },
    { neon: ['#ff4020', 1], window: ['#ffb060', 1], deep: ['#8a1408', 1] },
  );

describe('the reactor at the back of the electronics shop', () => {
  it('has three rings of neon, each smaller and deeper than the one before', () => {
    expect(RINGS).toHaveLength(3);
    for (const [i, ring] of RINGS.entries()) {
      expect(ring.r).toBeLessThan(i ? RINGS[i - 1].r : REACTOR.r);
      expect(ring.x).toBeLessThan(i ? RINGS[i - 1].x : 0);
      expect(ring.x).toBeGreaterThan(-REACTOR.deep);
    }
  });

  it('breathes, one ring after the other, and none of them ever goes out', () => {
    const over = (i: number) => Array.from({ length: 80 }, (_, k) => ringGlow(i, k * 0.1));
    for (const i of [0, 1, 2]) {
      expect(Math.min(...over(i))).toBeGreaterThanOrEqual(0.5);
      expect(Math.max(...over(i))).toBeGreaterThan(0.98);
      expect(Math.max(...over(i))).toBeLessThanOrEqual(1);
    }
    const peak = (i: number) =>
      over(i)
        .slice(0, 52)
        .indexOf(Math.max(...over(i).slice(0, 52)));
    expect(new Set([0, 1, 2].map(peak)).size).toBe(3);
  });

  it('is one drawing that looks out along +x, wherever it is hung', () => {
    const f = forge();
    let m = new THREE.Mesh();
    f.at(5, 3, 0, 0, () => {
      m = reactorLight(f);
    });
    m.geometry.computeBoundingBox();
    const box = m.geometry.boundingBox as THREE.Box3;
    expect(box.getCenter(V(0, 0, 0)).y).toBeCloseTo(3, 5);
    expect(box.max.y - 3).toBeLessThanOrEqual(REACTOR.r);
    expect(box.max.x).toBeLessThan(5.1);
    expect(box.min.x).toBeCloseTo(5 - REACTOR.deep, 5);
    expect((m.geometry.index?.count ?? 0) / 3).toBeLessThan(5000);
  });

  it('sits in a steel collar wider than its mouth', () => {
    const f = forge();
    reactorShell(f);
    const g = f.finish(V(0, 1, 0), [], [], sheetSkin('test', '1.0, 0.5, 0.2'));
    const box = new THREE.Box3().setFromObject(g);
    expect(box.max.z).toBeGreaterThan(REACTOR.r * 1.1);
    expect(box.max.x).toBeLessThan(0.6);
  });
});
