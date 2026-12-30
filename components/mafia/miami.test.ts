import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { F } from '@/components/aliens/flesh';
import { CHEST, HIPS } from '@/components/tower/robots';
import { CREW, CREWMEN, crewRobot, crewTall, isBroad } from './miami';

const men = CREWMEN.map((who) => ({ who, r: crewRobot(who, null, 0.3, who === 'mint') }));
const geo = (r: (typeof men)[number]['r']) =>
  (r.group.children[0] as THREE.SkinnedMesh).geometry as THREE.BufferGeometry;

describe('the Miami crew', () => {
  it('is eight, two of them as broad as the Boss, one of those a crocodile', () => {
    expect(CREWMEN).toHaveLength(8);
    expect(CREWMEN.filter(isBroad)).toEqual(['lilac', 'mint']);
    expect(crewTall('lilac')).toBeGreaterThan(crewTall('palm'));
  });

  it('wears bell bottoms, and six of them a bandana', () => {
    const all = Object.values(CREW) as { scarf?: string; trousers: unknown }[];
    for (const l of all) expect(l.trousers).toBeTruthy();
    const worn = all.map((l) => l.scarf).filter(Boolean);
    expect(new Set(worn)).toEqual(new Set(['head', 'neck']));
    expect(worn).toHaveLength(6);
  });

  it('has four aliens, who show their eyes; all the others wear glasses', () => {
    const all = Object.entries(CREW) as [string, { alien?: string; glasses?: string }][];
    expect(all.filter(([, l]) => l.alien).map(([who]) => who)).toEqual([
      'flamingo',
      'palm',
      'coral',
      'deco',
    ]);
    for (const [who, l] of all) expect(!l.alien, who).toBe(!!l.glasses);
    for (const { who, r } of men) {
      const { aLook } = geo(r).attributes;
      let eyes = 0;
      for (let i = 0; i < aLook.count; i++) if (aLook.getX(i) === F.eye) eyes++;
      expect(eyes > 0, who).toBe('alien' in CREW[who]);
    }
  });

  it('is one drawing each, light enough for a phone', () => {
    for (const { who, r } of men) {
      expect(r.triangles, who).toBeLessThan(60_000);
      expect(r.triangles, who).toBeGreaterThan(8_000);
      const p = geo(r).attributes.position;
      for (let i = 0; i < p.count * 3; i += 97) expect(Number.isFinite(p.array[i])).toBe(true);
    }
  });

  it('opens its trousers wide over the shoe', () => {
    // The shin's own points: narrow under the knee, much wider at the hem.
    const { r } = men[0];
    const g = geo(r);
    const shin = 3 + 6 + 1;
    const wide = (lo: number, hi: number) => {
      let w = 0;
      const { position: p, skinIndex: k, skinWeight: sw } = g.attributes;
      for (let i = 0; i < p.count; i++)
        if (k.getX(i) === shin && sw.getX(i) === 1 && p.getY(i) > lo && p.getY(i) < hi)
          w = Math.max(w, Math.abs(p.getX(i)));
      return w;
    };
    expect(wide(-0.47, -0.4)).toBeGreaterThan(wide(-0.16, -0.08) * 1.4);
  });

  it('sews the jacket to the chest and lets it go with the hips and the thighs', () => {
    const g = geo(men[0].r);
    const { skinIndex: k, skinWeight: w } = g.attributes;
    let shared = 0;
    for (let i = 0; i < k.count; i++) {
      const sum = w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i);
      expect(sum).toBeCloseTo(1, 4);
      if (k.getX(i) === CHEST && w.getY(i) + w.getZ(i) + w.getW(i) > 0.5) shared++;
      expect(Math.min(w.getX(i), w.getY(i), w.getZ(i), w.getW(i))).toBeGreaterThan(-1e-6);
    }
    expect(shared).toBeGreaterThan(200);
    expect(HIPS).toBe(0);
  });

  it('cuts the back of its jackets thick enough for the coarse net of a phone', () => {
    // Thinner, the lining lies in the cloth and shows through it as specks.
    const { r } = men[0];
    r.group.updateMatrixWorld(true);
    const mesh = r.group.children[0] as THREE.SkinnedMesh;
    (mesh.material as THREE.Material).side = THREE.DoubleSide;
    const at = r.bones[CHEST].getWorldPosition(new THREE.Vector3());
    const ray = new THREE.Raycaster();
    for (let y = -0.1; y < 0.36; y += 0.07)
      for (let x = -0.09; x < 0.1; x += 0.035) {
        ray.set(new THREE.Vector3(at.x + x, at.y + y, at.z - 2), new THREE.Vector3(0, 0, 1));
        const [out, lining] = ray.intersectObject(mesh, false);
        expect(lining.distance - out.distance).toBeGreaterThan(0.042);
      }
  });
});
