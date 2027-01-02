import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LIMBS, signOf } from '@/lib/art/sky-lab-shapes';
import { labLight } from './colour';
import { Heat } from './heat';

const go = (x: Heat, secs: number, hand: [number, number, number] | null = null) => {
  for (let t = 0; t < secs; t += 1 / 30) x.update(t, 1 / 30, 1, hand);
};
const many = (x: Heat) => x.limbs.filter((l) => l.r > 0.01).length;

describe('ink and bodies of heat', () => {
  it('are as many limbs as the idea has, and the others melt away', () => {
    const b = new Heat('bodies', labLight(), true);
    b.way = 1;
    go(b, 2);
    expect(many(b)).toBe(LIMBS * 3);
    b.way = 0;
    go(b, 3);
    expect(many(b)).toBe(LIMBS);
    const i = new Heat('ink', labLight(), false);
    go(i, 1);
    expect(many(i)).toBe(signOf(1).length);
  });
  it('take fewer steps on a phone', () => {
    const steps = (fine: boolean) =>
      Number(
        /i < (\d+); i\+\+\) \{ float d/.exec(
          new Heat('ink', labLight(), fine).mesh.material.fragmentShader,
        )?.[1],
      );
    expect(steps(false)).toBeLessThan(steps(true));
  });
  it('warm up while you touch them', () => {
    const x = new Heat('ink', labLight(), true);
    const warm = () => x.limbs.reduce((n, l) => n + l.warm, 0);
    go(x, 1);
    const cool = warm();
    go(x, 2, [0, 0, 0.35]);
    expect(warm()).toBeGreaterThan(cool);
  });
  it('are seen from where the camera is', () => {
    const x = new Heat('ink', labLight(), true);
    x.group.position.set(0, 2, 0);
    x.group.updateMatrixWorld(true);
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(0, 2, 5);
    camera.updateMatrixWorld();
    x.mesh.onBeforeRender(
      ...([null, null, camera] as unknown as Parameters<typeof x.mesh.onBeforeRender>),
    );
    expect(x.mesh.material.uniforms.uEye.value.toArray()).toEqual([0, 0, 5]);
  });
});
