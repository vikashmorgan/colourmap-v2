import * as THREE from 'three';

/** The picture's height in pixels, for shaders that size their own points. */
export const TALL = 'uniform float uTall;';

const size = new THREE.Vector2();

/**
 * Sparks and motes are sized in pixels, so on a sharp screen (more pixels in the same glass) they
 * would shrink to thin dots. This tells their shader how tall the picture really is, each time they
 * are drawn. The shader declares TALL and measures with uTall.
 */
export function trueSize(points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>) {
  const tall = { value: 720 };
  points.material.uniforms.uTall = tall;
  points.onBeforeRender = (renderer) => {
    tall.value = renderer.getDrawingBufferSize(size).y;
  };
  return points;
}
