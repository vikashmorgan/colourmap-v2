import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import { COMMUNE } from '@/lib/art/space-canyon-commune';
import { canyonEdge, onCanyon } from '@/lib/art/space-canyon-land';
import { CampForge } from './canyon-camp';
import {
  BLACK,
  bear,
  communeView,
  dish,
  factory,
  fuelDome,
  oldPaint,
  star,
} from './canyon-commune';
import type { Smoke } from './town-kit';

describe("the communists' ground", () => {
  const v = communeView();

  it('has the headquarters, the launch stand and the factories', () => {
    expect(v.position.y).toBe(MARS_GROUND);
    const names = new Set<string>();
    v.traverse((o) => {
      if (typeof o.userData.canyon === 'string') names.add(o.userData.canyon);
    });
    expect(names).toEqual(new Set(COMMUNE.map((c) => `commune-${c.kind}`)));
  });

  it('leaves the way free, and is light enough', () => {
    let tris = 0;
    v.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || !o.geometry.attributes.aBake) return;
      const p = o.geometry.attributes.position;
      tris += (o.geometry.index?.count ?? p.count) / 3;
      for (let i = 0; i < p.count; i += 97) {
        const { s, off } = onCanyon(p.getX(i), p.getZ(i));
        expect(Math.abs(off)).toBeGreaterThan(canyonEdge(s) - 1);
      }
    });
    expect(tris).toBeGreaterThan(50_000);
    expect(tris).toBeLessThan(180_000);
  });

  it('never uses a pure black', () => {
    for (const c of Object.values(BLACK)) expect(c).not.toMatch(/^#0{3,6}$/);
  });

  it('paints its factories in old colours, far lighter than the headquarters', () => {
    const light = (c: string) => new THREE.Color(c).getHSL({ h: 0, s: 0, l: 0 }).l;
    for (const seed of [1, 2, 3, 4])
      expect(light(oldPaint(seed).burnt)).toBeGreaterThan(light(BLACK.burnt) * 3);
    expect(new Set([1, 2, 3, 4].map((s) => oldPaint(s).burnt)).size).toBe(4);
  });

  it('stands its bears up on their stones, paws toward whoever comes', () => {
    const f = new CampForge(BLACK);
    bear(f, 2, 1);
    const box = new THREE.Box3().setFromObject(
      f.finish(new THREE.Vector3(0, 1, 0), [], [], new THREE.MeshBasicMaterial()),
    );
    expect(box.max.y).toBeGreaterThan(6.5);
    expect(box.max.y).toBeLessThan(9);
    expect(-box.min.x).toBeGreaterThan(box.max.x);
    // Heavy: more than half as wide as he is tall.
    expect(box.max.z - box.min.z).toBeGreaterThan(box.max.y / 2);
  });

  it('turns the hollow of its dishes up and toward the way', () => {
    const f = new CampForge(BLACK);
    dish(f, 30, 26, 1);
    const box = new THREE.Box3().setFromObject(
      f.finish(new THREE.Vector3(0, 1, 0), [], [], new THREE.MeshBasicMaterial()),
    );
    expect(box.max.y).toBeGreaterThan(50);
    expect(box.max.z - box.min.z).toBeGreaterThan(55);
    // The ear before the bowl leans to -x, over the way.
    expect(-box.min.x).toBeGreaterThan(box.max.x);
  });

  it('smokes from every chimney of a factory', () => {
    const smoke: Smoke[] = [];
    factory(new CampForge(BLACK), 1, 3, smoke);
    expect(smoke).toHaveLength(3);
    for (const s of smoke) expect(s.at.y).toBeGreaterThan(30);
  });

  it('lights its star and the round of its domes', () => {
    for (const build of [
      (f: CampForge) => star(f, 4, 0, 10, 0),
      (f: CampForge) => fuelDome(f, 20, 2),
    ]) {
      const f = new CampForge(BLACK);
      build(f);
      const made = f.finish(new THREE.Vector3(0, 1, 0), [], [], new THREE.MeshBasicMaterial());
      expect(made.children.some((c) => c.userData.light)).toBe(true);
    }
  });
});
