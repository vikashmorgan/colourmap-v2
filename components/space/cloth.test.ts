import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ClothLot, clothSkin, DYES } from './cloth';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const box = (m: THREE.Mesh) => {
  m.geometry.computeBoundingBox();
  return m.geometry.boundingBox as THREE.Box3;
};

describe('the cloth kit', () => {
  it('gives any number of cloths back as one mesh in the Mars air', () => {
    const lot = new ClothLot();
    lot.hang(V(0, 9, 0), V(6, 9, 0), 5);
    lot.sail([V(0, 6, 0), V(8, 7, 0), V(8, 5, 6), V(0, 5, 6)]);
    lot.sail([V(0, 6, 0), V(8, 7, 0), V(4, 5, 6)]);
    lot.curtain(3, 5);
    // A curtain is two halves.
    expect(lot.count).toBe(5);
    const m = lot.finish();
    expect(m.userData.cloth).toBe(5);
    expect((m.material as THREE.Material).userData.air).toBe(true);
    for (const k of ['position', 'normal', 'color', 'aBlow', 'aCloth'])
      expect(m.geometry.attributes[k].count).toBe(m.geometry.attributes.position.count);
    expect([...m.geometry.attributes.position.array].every(Number.isFinite)).toBe(true);
    expect(lot.count).toBe(0);
  });

  it('is an empty mesh when nothing hangs', () => {
    expect(new ClothLot().finish().userData.cloth).toBe(0);
  });

  it('ties a hung cloth along its line and leaves its hem free', () => {
    const lot = new ClothLot();
    lot.hang(V(0, 10, 0), V(8, 10, 0), 6, { sag: 1 });
    const m = lot.finish();
    const [p, b] = [m.geometry.attributes.position, m.geometry.attributes.aBlow];
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 9.99) expect(b.getX(i)).toBe(0);
      if (p.getY(i) < 4) expect(b.getX(i)).toBeGreaterThan(0.6);
    }
    expect(box(m).max.y).toBeCloseTo(10);
    expect(box(m).min.y).toBeCloseTo(3, 0);
  });

  /** The edges of a mesh that only one triangle has, once corners at the same place count as one. */
  const openEdges = (m: THREE.Mesh) => {
    const p = m.geometry.attributes.position;
    const index = m.geometry.index as THREE.BufferAttribute;
    const id = (i: number) =>
      [p.getX(i), p.getY(i), p.getZ(i)].map((n) => (Math.round(n * 1e3) + 0).toString()).join();
    const used = new Map<string, number>();
    for (let t = 0; t < index.count; t += 3) {
      const c = [0, 1, 2].map((k) => id(index.getX(t + k)));
      if (new Set(c).size < 3) continue;
      for (let k = 0; k < 3; k++) {
        const e = [c[k], c[(k + 1) % 3]].sort().join(' ');
        used.set(e, (used.get(e) ?? 0) + 1);
      }
    }
    return [...used].filter(([, n]) => n === 1).map(([e]) => e);
  };

  it('makes a tent of several colours one whole cloth, open only along its rim', () => {
    const lot = new ClothLot();
    const rim = [V(-6, 5, -5), V(-6, 5, 5), V(6, 5, 5), V(6, 5, -5)];
    lot.tent(V(1, 9, 0), rim, { dyes: ['violet', 'rose', 'tangerine', 'wine'] });
    const m = lot.finish();
    const open = openEdges(m);
    expect(open.length).toBeGreaterThan(8);
    for (const edge of open)
      for (const corner of edge.split(' ')) expect(corner.split(',')[1]).toBe('5000');
    const c = m.geometry.attributes.color;
    const hues = new Set(Array.from({ length: c.count }, (_, i) => c.getX(i).toFixed(4)));
    expect(hues.size).toBe(4);
  });

  it('never lets the wind part two colours of one cloth', () => {
    const lot = new ClothLot();
    lot.hang(V(0, 7, -10), V(0, 7, 10), 6, { dyes: ['violet', 'rose', 'tangerine'] });
    const { position, normal, aBlow } = lot.finish().geometry.attributes;
    const at = new Map<string, string>();
    let seams = 0;
    for (let i = 0; i < position.count; i++) {
      const read = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) =>
        [a.getX(i), a.getY(i), a.getZ(i)].map((n) => n.toFixed(4)).join();
      const here = read(position);
      const moves = `${read(normal)} ${read(aBlow)}`;
      if (at.has(here)) {
        seams++;
        expect(at.get(here)).toBe(moves);
      }
      at.set(here, moves);
    }
    expect(seams).toBeGreaterThan(10);
  });

  it('keeps a sail tied at its corners and bellies it down between them', () => {
    const lot = new ClothLot();
    const corners = [V(0, 6, 0), V(9, 6, 0), V(9, 6, 9), V(0, 6, 9)];
    lot.sail(corners, { sag: 2 });
    const m = lot.finish();
    const p = m.geometry.attributes.position;
    for (const c of corners) {
      let near = 99;
      for (let i = 0; i < p.count; i++)
        near = Math.min(near, c.distanceTo(V(p.getX(i), p.getY(i), p.getZ(i))));
      expect(near).toBeLessThan(0.2);
    }
    expect(box(m).min.y).toBeCloseTo(4, 0);
  });

  it('hangs in rags when it is torn, and builds where it is told', () => {
    const hem = (torn: number) => {
      const lot = new ClothLot();
      lot.hang(V(0, 0, 0), V(0, 0, 8), 6, { torn, seed: 4 });
      const m = lot.finish();
      const [p, c] = [m.geometry.attributes.position, m.geometry.attributes.aCloth];
      const ys: number[] = [];
      for (let i = 0; i < p.count; i++) if (c.getX(i) === 1) ys.push(p.getY(i));
      return Math.max(...ys) - Math.min(...ys);
    };
    expect(hem(0)).toBeCloseTo(0);
    expect(hem(1)).toBeGreaterThan(0.8);
    const lot = new ClothLot();
    lot.at(100, 0, 0, Math.PI / 2, () =>
      lot.under(new THREE.Matrix4().makeTranslation(0, 50, 0), () => lot.curtain(3, 5)),
    );
    expect(
      box(lot.finish())
        .getCenter(V(0, 0, 0))
        .distanceTo(V(100, 52.5, 0)),
    ).toBeLessThan(1);
  });

  it('is dyed dark: the burgundy is red, never bright', () => {
    const c = new THREE.Color(DYES.burgundy);
    expect(c.r).toBeGreaterThan(c.g * 4);
    expect(c.r).toBeLessThan(0.2);
    const s = {
      uniforms: {},
      vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: '#include <common>\n#include <color_fragment>',
    };
    clothSkin().onBeforeCompile(s as never, null as never);
    expect(s.vertexShader).toContain('uAirT');
    expect(s.fragmentShader).toContain('vCloth');
  });
});
