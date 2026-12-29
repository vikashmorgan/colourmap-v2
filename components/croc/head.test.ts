import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ball } from '@/components/dali/solids';
import { Smith, V } from '@/components/tower/smith';
import { jackHead, leaves, scute } from './head';
import { JACK } from './skin';

describe("Crocodile Jack's head", () => {
  const m = new Smith(0.4);
  jackHead(m, 0.024);
  const g = m.finish();
  g.computeBoundingBox();
  const size = (g.boundingBox as THREE.Box3).getSize(V());

  it('is a long snout, not a round face', () => {
    expect((g.boundingBox as THREE.Box3).max.z).toBeGreaterThan(size.x);
  });

  it('is the same on both sides', () => {
    const b = g.boundingBox as THREE.Box3;
    expect(b.max.x + b.min.x).toBeCloseTo(0, 1);
  });

  it('takes off his glasses and puts out his tongue when he is bare', () => {
    const kinds = (bare: boolean) => {
      const one = new Smith(0.4);
      jackHead(one, 0.03, bare);
      const look = one.finish().getAttribute('aLook');
      return new Set(Array.from({ length: look.count }, (_, i) => look.getX(i)));
    };
    const [worn, bare] = [kinds(false), kinds(true)];
    for (const k of [JACK.iris.paint, JACK.tongue.paint]) {
      expect(worn.has(k)).toBe(false);
      expect(bare.has(k)).toBe(true);
    }
  });

  it('finds where a line leaves a solid', () => {
    const p = leaves(ball([0, 0, 0], 0.2), V(), V(0, 0, 3), 1);
    expect(p.z).toBeCloseTo(0.2, 2);
  });

  it('stands a plate the way it is told', () => {
    const one = new Smith();
    scute(one, V(0, 1, 0), V(0, 1, 0), V(0, 0, 1), 0.1);
    const s = one.finish();
    s.computeBoundingBox();
    expect((s.boundingBox as THREE.Box3).max.y).toBeGreaterThan(1.05);
    expect((s.boundingBox as THREE.Box3).max.y).toBeLessThan(1.2);
  });
});
