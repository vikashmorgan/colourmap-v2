import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HUNG, NEON_STREET, SHINES } from '@/lib/art/neon-street';
import { inAir } from './mars-air';
import { lampField } from './mars-life';
import { inNeon, lampsOut, NEON, placeNeon, shineAt, stepNeon } from './neon-light';

const compiled = (m: THREE.Material) => {
  const s = {
    uniforms: {} as Record<string, THREE.IUniform>,
    vertexShader: THREE.ShaderLib.standard.vertexShader,
    fragmentShader: THREE.ShaderLib.standard.fragmentShader,
  };
  m.onBeforeCompile(s as never, undefined as never);
  return s;
};

describe('neon light', () => {
  it('goes where the street stands', () => {
    const g = new THREE.Group();
    g.position.set(NEON_STREET.x, -320, NEON_STREET.z);
    placeNeon(g);
    expect(NEON.uNeonA.value[0].x).toBeCloseTo(NEON_STREET.x + SHINES[0].a[0]);
    expect(NEON.uNeonB.value[0].y).toBeCloseTo(SHINES[0].b[1] - 320);
  });

  it('shines less while part of a sign rests', () => {
    const sax = HUNG.findIndex((h) => h.sign === 'saxophone');
    expect(shineAt(sax, 0)).toBeLessThan(shineAt(sax, 0.62 * 3.5));
    stepNeon(0);
    const low = NEON.uNeonC.value[sax].length();
    stepNeon(0.62 * 3.5);
    expect(NEON.uNeonC.value[sax].length()).toBeGreaterThan(low);
  });

  it('lights a wall and the air before it, once, and clears the city only where asked', () => {
    const wall = inNeon(inAir(new THREE.MeshStandardMaterial()));
    const patch = wall.onBeforeCompile;
    expect(inNeon(wall).onBeforeCompile).toBe(patch);
    const s = compiled(wall);
    expect(s.uniforms.uNeonA).toBe(NEON.uNeonA);
    expect(s.fragmentShader).toContain('neonLit(vAirP, nW)');
    expect(s.fragmentShader).toContain('+= neonMist(cameraPosition, vAirP)');
    expect(s.fragmentShader).not.toContain('vAirP - uStreet');
    const city = inNeon(inAir(new THREE.MeshStandardMaterial()), 0, true);
    expect(compiled(city).fragmentShader).toContain('vAirP - uStreet');
    expect(city.customProgramCacheKey()).not.toBe(wall.customProgramCacheKey());
  });

  it("puts out the city's lamps where the street stands, and only those", () => {
    const { x, z } = NEON_STREET;
    const lamp = (at: [number, number, number]) => ({ at, colour: '#ffd080', size: 9 });
    const field = lampField([lamp([x - 12, 9, z + 61]), lamp([x - 60, 9, z]), lamp([x, 90, z])]);
    lampsOut(field);
    const tint = field.geometry.attributes.aTint;
    expect([0, 1, 2].map((i) => tint.getX(i) > 0)).toEqual([false, true, true]);
    lampsOut(new THREE.Mesh());
  });
});
