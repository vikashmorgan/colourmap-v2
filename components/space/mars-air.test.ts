import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_SUN, MARS_WIND, STORM_EVERY, STORM_LAST, stormFront } from '@/lib/art/mars-light';
import { AIR, inAir, setMood, skyToward, stepAir, stormHere } from './mars-air';

const shader = () => ({
  uniforms: {} as Record<string, THREE.IUniform>,
  vertexShader: '#include <common>\n#include <project_vertex>',
  fragmentShader: THREE.ShaderLib.lambert.fragmentShader,
});
const compiled = (m: THREE.Material) => {
  const s = shader();
  m.onBeforeCompile(s as never, null as never);
  return s.fragmentShader;
};

describe('the one Mars air', () => {
  it('is thick only behind the storm front', () => {
    stepAir(STORM_EVERY - STORM_LAST / 2);
    expect(stormFront(AIR.uAirT.value).at).toBeCloseTo(0);
    expect(stormHere(-MARS_WIND[0] * 2000, -MARS_WIND[1] * 2000)).toBeCloseTo(1);
    expect(stormHere(MARS_WIND[0] * 2000, MARS_WIND[1] * 2000)).toBe(0);
    stepAir(0);
    expect(stormHere(0, 0)).toBe(0);
  });

  it('lies in dusk over the Rebels and smoke over the Pirates, and clears when you leave', () => {
    setMood('rebel');
    expect([AIR.uDusk.value, AIR.uGloom.value]).toEqual([1, 0]);
    setMood('pirate');
    expect([AIR.uDusk.value, AIR.uGloom.value]).toEqual([0, 1]);
    setMood(null);
    expect([AIR.uDusk.value, AIR.uGloom.value]).toEqual([0, 0]);
  });

  it('keeps a town’s own sky apart from the hour out in the desert', () => {
    setMood('rebel');
    stepAir(0, 1);
    expect(AIR.uDusk.value).toBe(1);
    expect(AIR.uNight.value).toBe(1);
    // A town gives no hour of its own, so the desert's night does not follow you in.
    stepAir(0);
    expect(AIR.uDusk.value).toBe(1);
    expect([AIR.uNight.value, AIR.uSunset.value, AIR.uGreen.value]).toEqual([0, 0, 0]);
    setMood(null);
  });

  it('gives ships gold haze toward the sun and dark haze away from it', () => {
    stepAir(0);
    const sun = new THREE.Vector3(...MARS_SUN);
    const at = new THREE.Vector3();
    const gold = skyToward(sun, at, new THREE.Color());
    const dark = skyToward(sun.clone().negate(), at, new THREE.Color());
    expect(gold.r).toBeGreaterThan(dark.r * 1.8);
    expect(gold.r).toBeGreaterThan(gold.b);
  });

  it('lays sand and the warm rim on what stands there, but no sand on sand, glass or rock', () => {
    const plain = compiled(inAir(new THREE.MeshLambertMaterial()));
    expect(plain).toContain('settled = clamp');
    expect(plain).toContain('float behind');
    const floor = compiled(inAir(new THREE.MeshLambertMaterial(), { ownSand: true, flat: true }));
    expect(floor).not.toContain('settled = clamp');
    expect(floor).not.toContain('float behind');
    expect(compiled(inAir(new THREE.MeshLambertMaterial({ transparent: true })))).not.toContain(
      'settled = clamp',
    );
    const rock = new THREE.MeshStandardMaterial();
    rock.onBeforeCompile = () => {};
    rock.customProgramCacheKey = () => 'outpost-rock';
    expect(compiled(inAir(rock))).not.toContain('settled = clamp');
  });
});

it('has one shader for surfaces with the same words, whatever they are called', () => {
  const key = (m: THREE.Material) => m.customProgramCacheKey();
  const lambert = (extra: Parameters<typeof inAir>[1]) =>
    key(inAir(new THREE.MeshLambertMaterial(), extra));
  expect(lambert({ key: 'cliff' })).toBe(lambert({ key: 'ring' }));
  // Other words, no sand, or no rim: another shader.
  const kinds = [
    {},
    { ownSand: true },
    { flat: true },
    { colour: 'diffuseColor.rgb *= 0.5;' },
    { emissive: 'diffuseColor.rgb *= 0.5;' },
    { light: 'float a = 1.0;' },
  ].map(lambert);
  expect(new Set(kinds).size).toBe(kinds.length);
  // A patch with a name of its own is known by that; one without is told apart by the name given here.
  const patched = (name: string | null, given: string) => {
    const m = new THREE.MeshLambertMaterial();
    m.onBeforeCompile = () => {};
    if (name) m.customProgramCacheKey = () => name;
    return key(inAir(m, { key: given }));
  };
  expect(patched('copper', 'cliff')).toBe(patched('copper', 'ring'));
  expect(patched('copper', 'cliff')).not.toBe(patched('gilt', 'cliff'));
  expect(patched(null, 'cliff')).not.toBe(patched(null, 'ring'));
});

it('lets the sky go dark only at dusk, which only the story asks for', () => {
  expect(AIR.uLate.value).toBe(0);
  expect(compiled(inAir(new THREE.MeshLambertMaterial()))).toContain('mix(c, late, uLate)');
});
