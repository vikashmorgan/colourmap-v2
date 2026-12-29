import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { shop } from '@/components/robots/kit';
import { PEARLS, saxophone, TIP } from './horn';

describe('the saxophone', () => {
  const horn = saxophone(shop(null, false));
  const state = () => {
    const all: number[][] = [];
    horn.group.traverse((o) => {
      o.updateMatrix();
      all.push(o.matrix.toArray());
    });
    return all;
  };

  it('has a mouthpiece at one end and six keys going down the tube', () => {
    expect(PEARLS).toHaveLength(6);
    for (let i = 1; i < 6; i++) expect(PEARLS[i].y).toBeLessThan(PEARLS[i - 1].y);
    const box = new THREE.Box3().setFromObject(horn.group).expandByScalar(0.01);
    expect(box.containsPoint(TIP)).toBe(true);
  });

  it('moves another part for every key', () => {
    horn.press([0, 0, 0, 0, 0, 0]);
    const up = state();
    const moved = PEARLS.map((_, k) => {
      horn.press(PEARLS.map((_, i) => (i === k ? 1 : 0)));
      return state()
        .flatMap((m, i) => (m.every((v, j) => v === up[i][j]) ? [] : [i]))
        .join();
    });
    for (const m of moved) expect(m).not.toBe('');
    expect(new Set(moved).size).toBe(6);
  });
});
