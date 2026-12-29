import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PUFFS, type Puff, puffAt, steam } from './steam';

const none = new THREE.Vector3();
const puff = (): Puff => ({ at: new THREE.Vector3(), wide: 0, thick: 0 });

describe('steam', () => {
  it('leaves the pipe small and rises, swelling as it thins', () => {
    const [young, old] = [puffAt(0, 0.3, none, puff()), puffAt(0, 3, none, puff())];
    expect(old.at.y).toBeGreaterThan(young.at.y);
    expect(old.wide).toBeGreaterThan(young.wide * 1.5);
    expect(old.thick).toBeLessThan(young.thick);
    expect(puffAt(0, 0, none, puff()).thick).toBe(0);
  });

  it('goes with the air', () => {
    const blown = puffAt(3, 9, new THREE.Vector3(-1, 0, 0), puff());
    expect(blown.at.x).toBeLessThan(puffAt(3, 9, none, puff()).at.x);
  });

  it('is one drawing, thicker when it blows hard', () => {
    const s = steam();
    const look = s.points.geometry.attributes.look;
    const all = () => Array.from({ length: PUFFS }, (_, i) => look.getY(i)).reduce((a, b) => a + b);
    s.update(5, none, 1);
    const calm = all();
    s.update(5, none, 2);
    expect(all()).toBeGreaterThanOrEqual(calm);
    s.update(5, none, 0);
    expect(all()).toBeLessThan(calm);
  });
});
