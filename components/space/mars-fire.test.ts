import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { fires } from './mars-fire';

describe('fires', () => {
  it('burn at the size of the drawing they stand in, so a small copy gets small flames', () => {
    const m = fires([{ at: [1, 2, 3], r: 4, high: 9 }]);
    const { vertexShader } = m.material as THREE.ShaderMaterial;
    expect(vertexShader).toContain('float big = length(modelMatrix[0].xyz);');
    // Every width and height goes through that size.
    expect(vertexShader.match(/aLook\.[xy]/g)).toHaveLength(2);
  });

  it('are one drawing, and their coals one more', () => {
    const m = fires([
      { at: [0, 0, 0], r: 1, high: 3, bed: 1.2 },
      { at: [9, 0, 0], r: 1, high: 3, bed: 1.2 },
      { at: [5, 0, 0], r: 1, high: 3 },
    ]);
    expect(m.userData.fires).toBe(3);
    expect(m.children).toHaveLength(1);
    const coals = m.children[0] as THREE.InstancedMesh;
    const p = new THREE.Vector3();
    const to = new THREE.Matrix4();
    const x = Array.from({ length: coals.count }, (_, i) => {
      coals.getMatrixAt(i, to);
      return p.setFromMatrixPosition(to).x;
    });
    // Coals lie only where a bed was asked for, and inside it.
    expect(x.every((v) => Math.abs(v) < 1.2 || Math.abs(v - 9) < 1.2)).toBe(true);
    expect(x.some((v) => v > 7)).toBe(true);
  });

  it('climb at a steady pace, however the planet breathes and however long you stay', () => {
    const { vertexShader } = fires([{ at: [0, 0, 0], r: 1, high: 3 }])
      .material as THREE.ShaderMaterial;
    // From the height it is built with, not the one it has now, and starting over before it gets coarse.
    expect(vertexShader).toContain('vRise = mod(uPulse * 2.3 * sqrt(highR) / wideR, 640.0);');
  });

  it('have no coals over a chimney', () => {
    expect(fires([{ at: [0, 40, 0], r: 2, high: 11 }]).children).toHaveLength(0);
  });

  it('lean only where somebody blows on them', () => {
    const still = fires([{ at: [0, 0, 0], r: 1, high: 3 }]);
    expect(still.geometry.getAttribute('aBlown')).toBeUndefined();
    const blown = new THREE.InstancedBufferAttribute(new Float32Array(4), 4);
    const m = fires([{ at: [0, 0, 0], r: 1, high: 3 }], blown);
    expect((m.material as THREE.ShaderMaterial).defines).toHaveProperty('BLOWN');
    // One wind to all the cards of a fire.
    const { instanceCount } = m.geometry as THREE.InstancedBufferGeometry;
    expect(blown.meshPerAttribute).toBe(instanceCount);
  });
});
