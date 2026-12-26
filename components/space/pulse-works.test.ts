import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_COOLERS } from '@/lib/art/mars-city';
import { CHIMNEYS, PIPELINES, PUMPS, RIFTS, STACK_ROWS } from '@/lib/art/pulse-works';
import type { Spill } from './copper';
import { pulseWorks, rifts } from './pulse-works';

const find = (g: THREE.Object3D, key: string) => {
  const out: THREE.Object3D[] = [];
  g.traverse((o) => {
    if (o.userData[key]) out.push(o);
  });
  return out;
};

describe('the pulse factory', () => {
  const view = pulseWorks();

  it('smokes from every chimney and steams from every cooling tower', () => {
    const from = (c: { x: number; z: number; h: number }, breath: string) =>
      view.stacks.some(
        (s) => s.breath === breath && s.at.x === c.x && s.at.y === c.h && s.at.z === c.z,
      );
    for (const c of MARS_COOLERS) expect(from(c, 'steam')).toBe(true);
    for (const c of CHIMNEYS) expect(from(c, 'smoke')).toBe(true);
  });

  it('breathes from many smaller pipes too, some in thin trails and some in beats', () => {
    const small = view.stacks.filter((s) => s.r < Math.min(...CHIMNEYS.map((c) => c.r)) * 0.5);
    for (const breath of ['trail', 'puff'])
      expect(small.filter((s) => s.breath === breath).length).toBeGreaterThan(5);
    for (const v of STACK_ROWS.flat())
      expect(view.stacks.some((s) => s.at.x === v.x && s.at.z === v.z && s.at.y === v.h)).toBe(
        true,
      );
  });

  it('pumps: three pistons ride up and down, never together', () => {
    const [heads] = find(view.group, 'pistons') as THREE.InstancedMesh[];
    expect(heads.count).toBe(PUMPS.z.length);
    const m = new THREE.Matrix4();
    const high = (t: number) => {
      view.update(t);
      return PUMPS.z.map((_, i) => {
        heads.getMatrixAt(i, m);
        return m.elements[13];
      });
    };
    const seen = Array.from({ length: 40 }, (_, i) => high(i * 0.1));
    for (let i = 0; i < 3; i++) {
      const ride = seen.map((s) => s[i]);
      expect(Math.max(...ride) - Math.min(...ride)).toBeGreaterThan(PUMPS.stroke * 0.8);
    }
    for (const s of seen) expect(Math.max(...s) - Math.min(...s)).toBeGreaterThan(1);
  });

  it('gives the works and each pipeline a coarse copy for far away, the race pipe sharing the one it meets', () => {
    const lods: THREE.LOD[] = [];
    view.group.traverse((o) => {
      if (o instanceof THREE.LOD) lods.push(o);
    });
    expect(lods).toHaveLength(PIPELINES.length);
    const size = (g: THREE.Object3D) => {
      let n = 0;
      g.traverse((o) => {
        if (o instanceof THREE.Mesh) n += (o.geometry.index?.count ?? 0) / 3;
      });
      return n;
    };
    for (const l of lods) expect(size(l.levels[1].object)).toBeLessThan(size(l.levels[0].object));
    expect(lods.reduce((n, l) => n + size(l.levels[1].object), 0)).toBeLessThan(120_000);
  });

  it('cracks the land open where the plan says, close to the floor', () => {
    const spills: Spill[] = [];
    const g = rifts(RIFTS, spills);
    expect(spills.length).toBeGreaterThan(RIFTS.length);
    expect(g.userData.rifts).toBe(RIFTS.length);
    const box = new THREE.Box3().setFromObject(g.children[0]);
    const xs = RIFTS.flatMap((r) => r.pts.map((p) => p[0]));
    expect(box.min.x).toBeGreaterThan(Math.min(...xs) - 60);
    expect(box.max.x).toBeLessThan(Math.max(...xs) + 60);
    expect(box.max.y).toBeLessThan(30);
  });
});
