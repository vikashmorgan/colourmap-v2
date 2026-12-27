import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FORCE } from '@/lib/art/duel-arenas';
import { fireArena } from './arena-fire';

const lampsOf = (v: ReturnType<typeof fireArena>) => {
  const all: THREE.PointLight[] = [];
  v.stage.traverse((o) => {
    if (o instanceof THREE.PointLight) all.push(o);
  });
  return all;
};

describe('the ring of fire', () => {
  it('has only the fire for light, the strongest behind your rival', () => {
    const v = fireArena(true);
    v.step(1);
    const lit = lampsOf(v).filter((l) => l.intensity > 0);
    const best = lit.reduce((a, b) => (b.intensity > a.intensity ? b : a));
    expect(best.position.z).toBeLessThan(-20);
    let sun = 0;
    v.stage.traverse((o) => {
      if (o instanceof THREE.DirectionalLight) sun++;
    });
    expect(sun).toBe(0);
    v.dispose();
  });

  it('flares at a heavy blow and settles again', () => {
    const v = fireArena(true);
    const power = () => lampsOf(v).reduce((n, l) => n + l.intensity, 0);
    v.step(1);
    const still = power();
    v.step(1.02, [{ at: [0, 0], power: 1 }]);
    expect(power()).toBeGreaterThan(still * 1.3);
    for (let t = 1.1; t < 7; t += 0.1) v.step(t);
    v.step(1 + (Math.PI * 2) / 0.1);
    expect(power()).toBeLessThan(still * 1.15);
    v.dispose();
  });

  it('runs its wildfire from the caller to where the rival stands', () => {
    const v = fireArena(true);
    const burst = lampsOf(v)[0];
    v.force([2, -5], FORCE.fire.wind + 0.3, [0, 6]);
    expect(burst.intensity).toBeGreaterThan(30);
    expect([burst.position.x, burst.position.z]).toEqual([2, -5]);
    v.force([0, 0], -1);
    expect(burst.intensity).toBe(0);
    v.dispose();
  });
});
