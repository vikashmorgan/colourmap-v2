import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import { BUTTES, LAKE, rallyFloor } from '@/lib/art/space-rally-land';
import { AROUND, butteShape, buttes, camps, lake, plain, shadeMap, stones } from './rally-land';

const triangles = (o: THREE.Object3D) => {
  let n = 0;
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    const g = m.geometry as THREE.BufferGeometry;
    const t = (g.index ? g.index.count : g.attributes.position.count) / 3;
    n += t * (m instanceof THREE.InstancedMesh ? m.count : 1);
  });
  return n;
};

describe('the plain', () => {
  it('is drawn where you drive: its corners are the rules floor', () => {
    const m = plain();
    const p = m.geometry.attributes.position;
    let checked = 0;
    for (let i = 0; i < p.count; i += 997) {
      if (p.getY(i) <= 0) continue;
      expect(rallyFloor(p.getX(i), p.getZ(i))).toBeCloseTo(p.getY(i), 2);
      checked++;
    }
    expect(checked).toBeGreaterThan(5);
    expect(m.position.y).toBe(MARS_GROUND);
  });

  it('sinks into the desert as the same sand, with none laid over its own', () => {
    const mat = plain().material as THREE.MeshLambertMaterial;
    const lib = THREE.ShaderLib.lambert;
    const s = { uniforms: {}, vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader };
    mat.onBeforeCompile(s as never, undefined as never);
    expect(s.fragmentShader).toContain('mix(ground, marsSand(gp, far), low)');
    expect(s.uniforms).toHaveProperty('uDunes');
    expect(mat.customProgramCacheKey()).not.toContain('sand');
  });

  it('is shaded on the side of a rock away from the sun', () => {
    const map = shadeMap();
    let dark = 0;
    for (let i = 0; i < map.length; i += 4) if (map[i] > 128) dark++;
    const share = dark / (map.length / 4);
    expect(share).toBeGreaterThan(0.02);
    expect(share).toBeLessThan(0.6);
  });
});

describe('the rock', () => {
  it('is one unit high and about one wide, shaded in its cracks', () => {
    const g = butteShape(1.9);
    g.computeBoundingBox();
    const b = g.boundingBox as THREE.Box3;
    expect(b.max.y).toBeGreaterThan(0.8);
    expect(b.max.y).toBeLessThan(1.1);
    expect(b.max.x).toBeLessThan(1.7);
    const c = Array.from(g.attributes.color.array);
    expect(Math.min(...c)).toBeLessThan(0.4);
  });

  it('draws every butte once, coarser for a phone', () => {
    const desk = buttes();
    const count = desk.children.reduce((n, m) => n + (m as THREE.InstancedMesh).count, 0);
    expect(count).toBe(BUTTES.length);
    expect(triangles(buttes(AROUND.phone))).toBeLessThan(triangles(desk) * 0.8);
  });

  it('scatters stones on the sand', () => {
    const m = stones(40);
    expect(m.count).toBe(40);
    const at = new THREE.Matrix4();
    m.getMatrixAt(3, at);
    const p = new THREE.Vector3().setFromMatrixPosition(at);
    expect(p.y).toBeGreaterThan(MARS_GROUND + rallyFloor(p.x, p.z) - 0.01);
  });
});

it('lays the lake at its level', () => {
  const m = lake();
  expect(m.position.toArray()).toEqual([LAKE.x, MARS_GROUND + LAKE.level, LAKE.z]);
});

it('builds the camps and the start in a few drawings', () => {
  const g = camps({ value: 0 });
  let drawings = 0;
  g.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite)
      drawings++;
  });
  expect(drawings).toBeGreaterThan(5);
  expect(drawings).toBeLessThan(22);
});
