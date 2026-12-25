import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { magma } from './magma';
import { trueSize } from './true-size';

const drawnAt = (tall: number) =>
  ({
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(100, tall),
  }) as unknown as THREE.WebGLRenderer;

const draw = (p: THREE.Object3D, tall: number) =>
  p.onBeforeRender(
    drawnAt(tall),
    new THREE.Scene(),
    new THREE.Camera(),
    new THREE.BufferGeometry(),
    new THREE.Material(),
    new THREE.Group(),
  );

describe('sparks on a sharp screen', () => {
  it('are told how tall the picture is, each time they are drawn', () => {
    const p = trueSize(new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial()));
    draw(p, 844);
    expect(p.material.uniforms.uTall.value).toBe(844);
    draw(p, 2532);
    expect(p.material.uniforms.uTall.value).toBe(2532);
  });

  it('the magma sizes its sparks by it', () => {
    const p = magma().children.find((c) => c.userData.sparks) as THREE.Points<
      THREE.BufferGeometry,
      THREE.ShaderMaterial
    >;
    expect(p.material.vertexShader).toContain('* uTall');
    draw(p, 1688);
    expect(p.material.uniforms.uTall.value).toBe(1688);
  });
});
