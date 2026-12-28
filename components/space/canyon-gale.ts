/**
 * The dust storm of the last lap (docs/specs/drive-canyon-race.md, "The storm"). Asked 2026-12-28 ("Go
 * all"): on lap two the wind rises, the walls go away in the dust and the lamps become glowing dots.
 * The thicker air itself is mars-air.ts (`uGale`); here is what flies past you in it: torn sheets of
 * sand, on two shells round your eye, driven along the canyon's wind. One draw, and none on lap one.
 */

import * as THREE from 'three';
import { AIR, AIR_GLSL } from './mars-air';

/** How far round you the shells stand (m), and how high. */
export const SHELLS = [34, 120] as const;

export interface GaleView {
  mesh: THREE.Mesh;
  /** `gale`: how hard it blows here, 0 to 1. */
  update(gale: number): void;
}

export function galeView(): GaleView {
  const g = new THREE.BufferGeometry();
  const [pos, shell, index]: number[][] = [[], [], []];
  const n = 40;
  SHELLS.forEach((r, k) => {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++)
      for (const y of [-0.5, 1]) {
        const a = (i / n) * Math.PI * 2;
        pos.push(Math.sin(a) * r, y * r * 0.9, Math.cos(a) * r);
        shell.push(k, y < 0 ? 0 : 1);
      }
    for (let i = 0; i < n; i++) {
      const a = base + i * 2;
      index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aShell', new THREE.Float32BufferAttribute(shell, 2));
  g.setIndex(index);
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `attribute vec2 aShell; varying vec2 vShell; varying vec3 vTo;
        void main(){ vShell = aShell; vTo = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); }`,
      fragmentShader: `varying vec2 vShell; varying vec3 vTo; ${AIR_GLSL}
        void main(){
          // It blows from where the sun is, so it streams by on both sides and opens in the middle.
          vec3 to = normalize(vTo); float d = length(vTo);
          // Counted from the sun, so the seam lies dead behind it, where nothing is drawn.
          float side = to.x * uSun.z - to.z * uSun.x; float round = atan(side, dot(to.xz, uSun.xz));
          float run = uBlown * (0.55 - 0.22 * vShell.x) * sign(side);
          float y = vTo.y / d + 0.06 * sin(round * 5.0 + uBlown * 0.4);
          float n = airNoise(vec2(round * 5.0 + run, y * 9.0 + vShell.x * 7.0)) * 0.55
            + airNoise(vec2(round * 13.0 + run * 2.2, y * 34.0 + vShell.x * 3.0)) * 0.45;
          float gust = 0.55 + 0.45 * sin(uBlown * 0.21 + vShell.x * 2.0);
          float a = uGale * (0.78 + 0.1 * vShell.x) * gust * smoothstep(0.34, 0.78, n) * smoothstep(0.02, 0.4, abs(side))
            * smoothstep(0.0, 0.25, vShell.y) * smoothstep(1.0, 0.5, vShell.y);
          if (a < 0.004) discard;
          float sun = pow(0.5 + 0.5 * dot(to, uSun), 3.0);
          gl_FragColor = vec4(marsLit(mix(vec3(0.58, 0.37, 0.22), vec3(1.0, 0.72, 0.42), 0.3 + 0.7 * sun)), a);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.visible = false;
  mesh.userData.dust = 'gale';
  return {
    mesh,
    update(gale) {
      mesh.visible = gale > 0.01;
    },
  };
}
