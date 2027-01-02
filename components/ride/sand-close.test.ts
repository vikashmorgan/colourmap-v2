import type * as THREE from 'three';
import { expect, it } from 'vitest';
import { desertSkin } from '@/components/space/mars-land';
import { closeSand } from './sand-close';

const far = () => {
  const s = {
    uniforms: {},
    vertexShader: '',
    fragmentShader: `#include <common>
void main() {
#include <color_fragment>
#include <emissivemap_fragment>
#include <lights_fragment_end>
}`,
  };
  desertSkin().onBeforeCompile(s as THREE.WebGLProgramParametersWithUniforms, null as never);
  return s.fragmentShader;
};

it('lays ripples, grains and shade over the desert’s own sand', () => {
  const s = closeSand(far());
  expect(s).toContain('ground = closeSand(ground, gp, far);');
  expect(s).toContain('closeDunes(marsDunes(vAirP.xz, vColor.g))');
  expect(s).toContain('0.9 * vColor.b');
  // Its words stand before they are used.
  expect(s.indexOf('vec3 closeSand(')).toBeLessThan(s.indexOf('void main() {'));
});

it('says so when the desert’s shader is no longer the one it knows', () => {
  expect(() => closeSand('void main() {}')).toThrow(/changed/);
});
