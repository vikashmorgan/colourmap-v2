import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CACTUS_KINDS, type CactusKind, DUNE_CACTI } from '@/lib/art/mars-cacti';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { cactusShade, cactusShape, marsCacti, stemWide } from './mars-cacti';

const hill = (x: number, z: number) => 6 * Math.sin(x * 0.03) + 4 * Math.cos(z * 0.02);

describe('the cactuses, drawn', () => {
  it('are whole shapes, one high, with nothing broken in them', () => {
    for (const kind of Object.keys(CACTUS_KINDS) as CactusKind[]) {
      const g = cactusShape(kind);
      for (const name of ['position', 'normal', 'color'])
        expect(Array.from(g.attributes[name].array).every(Number.isFinite)).toBe(true);
      g.computeBoundingBox();
      const { min, max } = g.boundingBox as THREE.Box3;
      expect(max.y).toBeGreaterThan(0.97);
      expect(max.y).toBeLessThan(1.12);
      expect(min.y).toBeLessThan(0);
    }
  });

  it('are a soft, greyed green, never a bright one', () => {
    const c = new THREE.Color();
    const hsl = { h: 0, s: 0, l: 0 };
    for (const kind of Object.keys(CACTUS_KINDS) as CactusKind[]) {
      const { color } = cactusShape(kind).attributes;
      let greens = 0;
      for (let i = 0; i < color.count; i++) {
        c.fromBufferAttribute(color as THREE.BufferAttribute, i).getHSL(hsl, THREE.SRGBColorSpace);
        if (hsl.h < 0.17 || hsl.h > 0.4) continue;
        greens++;
        expect(hsl.s).toBeLessThan(0.16);
        expect(hsl.s).toBeGreaterThan(0.06);
      }
      expect(greens).toBeGreaterThan(color.count / 10);
    }
  });

  it('round off at the top', () => {
    expect(stemWide(1, 0.2)).toBeCloseTo(0);
    expect(stemWide(0.95, 0.2)).toBeLessThan(stemWide(0.7, 0.2));
  });

  it('stand on the sand, each in its place, and sink with it far off', () => {
    const group = marsCacti(DUNE_CACTI, { floor: hill, sinks: () => 3 });
    const m = new THREE.Matrix4();
    const at = new THREE.Vector3();
    const seen: string[] = [];
    for (const o of group.children) {
      if (!(o instanceof THREE.InstancedMesh)) continue;
      expect(o.geometry.attributes.aSink.getX(0)).toBe(3);
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m);
        at.setFromMatrixPosition(m);
        expect(at.y).toBeCloseTo(hill(at.x, at.z), 3);
        seen.push(`${at.x},${at.z}`);
      }
    }
    expect(seen.sort()).toEqual(DUNE_CACTI.map((c) => `${c.x},${c.z}`).sort());
  });

  it('throw a long shadow away from the sun, lying on every rise of the sand', () => {
    const one = { kind: 'classic', x: 10, z: 20, high: 10, turn: 1 } as const;
    const p = cactusShade([one], { floor: hill }).attributes.position;
    const flat = Math.hypot(MARS_LIGHT[0], MARS_LIGHT[2]);
    let far = 0;
    for (let i = 0; i < p.count; i++) {
      const [x, z] = [p.getX(i), p.getZ(i)];
      expect(p.getY(i) - hill(x, z)).toBeCloseTo(0.07, 1);
      far = Math.max(far, (-(x - 10) * MARS_LIGHT[0] - (z - 20) * MARS_LIGHT[2]) / flat);
    }
    expect(far).toBeGreaterThan(18);
    expect(far).toBeLessThan(60);
  });
});
