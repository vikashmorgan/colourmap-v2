/**
 * Fire that runs along a line: a ring round an arena, a low edge, or a line that shoots across the
 * floor (docs/specs/drive-towns.md, "Fire"). The same gas as `fires` (mars-fire.ts), nearly white
 * low down and orange where it tears. It brings no lamp of its own, and no air: whoever builds the
 * place lights it.
 */

import * as THREE from 'three';
import { isPhone } from '@/lib/art/space-quality';
import { PULSE } from './copper';
import { climb, GAS_GLSL, noiseBlock } from './mars-fire';

export interface FireWall {
  mesh: THREE.Mesh;
  /** How hard it burns: 1 at rest, up to about 1.6. */
  burn(hard: number): void;
  /** How far along its line it has got, 0 to 1. */
  run(far: number): void;
  /** How much of its height it stands at, 0 to 1. */
  up(high: number): void;
}

interface Line {
  /** How high it burns (m), at a place on its line from 0 to 1. Under 0.05 there is no fire. */
  high: number | ((along: number) => number);
  /** Half its thickness (m): also the size of its billows. */
  thick?: number;
  /** Whether its end meets its start. */
  closed?: boolean;
}

/** The tallest tongues reach this much over the height asked for. */
const OVER = 1.4;

/** Fire along `path`, points [x, y, z] of its foot. Bends must be wide against its thickness. */
export function fireWall(
  path: [number, number, number][],
  { high, thick = 0.8, closed = false }: Line,
): FireWall {
  const at = path.map((p) => new THREE.Vector3(...p));
  if (closed) at.push(at[0].clone());
  const n = at.length;
  const far = [0];
  for (let i = 1; i < n; i++) far.push(far[i - 1] + at[i].distanceTo(at[i - 1]));
  const long = far[n - 1];
  const pos: number[] = [];
  const foot: number[] = [];
  const way: number[] = [];
  const idx: number[] = [];
  const t = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const before = at[i > 0 ? i - 1 : closed ? n - 2 : 0];
    const after = at[i < n - 1 ? i + 1 : closed ? 1 : n - 1];
    t.subVectors(after, before).setY(0).normalize();
    const tall = typeof high === 'number' ? high : high(far[i] / long);
    for (const v of [0, 1]) {
      pos.push(at[i].x, at[i].y, at[i].z);
      foot.push(far[i], tall, v);
      way.push(t.x, t.z);
    }
    if (i) idx.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aFoot', new THREE.Float32BufferAttribute(foot, 3));
  g.setAttribute('aWay', new THREE.Float32BufferAttribute(way, 2));
  g.setIndex(idx);
  const phone = isPhone(window.matchMedia?.('(pointer: coarse)').matches ?? false);
  const uniforms = {
    uPulse: PULSE,
    uNoise: { value: noiseBlock() },
    uThick: { value: thick },
    uHigh: { value: Math.max(...foot.filter((_, i) => i % 3 === 1), 0.1) },
    // 0 for a line without ends.
    uLong: { value: closed ? 0 : long },
    uHard: { value: 1 },
    uRun: { value: closed ? long * 2 : long },
    uUp: { value: 1 },
  };
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      defines: { LOOKS: phone ? 12 : 22 },
      uniforms,
      vertexShader: `attribute vec3 aFoot; attribute vec2 aWay; uniform float uHard; uniform float uUp;
        varying vec3 vW; varying vec3 vAt; varying vec2 vWay;
        void main(){
          float tall = aFoot.y * uUp * (0.65 + 0.35 * uHard);
          vec4 w = modelMatrix * vec4(position, 1.0); w.y += aFoot.z * tall * ${OVER.toFixed(2)};
          vW = w.xyz; vAt = vec3(aFoot.x, aFoot.z * tall * ${OVER.toFixed(2)}, tall);
          vWay = (mat3(modelMatrix) * vec3(aWay.x, 0.0, aWay.y)).xz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `precision highp sampler3D;
        uniform sampler3D uNoise; uniform float uPulse; uniform float uThick; uniform float uHard; uniform float uRun; uniform float uHigh; uniform float uLong;
        varying vec3 vW; varying vec3 vAt; varying vec2 vWay;
        ${GAS_GLSL}
        void main(){
          float ahead = uRun - vAt.x;
          if (vAt.z < 0.05 || ahead < 0.0) discard;
          vec2 t = normalize(vWay); vec3 way = normalize(vW - cameraPosition);
          // The look as the line sees it: along it, up, and through it.
          vec3 go = vec3(dot(way.xz, t), way.y, dot(way.xz, vec2(-t.y, t.x)));
          float reach = min(1.5 * uThick / max(abs(go.z), 1e-3), 3.0 * uThick);
          reach = min(reach, length(vW - cameraPosition));
          // Its running head is a low swell that climbs behind it.
          float tall = vAt.z * smoothstep(0.0, 2.5 * uThick, ahead);
          if (uLong > 0.0) tall *= smoothstep(0.0, uThick, vAt.x) * smoothstep(0.0, uThick, uLong - vAt.x);
          float rise = ${climb('uHigh', 'uThick')};
          float ds = 2.0 * reach / float(LOOKS);
          float s = -reach + ds * (0.2 + 0.6 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))));
          float burnt = 0.0; float soot = 0.0;
          for (int i = 0; i < LOOKS; i++) {
            vec3 p = vec3(vAt.x, vAt.y, 0.0) + go * s;
            // Where it stands in the world, so that a ring closes without a seam.
            vec2 on = vW.xz + way.xz * s;
            float tongue = block(vec3(on.x * 0.7, uPulse * 0.9, on.y * 0.7) / uThick).x;
            float y = p.y / max(tall * (0.5 + 1.15 * tongue), 0.02);
            if (y > 0.0 && y < 1.15) {
              vec2 g = gas(vec3(on.x, p.y, on.y) / uThick, y, rise, 3.7, vec3(-t.y, t.x, p.z / uThick));
              // It starts here and there, a little over the floor.
              g.x *= smoothstep(0.0, 0.1, y - 0.12 * block(vec3(on.x, uPulse, on.y) * 2.1 / uThick).y + 0.03);
              burnt += g.x * g.y * ds; soot += g.x * (1.0 - 0.7 * y) * ds;
              if (burnt > 5.0 * uThick) break;
            }
            s += ds;
          }
          // White only low down, so that blades stay the brightest thing before it.
          float low = 1.0 - smoothstep(0.1, 0.75, vAt.y / max(tall, 0.05));
          vec3 c = flameLight(burnt / uThick * uHard * mix(0.42, 0.95, low));
          float a = 1.0 - exp(-soot / uThick * 2.4);
          if (a < 0.004) discard;
          gl_FragColor = vec4(c, a * 0.92);
        }`,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      side: THREE.DoubleSide,
      forceSinglePass: true,
    }),
  );
  mesh.name = 'fire wall';
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  return {
    mesh,
    burn: (hard) => {
      uniforms.uHard.value = hard;
    },
    run: (to) => {
      // A closed line that is all alight has no head.
      uniforms.uRun.value = closed && to >= 1 ? long * 2 : to * long;
    },
    up: (to) => {
      uniforms.uUp.value = to;
    },
  };
}

/** The points of a ring round 0, 0, with its foot at `y`. */
export function ringPath(r: number, y = 0, points = 96): [number, number, number][] {
  return Array.from({ length: points }, (_, i) => {
    const a = (i / points) * Math.PI * 2;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  });
}
