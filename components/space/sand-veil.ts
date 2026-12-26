/**
 * The sand that hides the way from one place to the next (docs/specs/drive-trails.md): wind throws it
 * across the whole picture, one page is let go of under it, the next is built, and it blows off.
 * `cover(0..1)` is how much of the picture it has taken. One drawing, over everything.
 */

import * as THREE from 'three';
import { AIR, AIR_GLSL } from './mars-air';

export interface SandVeil {
  mesh: THREE.Mesh;
  cover(k: number, aspect: number): void;
}

export function sandVeil(): SandVeil {
  const uK = { value: 0 };
  const uWide = { value: 1.6 };
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uK, uWide },
      vertexShader:
        'varying vec2 vU; void main(){ vU = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform float uK; uniform float uWide; varying vec2 vU; ${AIR_GLSL}
        float roll(vec2 p){ return airNoise(p) * 0.5 + airNoise(p * 2.3 + 7.0) * 0.27 + airNoise(p * 5.1 + 3.0) * 0.15 + airNoise(p * 11.0) * 0.08; }
        void main(){
          vec2 p = vec2(vU.x * uWide, vU.y);
          // It comes low and from the right, in long torn sheets, the near ones faster than the far.
          vec2 far = vec2(p.x * 0.8 + uAirT * 2.2, p.y * 2.1 - p.x * 0.25);
          vec2 near = vec2(p.x * 0.45 + uAirT * 4.6, p.y * 3.4 - p.x * 0.3 + 5.0);
          float a = roll(far + 0.7 * airNoise(p * 1.3 + uAirT)); float b = roll(near);
          float up = 0.5 + 0.5 * vU.y;
          // More of it near the ground until it has everything.
          float take = uK * 1.75 - 0.55 * up;
          float s1 = smoothstep(0.75, 0.05, a + 0.35 - take); float s2 = smoothstep(0.7, 0.1, b + 0.55 - take);
          float all = smoothstep(0.72, 1.0, uK);
          float body = clamp(max(max(s1 * 0.9, s2), all), 0.0, 1.0);
          float lit = clamp(0.28 + 0.5 * a + 0.34 * up + 0.22 * (b - 0.5), 0.0, 1.0);
          vec3 day = mix(vec3(0.46, 0.21, 0.10), vec3(0.93, 0.60, 0.32), lit);
          vec3 eve = mix(vec3(0.25, 0.105, 0.075), vec3(0.80, 0.41, 0.19), lit);
          gl_FragColor = vec4(mix(day, eve, uDusk), body * smoothstep(0.0, 0.05, uK));
        }`,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 999;
  mesh.visible = false;
  return {
    mesh,
    cover(k, aspect) {
      uK.value = Math.min(1, Math.max(0, k));
      uWide.value = aspect;
      mesh.visible = k > 0.001;
    },
  };
}
