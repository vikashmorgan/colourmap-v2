import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { FireBall } from '@/lib/art/lizard-ride';
import { BALLS, FireBreath } from './fire';

const ball = (id: number, z: number, age: number): FireBall => ({
  id,
  pos: [0, 3, z],
  dir: [0, 0, 1],
  left: 50,
  age,
});
const hearts = (f: FireBreath) =>
  f.group.children.filter((o) => o instanceof THREE.Mesh && o.visible);

describe('the fire it spits', () => {
  it('leaves the drawn mouth and joins the line it flies on', () => {
    const f = new FireBreath(64);
    f.spit(1, new THREE.Vector3(1, 5, 0));
    f.update(1 / 60, [ball(1, 0.5, 0.01)], 700);
    const [heart] = hearts(f);
    expect(heart.position.y).toBeGreaterThan(4.5);
    f.update(1 / 60, [ball(1, 12, 0.3)], 700);
    expect(heart.position.toArray()).toEqual([0, 3, 12]);
    expect(f.light.intensity).toBeGreaterThan(0);
    f.dispose();
  });

  it('draws no more balls than it has, and goes dark when they are gone', () => {
    const f = new FireBreath(64);
    f.update(
      1 / 60,
      Array.from({ length: BALLS + 3 }, (_, i) => ball(i, i, 1)),
      700,
    );
    expect(hearts(f)).toHaveLength(BALLS);
    f.burst([0, 0, 0]);
    for (let i = 0; i < 180; i++) f.update(1 / 60, [], 700);
    expect(hearts(f)).toHaveLength(0);
    expect(f.light.intensity).toBeLessThan(0.1);
    f.dispose();
  });
});

describe('a flame out of a mouth', () => {
  it('goes the way it is blown, and dies away', () => {
    const f = new FireBreath(80);
    const at = new THREE.Vector3(0, 2, 0);
    for (let i = 0; i < 12; i++) {
      f.blow(at, new THREE.Vector3(0, 1, 0), 1, 1 / 30);
      f.update(1 / 30, [], 700);
    }
    expect(f.light.intensity).toBeGreaterThan(0);
    const { y } = f.light.position;
    expect(y).toBeGreaterThan(1.9);
    for (let i = 0; i < 120; i++) f.update(1 / 30, [], 700);
    expect(f.light.intensity).toBeLessThan(0.1);
    f.dispose();
  });
});
