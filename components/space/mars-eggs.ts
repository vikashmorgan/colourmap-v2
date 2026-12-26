/**
 * The golden eggs over Mars (docs/specs/drive-space.md, "Round 44"): polished gold, floating and
 * slowly nodding over the sand. Their gold mirrors the real sky of Mars and the sand under them,
 * so a storm darkens them too. One drawing for all, moved on the graphics chip; their shade on the
 * sand is in the desert's own picture (lib/art/mars-light.ts).
 */

import * as THREE from 'three';
import { eggBob, eggWide, MARS_EGGS } from '@/lib/art/mars-eggs';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import { AIR, AIR_GLSL } from './mars-air';

export function eggShape(): THREE.LatheGeometry {
  const rows = 22;
  const pts = Array.from({ length: rows + 1 }, (_, i) => {
    const up = -Math.cos((i / rows) * Math.PI);
    return new THREE.Vector2(Math.max(0.0001, eggWide(up)), up);
  });
  return new THREE.LatheGeometry(pts, 36);
}

/** What they are made of: the sky and the sand of Mars, in polished gold. */
const GOLD = `varying vec3 vN; varying vec3 vW; ${AIR_GLSL}
  #ifdef WET
    uniform float uDone; uniform float uPlain; varying vec3 vP;
  #endif
  void main(){
    vec3 n = normalize(gl_FrontFacing ? vN : -vN); 
    #ifdef WET
      // Painted from the foot up, to a ragged wet edge, in long strokes.
      float a = atan(vP.z, vP.x);
      float rag = 0.10 * sin(a * 2.0 + 0.6) + 0.05 * sin(a * 5.0) + 0.05 * (airNoise(vP.xz * 6.0) - 0.5);
      if (vP.y > uDone + rag * smoothstep(1.0, 0.8, uDone)) discard;
      float brush = airNoise(vec2(vP.x * 5.0 + vP.y * 7.0, vP.y * 60.0 + vP.x * 6.0)) - 0.5;
      n = normalize(n + 0.25 * smoothstep(1.1, 0.7, uDone) * vec3(0.0, brush, 0.0));
    #endif
    vec3 d = normalize(vW - cameraPosition);
    vec3 r = reflect(d, n);
    float toSun = 0.5 + 0.5 * dot(normalize(r.xz + 1e-5), normalize(uSun.xz));
    // The sand it hangs over: brightest far off toward the sun, dark right below.
    vec3 land = mix(vec3(0.20, 0.085, 0.045), vec3(0.80, 0.46, 0.24), (0.25 + 0.75 * toSun) * smoothstep(-1.0, -0.04, r.y));
    land *= 1.0 - 0.38 * smoothstep(-0.2, -0.02, r.y);
    // A little brighter than the sky is, or gold turns to bronze up there.
    vec3 sky = marsSky(normalize(vec3(r.x, max(r.y, 0.0), r.z))) * 1.15 + vec3(0.21, 0.15, 0.10);
    sky += sky * 0.30 * sin(r.y * 26.0 + 2.0 * sin(atan(r.z, r.x) * 3.0)) * smoothstep(0.03, 0.2, r.y) * smoothstep(0.8, 0.3, r.y);
    vec3 seen = mix(land, sky, smoothstep(-0.05, 0.05, r.y));
    vec3 gold = vec3(1.0, 0.74, 0.30);
    float edge = pow(1.0 - max(dot(n, -d), 0.0), 4.0);
    float lit = max(dot(n, vec3(${MARS_LIGHT.map((v) => v.toFixed(4)).join(', ')})), 0.0);
    vec3 c = seen * mix(gold, vec3(1.0, 0.88, 0.66), edge) * 1.18;
    c += gold * (0.07 + 0.24 * lit) * (1.0 - 0.6 * stormHere());
    // The sun itself, small and soft: never brighter than the domes.
    c += vec3(1.0, 0.80, 0.45) * 0.55 * pow(max(dot(r, uSun), 0.0), 60.0) * (1.0 - stormHere());
    #ifdef SHELL
      // Inside a shell it is all warm light.
      if (!gl_FrontFacing) c = mix(c, vec3(1.0, 0.70, 0.28), 0.6);
    #endif
    #ifdef FRESH
      // Newly painted: brighter than the old ones up in the dust.
      c = mix(c * 1.25, dot(c, vec3(0.4, 0.5, 0.1)) * vec3(1.95, 1.33, 0.62), 0.62);
    #endif
    #ifdef WET
      c = mix(c, vec3(0.88, 0.63, 0.40) * (0.5 + 0.6 * lit), uPlain);
    #endif
    gl_FragColor = vec4(marsAir(min(c, vec3(1.0, 0.93, 0.74)), vW), 1.0);
  }`;

/** The gold of an egg Dalí has just painted, placed by hand, and that may be cut open. A `wet` one is
 * painted only as far up as uDone (-1 to 1), and is plain shell instead of gold at uPlain 1. Solid
 * gold (`shell` false) has no lit inside. */
export const eggGold = (wet = false, shell = true) =>
  new THREE.ShaderMaterial({
    defines: { FRESH: '', ...(wet ? { WET: '' } : {}), ...(shell ? { SHELL: '' } : {}) },
    uniforms: { ...AIR, uDone: { value: -1.3 }, uPlain: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vW; varying vec3 vP;
      void main(){
        vP = position;
        mat4 at = modelMatrix;
        #ifdef USE_INSTANCING
          at = modelMatrix * instanceMatrix;
        #endif
        mat3 m = mat3(at);
        vec4 w = at * vec4(position, 1.0);
        vW = w.xyz;
        vN = m * (normal / vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])));
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: GOLD,
    side: THREE.DoubleSide,
    fog: false,
    toneMapped: false,
  });

export function marsEggs(): THREE.InstancedMesh {
  const geo = eggShape();
  geo.setAttribute(
    'aFloat',
    new THREE.InstancedBufferAttribute(
      new Float32Array(MARS_EGGS.flatMap(([, , , half], i) => [eggBob(half), i * 1.7])),
      2,
    ),
  );
  const mesh = new THREE.InstancedMesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `attribute vec2 aFloat; uniform float uAirT; varying vec3 vN; varying vec3 vW;
        mat3 nod(float a, float b){
          float c = cos(a); float s = sin(a); float d = cos(b); float e = sin(b);
          return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0) * mat3(1.0, 0.0, 0.0, 0.0, d, e, 0.0, -e, d);
        }
        void main(){
          float k = aFloat.y;
          mat3 m = nod(0.24 * sin(k * 3.0) + 0.07 * sin(uAirT * 0.31 + k), 0.24 * cos(k * 5.0) + 0.07 * cos(uAirT * 0.23 + k));
          vec4 w = modelMatrix * instanceMatrix * vec4(m * position, 1.0);
          w.y += aFloat.x * sin(uAirT * 0.45 + k);
          vW = w.xyz; vN = m * normal;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: GOLD,
      fog: false,
      toneMapped: false,
    }),
    MARS_EGGS.length,
  );
  const m = new THREE.Matrix4();
  MARS_EGGS.forEach(([x, y, z, half], i) => {
    mesh.setMatrixAt(i, m.makeScale(half, half, half).setPosition(x, MARS_GROUND + y, z));
  });
  mesh.frustumCulled = false;
  mesh.userData.eggs = MARS_EGGS.length;
  return mesh;
}
