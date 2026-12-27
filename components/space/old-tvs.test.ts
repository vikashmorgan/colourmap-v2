import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { EYE, eyeOpen, inTvLight, oldTv, PROGRAMMES, plain, Screens, tvWall } from './old-tvs';
import { TownForge, V } from './town-kit';

const forge = () =>
  new TownForge(
    { sand: '#b3a695', copper: '#241d1a', burnt: '#30231e', iron: '#171210' },
    { neon: ['#ff4020', 1], window: ['#ffb060', 1], deep: ['#8a1408', 1] },
  );

describe('the old televisions', () => {
  it('fill a wall from end to end, each with its part of one picture', () => {
    const s = new Screens();
    tvWall(forge(), s, 5, [1.2, 1, 0.9], 3);
    const m = s.finish();
    expect(m.userData.screens).toBe(s.count);
    expect(s.count).toBeGreaterThanOrEqual(9);
    const wall = m.geometry.attributes.aWall;
    const across = Array.from({ length: wall.count }, (_, i) => wall.getX(i));
    expect(Math.min(...across)).toBeLessThan(-0.7);
    expect(Math.max(...across)).toBeGreaterThan(0.7);
    for (const u of across) expect(Math.abs(u)).toBeLessThanOrEqual(1.05);
    m.geometry.computeBoundingBox();
    const box = m.geometry.boundingBox as THREE.Box3;
    expect(box.max.z - box.min.z).toBeLessThan(5);
    expect(box.max.y).toBeLessThan(3.1);
  });

  it('look out toward the front', () => {
    const s = new Screens();
    oldTv(forge(), s, { w: 1.2, h: 1, on: 'wave', seed: 0.2 });
    const g = s.finish().geometry;
    g.computeVertexNormals();
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) expect(n.getX(i)).toBeGreaterThan(0.5);
  });

  it('show the programme they are given, and a set on its own is no part of the eye', () => {
    const s = new Screens();
    oldTv(forge(), s, { w: 1.2, h: 1, on: 'plane', seed: 0.4 });
    const { aShow, aWall } = s.finish().geometry.attributes;
    expect(aShow.getX(0)).toBe(PROGRAMMES.indexOf('plane'));
    expect(aWall.getX(0)).toBeGreaterThan(5);
  });

  it('show spaceships and Saturn on some sets of every wall, and nothing on few', () => {
    const s = new Screens();
    tvWall(forge(), s, 5, [1.28, 1.16, 1.06, 0.98, 0.88], 5);
    const { aShow } = s.finish().geometry.attributes;
    const on = Array.from({ length: s.count }, (_, i) => PROGRAMMES[aShow.getX(i * 36)]);
    const times = (p: string) => on.filter((o) => o === p).length;
    expect(times('ship')).toBeGreaterThanOrEqual(3);
    expect(times('saturn')).toBeGreaterThanOrEqual(2);
    expect(times('off')).toBeLessThan(s.count / 5);
  });

  it('open their eye once in a while, blink, and close it again', () => {
    expect(eyeOpen(0)).toBe(0);
    expect(eyeOpen(EYE.from)).toBe(0);
    expect(eyeOpen(EYE.from + 3)).toBeGreaterThan(0.95);
    expect(eyeOpen(EYE.from + 4.4)).toBeLessThan(0.05);
    expect(eyeOpen(EYE.from + 5.5)).toBeGreaterThan(0.95);
    expect(eyeOpen(EYE.from + EYE.stays)).toBe(0);
    expect(eyeOpen(EYE.from + 3 + EYE.every)).toBeCloseTo(eyeOpen(EYE.from + 3), 6);
  });

  it('throw their light on a metal without taking away what it did before', () => {
    const mat = new THREE.MeshStandardMaterial();
    let own = 0;
    mat.onBeforeCompile = () => {
      own++;
    };
    const before = mat.customProgramCacheKey();
    inTvLight(mat, [{ at: V(0, 2, 0), way: V(1, 0, 0), power: 2 }]);
    const shader = {
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: '#include <common>\n#include <emissivemap_fragment>',
    };
    mat.onBeforeCompile(shader as never, null as never);
    expect(own).toBe(1);
    expect(shader.uniforms.uTvAt.value).toHaveLength(1);
    expect(shader.fragmentShader).toContain('uTvWay[1]');
    expect(mat.customProgramCacheKey()).not.toBe(before);
  });

  it('are plain where a piece should show no seams', () => {
    const { uv } = plain(new THREE.BoxGeometry(1, 1, 1)).attributes;
    expect(new Set(uv.array)).toEqual(new Set([0.5]));
  });
});
