import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { DISH_WON } from '@/lib/art/radio-tower';
import { type RadioTowerView, radioTower } from './radio-tower';

describe('the radio tower', () => {
  let t: RadioTowerView;
  beforeAll(() => {
    t = radioTower();
  }, 60_000);

  it('has no broken shapes and stays within its budget', () => {
    let tris = 0;
    t.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const p = o.geometry.attributes.position;
      for (const v of p.array) if (!Number.isFinite(v)) throw new Error('NaN');
      tris += (o.geometry.index?.count ?? p.count) / 3;
    });
    expect(tris).toBeLessThan(900_000);
  });

  it('turns its dish and puts its red light out', () => {
    t.look(DISH_WON);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(t.dish.quaternion);
    expect(up.angleTo(new THREE.Vector3(...DISH_WON))).toBeLessThan(0.001);
    const glow = t.dish.children[1];
    t.red(0);
    expect(glow.visible).toBe(false);
    t.red(1);
    expect(glow.visible).toBe(true);
  });
});
