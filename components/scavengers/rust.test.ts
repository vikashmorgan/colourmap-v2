import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { shop } from '@/components/robots/kit';
import { dusty, rusty } from './rust';

const p = shop(null, false);
const on = (...mats: THREE.Material[]) => {
  const g = new THREE.Group();
  for (const m of mats) g.add(new THREE.Mesh(new THREE.BoxGeometry(), m));
  return g;
};
/** The fragment shader a material ends up with. */
const drawn = (m: THREE.Material) => {
  const s = {
    vertexShader: THREE.ShaderLib.physical.vertexShader,
    fragmentShader: THREE.ShaderLib.physical.fragmentShader,
    uniforms: {},
  };
  m.onBeforeCompile(s as never, null as never);
  return s.fragmentShader;
};

describe('rust', () => {
  it('eats metal and paint, and leaves leather, glass and light alone', () => {
    const [metal, paint, leather, glass, glow] = [
      p.worn('#80603e'),
      p.skin(true),
      p.pad('#2b2420'),
      p.black(),
      p.glow('#ff4a10', 1),
    ];
    rusty(on(metal, paint, leather, glass, glow));
    for (const m of [metal, paint]) {
      expect(m.customProgramCacheKey()).toContain('rust');
      const f = drawn(m);
      // Each of its parts found its place in the shader.
      for (const part of ['float rustAt(', 'float rust =', '.93, rust', '.12, rust', 'float rNear'])
        expect(f, part).toContain(part);
    }
    for (const m of [leather, glass, glow]) expect(m.customProgramCacheKey()).not.toContain('rust');
  });

  it('rusts a thing once, however often it is asked', () => {
    const m = p.worn('#6e5f52');
    const g = on(m, m);
    rusty(g);
    const key = m.customProgramCacheKey();
    rusty(g);
    expect(m.customProgramCacheKey()).toBe(key);
    expect(drawn(m).split('float rust =')).toHaveLength(2);
  });

  it('lets sand settle on chrome, and never on rust', () => {
    const [chrome, eaten, leather] = [p.worn('#a1968a'), p.worn('#80603e'), p.pad('#2b2420')];
    rusty(on(eaten));
    dusty(on(chrome, eaten, leather));
    const f = drawn(chrome);
    for (const part of ['float dust =', '.95, dust', '.1, dust']) expect(f, part).toContain(part);
    expect(drawn(eaten)).not.toContain('float dust =');
    expect(leather.customProgramCacheKey()).not.toContain('dust');
  });
});
