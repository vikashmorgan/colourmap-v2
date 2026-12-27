/**
 * Lamps of the Rebel town (docs/specs/drive-towns.md, "Lights"; asked 2026-12-27: no strings of small
 * yellow dots, "a proper lamp or some element that hangs from the roof, like a chandelier"). Few of
 * them and big, each hung where you look, with dust in its light.
 */

import * as THREE from 'three';
import { AIR, AIR_GLSL } from './mars-air';
import { TAU, type TownForge, V } from './town-kit';

/** A chandelier made of an engine's rings: `rad` wide, its middle at the origin, hung on `up` metres of
 * chain. Long glasses hang from every ring; a bowl of light lies in the middle. */
export function chandelier(f: TownForge, rad: number, up: number) {
  const rings = [
    [1, 0, 16],
    [0.68, rad * 0.34, 12],
    [0.36, rad * 0.62, 8],
  ] as const;
  for (const [k, y, n] of rings) {
    f.hoop(rad * k, rad * 0.035, y, 'iron', 0, TAU, 40);
    f.hoop(rad * k, rad * 0.02, y + rad * 0.09, 'copper', 0, TAU, 40);
    f.round(n, () => {
      f.shaft([rad * 0.034, rad * 0.05, rad * 0.24], [rad * k, y - rad * 0.29, 0], 'neon', {
        seg: 8,
      });
      f.bar(V(rad * k, y - rad * 0.06, 0), V(rad * k, y, 0), rad * 0.016, 'iron');
    });
  }
  f.round(4, () => {
    f.bar(V(rad, 0, 0), V(0, rad * 1.25, 0), rad * 0.016, 'iron');
    f.bar(V(rad * 0.68, rad * 0.34, 0), V(rad * 0.36, rad * 0.62, 0), rad * 0.02, 'iron');
  });
  f.bar(V(0, rad * 0.1, 0), V(0, up, 0), rad * 0.03, 'iron');
  const bowl: [number, number][] = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 6) * (Math.PI / 2);
    return [Math.max(0.01, Math.sin(a) * rad * 0.34), -Math.cos(a) * rad * 0.3 - rad * 0.02];
  });
  f.turned(bowl, [0, 0, 0], 'window', { seg: 24 });
  f.shaft([rad * 0.36, rad * 0.36, rad * 0.05], [0, -rad * 0.03, 0], 'iron', { seg: 24 });
  f.lamp(0, -rad * 0.2, 0, rad * 7, 2.6, rad * 3);
  f.beams.push({ at: f.where(0, -rad * 0.2, 0), rad: rad * 1.05 });
}

/** A place light falls from: a lamp's middle in the plan, how wide it is there. */
export interface Beam {
  at: THREE.Vector3;
  rad: number;
}

/** Light standing in the dust under every great lamp: a soft cone down to the floor, with dust turning
 * in it. All of them one drawing. */
export function dustBeams(beams: readonly Beam[], floor = 0): THREE.Mesh {
  const pos: number[] = [];
  const cone: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const seg = 28;
  for (const { at, rad } of beams)
    for (const wide of [1.5, 2.5]) {
      const high = at.y - floor;
      const first = pos.length / 3;
      for (const v of [0, 1])
        for (let i = 0; i <= seg; i++) {
          const a = (i / seg) * TAU;
          const r = rad * (v ? wide : 0.5);
          pos.push(at.x + Math.cos(a) * r, at.y - v * high, at.z + Math.sin(a) * r);
          nor.push(Math.cos(a), 0, Math.sin(a));
          cone.push(v, wide > 2 ? 0.55 : 1);
        }
      for (let i = 0; i < seg; i++) {
        const k = first + i;
        idx.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aCone', new THREE.Float32BufferAttribute(cone, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR, uBeat: { value: 1 } },
      vertexShader: `attribute vec2 aCone; varying vec2 vC; varying vec3 vP; varying vec3 vN;
        void main(){ vC = aCone; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec2 vC; varying vec3 vP; varying vec3 vN; uniform float uBeat; ${AIR_GLSL}
        void main(){
          vec3 v = normalize(cameraPosition - vP);
          float f = abs(dot(normalize(vN), normalize(vec3(v.x, 0.0, v.z))));
          // Slow dust: broad folds of it, and finer ones sinking through them.
          vec2 q = vec2(vP.x + vP.z, vP.y);
          float dust = airNoise(q * 0.22 + vec2(uAirT * 0.05, uAirT * 0.09)) * 0.65 + airNoise(q * 0.9 + vec2(-uAirT * 0.07, uAirT * 0.2)) * 0.35;
          float k = pow(f, 1.6) * vC.y * (1.0 - vC.x) * (0.55 + 0.45 * vC.x) * smoothstep(0.15, 0.95, dust + 0.25);
          gl_FragColor = vec4(vec3(1.0, 0.60, 0.26) * k * uBeat * 0.62, 1.0);
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      fog: false,
    }),
  );
  m.name = 'beams';
  m.renderOrder = 5;
  return m;
}
