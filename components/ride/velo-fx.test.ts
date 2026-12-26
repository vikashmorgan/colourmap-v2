import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BellRings, LightLine } from './velo-fx';

const lit = (l: LightLine) => l.mesh.geometry.getAttribute('aLit') as THREE.BufferAttribute;
const pos = (l: LightLine) => l.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;

describe('the line of light behind him', () => {
  it('starts at the wheel, runs back where he came from, and fades', () => {
    const l = new LightLine();
    for (let z = 0; z < 20; z++) l.update(new THREE.Vector3(0, 0, z), 1, 1 / 30);
    expect(pos(l).getZ(0)).toBe(19);
    expect(pos(l).getZ(20)).toBeLessThan(12);
    expect(lit(l).getX(0)).toBe(1);
    expect(lit(l).getX(20)).toBeLessThan(0.9);
    for (let i = 0; i < 200; i++) l.update(new THREE.Vector3(0, 0, 19), 0, 1 / 30);
    expect(lit(l).getX(6)).toBeLessThan(0.01);
    l.dispose();
  });

  it('draws no line across to a place far off', () => {
    const l = new LightLine();
    for (let z = 0; z < 5; z++) l.update(new THREE.Vector3(0, 0, z), 1, 1 / 30);
    l.update(new THREE.Vector3(500, 0, 0), 1, 1 / 30);
    for (let i = 0; i < pos(l).count; i++) expect(pos(l).getX(i)).toBeGreaterThan(400);
    l.dispose();
  });
});

describe('the rings of the bell', () => {
  it('run out from where it rang, and are gone at its reach', () => {
    const r = new BellRings();
    r.update([{ pos: [3, 1, 4], age: 0.2 }], 20, 48);
    const on = r.group.children.filter((c) => c.visible);
    expect(on).toHaveLength(3);
    expect(on[0].position.toArray()).toEqual([3, 1, 4]);
    expect(on[0].scale.x).toBeCloseTo(9.6);
    r.update([], 20, 48);
    expect(r.group.children.some((c) => c.visible)).toBe(false);
    r.dispose();
  });
});
