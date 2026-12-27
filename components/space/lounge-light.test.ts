import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { inLounge, LOUNGE, LOUNGING, loungeFor } from './lounge-light';
import { inAir } from './mars-air';

const compiled = (mat: THREE.Material) => {
  const s = {
    uniforms: {} as Record<string, unknown>,
    vertexShader: THREE.ShaderLib.lambert.vertexShader,
    fragmentShader: THREE.ShaderLib.lambert.fragmentShader,
  };
  mat.onBeforeCompile(s as never, {} as never);
  return s;
};

describe('the lounge’s light', () => {
  afterEach(() => loungeFor(false));

  it('falls on a thing that keeps the Mars air it had, only inside the room', () => {
    const s = compiled(inLounge(inAir(new THREE.MeshLambertMaterial(), { key: 'x' })));
    expect(s.uniforms.uRoom).toBe(LOUNGE.uRoom);
    expect(s.fragmentShader).toContain('if (lIn)');
    expect(s.fragmentShader).toContain('loungeAir(lEye');
    expect(s.fragmentShader).toContain('vAirP');
  });

  it('is put on once, and only on what light can fall on', () => {
    const m = inAir(new THREE.MeshLambertMaterial(), {});
    const once = inLounge(m).onBeforeCompile;
    expect(inLounge(m).onBeforeCompile).toBe(once);
    const flat = new THREE.MeshBasicMaterial();
    expect(inLounge(flat).userData.lounge).toBeUndefined();
  });

  it('tells cloth and torn cloth apart from the rest', () => {
    const make = (o?: Parameters<typeof inLounge>[1]) =>
      inLounge(inAir(new THREE.MeshLambertMaterial(), {}), o);
    const keys = [make(), make({ thin: 1 }), make({ thin: 1, torn: true })].map((m) =>
      m.customProgramCacheKey(),
    );
    expect(new Set(keys).size).toBe(3);
    expect(compiled(make({ thin: 1, torn: true })).fragmentShader).toContain('uTorn');
  });

  it('asks less of a phone', () => {
    const [steps, most] = [LOUNGE.uSteps.value, LOUNGING.most];
    loungeFor(true);
    expect(LOUNGE.uSteps.value).toBeLessThan(steps);
    expect(LOUNGING.most).toBeLessThan(most);
  });
});
