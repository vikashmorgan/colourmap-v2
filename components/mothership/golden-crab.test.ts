import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Crab } from '@/lib/art/space-crabs';
import { buildGoldenCrab, relief } from './golden-crab';

const crab = (o: Partial<Crab> = {}): Crab => ({
  id: 1,
  kind: 'golden',
  pos: [0, 0],
  y: 0,
  hp: 10,
  yaw: 0,
  state: 'run',
  since: 1,
  side: 1,
  turnAt: 1,
  push: [0, 0],
  hurt: 0,
  ...o,
});
const box = (g: THREE.Object3D) => {
  g.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(g, true);
};

describe('the golden crab', () => {
  it('is low and wide, and stands on the ground', () => {
    const v = buildGoldenCrab();
    v.update(0, crab());
    const b = box(v.group);
    const s = b.getSize(new THREE.Vector3());
    expect(s.x).toBeGreaterThan(s.y * 2);
    expect(Math.abs(b.min.y)).toBeLessThan(0.12);
    v.dispose();
  });

  it('is few enough draws for a phone', () => {
    let n = 0;
    buildGoldenCrab().group.traverse((o) => {
      if (o instanceof THREE.Mesh) n++;
    });
    expect(n).toBeLessThan(50);
  });

  it('keeps its feet on the ground as it runs sideways', () => {
    const v = buildGoldenCrab();
    for (let i = 0; i < 60; i++) {
      v.update(i / 30, crab({ pos: [(i / 30) * 7, 0] }));
      if (i % 10 === 9) expect(Math.abs(box(v.group).min.y)).toBeLessThan(0.15);
    }
    v.dispose();
  });

  it('rears up tall before it strikes', () => {
    const v = buildGoldenCrab();
    v.update(0, crab());
    const calm = box(v.group).max.y;
    for (let i = 1; i < 10; i++) v.update(i / 30, crab({ state: 'snap', since: i / 30 }));
    expect(box(v.group).max.y).toBeGreaterThan(calm + 0.5);
    v.update(2, crab({ state: 'drop' }));
    v.dispose();
  });

  it('has a shell with swellings and grooves, the same on both sides', () => {
    expect(relief(0.2, 0.3)).toBeGreaterThan(relief(0.2, 0.05));
    expect(relief(-0.6, -0.1)).toBeCloseTo(relief(0.6, -0.1));
  });
});
