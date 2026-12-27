import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { handOn, LANCE, Lance, mouthOf, Shard } from './lance';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

describe('a lance', () => {
  it('is longer than anybody is tall, with its light at the end', () => {
    const box = new THREE.Box3().setFromObject(new Lance(null).group);
    expect(box.max.y - box.min.y).toBeGreaterThan(2.3);
    expect(box.min.y).toBeLessThan(LANCE.foot);
    expect(mouthOf(false)).toBe(LANCE.mouth);
  });

  it('lets the front hand slide, but not off the shaft', () => {
    const up = v(0, 1, 0);
    const near = handOn(v(0, 0, 0), up, v(0.2, 0.1, 0));
    expect(near).toBeCloseTo(0.46);
    expect(handOn(v(0, 0, 0), up, v(0, 5, 0))).toBe(LANCE.far);
    expect(handOn(v(0, 0, 0), up, v(0, -5, 0))).toBe(LANCE.near);
  });

  it('is cut in two: the foot is gone and the light comes down to the hands', () => {
    const l = new Lance(null);
    expect(l.whole).toBe(true);
    l.snap(true);
    expect(l.whole).toBe(false);
    expect(mouthOf(true)).toBeLessThan(0.6);
    let shown = 0;
    l.group.traverseVisible((o) => {
      if (o instanceof THREE.Mesh) shown++;
    });
    l.snap(false);
    let all = 0;
    l.group.traverseVisible((o) => {
      if (o instanceof THREE.Mesh) all++;
    });
    expect(all).toBeGreaterThan(shown);
  });

  it('trails its cloth behind it', () => {
    const l = new Lance(null);
    const hung = (l as unknown as { hung: { lag: THREE.Vector3 }[] }).hung;
    l.sway(1 / 60);
    for (let i = 0; i < 40; i++) {
      l.group.position.x += 0.08;
      l.sway(1 / 60);
    }
    for (const h of hung) expect(h.lag.x).toBeLessThan(-0.3);
    for (let i = 0; i < 90; i++) l.sway(1 / 60);
    for (const h of hung) expect(h.lag.y).toBeLessThan(-0.95);
  });

  it('drops its foot, which falls, lies on the floor and is gone', () => {
    const l = new Lance(null);
    l.group.position.set(1, 1.2, 0);
    const s = l.shard(new THREE.Matrix4(), v(0, 3, -1));
    expect(s.group.position.distanceTo(v(1, 1.2, 0))).toBeLessThan(0.01);
    let there = true;
    let low = 9;
    for (let t = 0; t < Shard.LIFE - 0.7; t += 1 / 60) {
      there = s.update(1 / 60);
      low = Math.min(low, s.group.position.y);
    }
    expect(there).toBe(true);
    expect(low).toBeCloseTo(0.06);
    const along = v(0, 1, 0).applyQuaternion(s.group.quaternion);
    expect(Math.abs(along.y)).toBeLessThan(0.3);
    for (let i = 0; i < 60; i++) there = s.update(1 / 60);
    expect(there).toBe(false);
  });
});
