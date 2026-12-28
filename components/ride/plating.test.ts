import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Hull, machinePaint, type Section } from './plating';

const TUBE: Section[] = [
  [0, 1, 0.5, 0.5],
  [2, 1, 0.5, 0.5],
];
const size = (g: THREE.BufferGeometry) => {
  g.computeBoundingBox();
  return (g.boundingBox as THREE.Box3).getSize(new THREE.Vector3());
};

describe('a hull', () => {
  it('has its top, its left side and its lift where they should be', () => {
    const h = new Hull(TUBE, 2);
    const top = h.at(0.5, 0);
    expect(top.y).toBeCloseTo(1.5);
    expect(h.at(0.5, Math.PI / 2).x).toBeCloseTo(0.5);
    expect(h.at(0.5, 0, 0.1).y).toBeCloseTo(1.6, 2);
    expect(h.at(0.5, Math.PI, 0.1).y).toBeCloseTo(0.4, 2);
  });

  it('stands aside when told to, on either side alike', () => {
    expect(new Hull(TUBE, 2, 0.7).at(0.5, 0).x).toBeCloseTo(0.7);
    expect(new Hull(TUBE, 2, -0.7).at(0.5, Math.PI / 2).x).toBeCloseTo(-0.2);
  });

  it('makes plates that stand off it, their edges marked for wear, and fewer cells on a phone', () => {
    const fine = new Hull(TUBE, 2);
    const plate = fine.plate([0.2, 0.8], [-0.5, 0.5], 0.05);
    plate.computeBoundingBox();
    expect(plate.boundingBox?.max.y).toBeCloseTo(1.55, 2);
    const worn = [...plate.attributes.aEdge.array];
    expect(worn).toContain(1);
    expect(worn).toContain(0);
    const phone = new Hull(TUBE, 2, 0, false).plate([0.2, 0.8], [-0.5, 0.5], 0.05);
    expect(phone.attributes.position.count).toBeLessThan(plate.attributes.position.count);
  });

  it('closes its ends, bulging when asked', () => {
    const h = new Hull(TUBE, 2);
    expect(size(h.body()).z).toBeCloseTo(2);
    expect(size(h.cap(1)).z).toBeCloseTo(0);
    expect(size(h.cap(1, 0.2)).z).toBeCloseTo(0.2, 1);
  });
});

it('machine paint chips less when it is clean', () => {
  const [worn, clean] = [machinePaint('#f00', null), machinePaint('#f00', null, true)];
  expect(worn.customProgramCacheKey()).not.toBe(clean.customProgramCacheKey());
  const shader = {
    vertexShader: '#include <begin_vertex>',
    fragmentShader: '#include <color_fragment>#include <roughnessmap_fragment>',
  };
  worn.onBeforeCompile(shader as never, null as never);
  expect(shader.vertexShader).toContain('vEdge = aEdge');
  expect(shader.fragmentShader).toContain('float chip');
});
