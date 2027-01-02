import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { constellation } from '@/lib/art/sky-lab-shapes';
import { labLight } from './colour';
import { Cloud, Stars } from './stars';

const go = (x: Stars, secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) x.update(t, 1 / 30, 1, null);
};
const glow = (x: Stars) => (x.lines.material as THREE.LineBasicMaterial).opacity;

describe('the stars', () => {
  it('are loose wishes, then a constellation, then a sphere of triangles', () => {
    const x = new Stars(labLight());
    go(x, 1);
    expect(glow(x)).toBe(0);
    x.way = 1;
    go(x, 4);
    expect(glow(x)).toBeGreaterThan(0.6);
    expect(x.lines.geometry.drawRange.count).toBe(constellation(1).lines.length * 2);
    x.way = 2;
    go(x, 4);
    const p = x.points.geometry.attributes.position;
    expect(p.count).toBe(42);
    expect(x.lines.geometry.drawRange.count).toBe(120 * 2);
    for (let i = 0; i < p.count; i++)
      expect(Math.hypot(p.getX(i), p.getY(i), p.getZ(i))).toBeCloseTo(0.95, 1);
  });
  it('gather where your hand is', () => {
    const x = new Stars(labLight());
    const off = () => {
      const p = x.points.geometry.attributes.position;
      let n = 0;
      for (let i = 0; i < p.count; i++) n += Math.hypot(p.getX(i) - 0.3, p.getY(i));
      return n;
    };
    go(x, 2);
    const before = off();
    for (let i = 0; i < 60; i++) x.update(2, 1 / 30, 1, [0.3, 0, 0.3]);
    expect(off()).toBeLessThan(before);
  });
});

describe('the cloud over the table', () => {
  it('goes from the sign it was to the sign you chose', () => {
    const x = new Cloud(labLight(), 1, 300);
    const { position, aFrom } = x.points.geometry.attributes;
    const was = Array.from(position.array);
    x.show(1);
    expect(Array.from(position.array)).toEqual(was);
    x.show(7);
    expect(Array.from(aFrom.array)).toEqual(was);
    expect(Array.from(position.array)).not.toEqual(was);
    const { uK } = (x.points.material as THREE.ShaderMaterial).uniforms;
    expect(uK.value).toBe(0);
    for (let i = 0; i < 100; i++) x.update(i / 30, 1 / 30);
    expect(uK.value).toBe(1);
  });
});
