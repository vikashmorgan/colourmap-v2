/**
 * The light of the neon street (docs/specs/drive-neon-street.md): every sign is a line that shines on
 * walls, on people and in the wet air, worked out in each point's own shader. Nothing here is a
 * three.js light, so twenty signs cost no more than one drawing.
 */

import * as THREE from 'three';
import { litAt } from '@/lib/art/neon-signs';
import { HUNG, NEON_STREET, SHINES, signOf } from '@/lib/art/neon-street';

const N = SHINES.length;
const M = SHINES.filter((s) => s.of !== undefined).length;
/** Where each line runs in the world, and what it shines with now. */
export const NEON = {
  uNeonA: { value: SHINES.map(() => new THREE.Vector3()) },
  uNeonB: { value: SHINES.map(() => new THREE.Vector3()) },
  uNeonC: { value: SHINES.map(() => new THREE.Vector3()) },
};
const STREET = { value: new THREE.Vector3() };
const COLOURS = SHINES.map((s) => {
  const c = new THREE.Color(s.colour);
  return new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(s.power);
});

/** Puts the lines where the street stands. */
export function placeNeon(street: THREE.Object3D) {
  street.updateMatrixWorld();
  street.getWorldPosition(STREET.value);
  SHINES.forEach((s, i) => {
    street.localToWorld(NEON.uNeonA.value[i].set(...s.a));
    street.localToWorld(NEON.uNeonB.value[i].set(...s.b));
  });
}

/** How much of a sign is lit at a time: it shines as strongly as its tubes do. */
export function shineAt(of: number, t: number): number {
  const sign = signOf(HUNG[of]);
  const lit = sign.strokes.filter((s) => litAt(sign, s, t)).length;
  return 0.55 + (0.45 * lit) / sign.strokes.length;
}

export function stepNeon(t: number) {
  SHINES.forEach((s, i) => {
    const k = s.of === undefined ? 1 : shineAt(s.of, t);
    NEON.uNeonC.value[i].copy(COLOURS[i]).multiplyScalar(k);
  });
}

export const NEON_GLSL = `
  uniform vec3 uNeonA[${N}]; uniform vec3 uNeonB[${N}]; uniform vec3 uNeonC[${N}];
  /** What falls on a point p facing n. */
  vec3 neonLit(vec3 p, vec3 n){
    vec3 sum = vec3(0.0);
    for (int i = 0; i < ${N}; i++) {
      vec3 ab = uNeonB[i] - uNeonA[i]; vec3 ap = p - uNeonA[i];
      vec3 l = uNeonA[i] + ab * clamp(dot(ap, ab) / dot(ab, ab), 0.0, 1.0) - p;
      float d2 = dot(l, l);
      sum += uNeonC[i] * (max(0.0, dot(n, l) / sqrt(d2 + 0.01)) * 0.88 + 0.12) / (1.0 + d2 * 0.04);
    }
    return sum;
  }
  /** What a polished point throws back to the eye: v goes from the eye to it. */
  vec3 neonGleam(vec3 p, vec3 n, vec3 v, float sharp){
    vec3 r = reflect(v, n); vec3 sum = vec3(0.0);
    for (int i = 0; i < ${N}; i++) {
      vec3 a = uNeonA[i] - p; vec3 ab = uNeonB[i] - uNeonA[i];
      float t = clamp((dot(r, ab) * dot(a, r) - dot(a, ab)) / max(dot(ab, ab) - pow(dot(ab, r), 2.0), 0.001), 0.0, 1.0);
      vec3 l = a + ab * t; float d2 = dot(l, l);
      sum += uNeonC[i] * pow(max(dot(r, l / sqrt(d2 + 0.01)), 0.0), sharp) / (1.0 + d2 * 0.006);
    }
    return sum;
  }
  /** The glow hanging in the wet air between the eye and p, round each sign. */
  vec3 neonMist(vec3 eye, vec3 p){
    vec3 v = p - eye; float far = length(v); v /= max(far, 0.001);
    vec3 sum = vec3(0.0);
    for (int i = 0; i < ${M}; i++) {
      vec3 m = (uNeonA[i] + uNeonB[i]) * 0.5 - eye; float b = dot(m, v);
      float h = sqrt(max(dot(m, m) - b * b, 0.0) + 9.0);
      sum += uNeonC[i] * (atan((far - b) / h) + atan(b / h)) / h;
    }
    return sum * 0.17;
  }`;

/** Where the street stands, the city's own simple blocks and road marks are left out: half its width,
 * its two ends and its height, and how far along the road the marks go too. */
const HOLE = `
  vec3 inStreet = vAirP - uStreet;
  if (abs(inStreet.x) < 36.0 && inStreet.z > -114.0 && inStreet.z < 154.0 && inStreet.y < 62.0) discard;
  if (abs(inStreet.x) < 26.0 && abs(inStreet.z) < 420.0 && inStreet.y < 3.0) discard;`;

/** Puts a material that is already in the Mars air (mars-air.ts inAir) in the light of the street.
 * `round`: it is the city round it, and makes room for it. */
export function inNeon<M extends THREE.Material>(mat: M, gleam = 0.5, round = false): M {
  if (mat.userData.neon) return mat;
  mat.userData.neon = true;
  const own = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey();
  const solid =
    mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshLambertMaterial;
  mat.customProgramCacheKey = () => `neon-${gleam}-${round}-${key}`;
  mat.onBeforeCompile = (s, renderer) => {
    own.call(mat, s, renderer);
    Object.assign(s.uniforms, NEON, { uStreet: STREET });
    s.fragmentShader = s.fragmentShader.replace(
      'void main()',
      `${NEON_GLSL}\nuniform vec3 uStreet;\nvoid main()`,
    );
    if (round)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <color_fragment>',
        `${HOLE}\n#include <color_fragment>`,
      );
    if (solid)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `{
          vec3 nW = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          totalEmissiveRadiance += diffuseColor.rgb * neonLit(vAirP, nW) * 1.35
            + neonGleam(vAirP, nW, normalize(vAirP - cameraPosition), 26.0) * ${gleam.toFixed(2)} * (0.25 + diffuseColor.rgb);
        }
        #include <lights_fragment_end>`,
      );
    s.fragmentShader = s.fragmentShader.replace(
      'gl_FragColor.rgb = marsAir(gl_FragColor.rgb, vAirP);',
      `gl_FragColor.rgb = marsAir(gl_FragColor.rgb, vAirP);
       gl_FragColor.rgb += neonMist(cameraPosition, vAirP) * (1.0 - gl_FragColor.rgb * 0.6);`,
    );
  };
  return mat;
}

/** Puts out the city's own lamps (mars-life.ts lampField) where the street stands: their blocks are
 * gone, and their glow would hang before its houses. */
export function lampsOut(mesh: THREE.Mesh) {
  const { aAt: at, aTint: tint } = mesh.geometry.attributes;
  if (!at || !tint) return;
  for (let i = 0; i < at.count; i++) {
    const [x, z] = [at.getX(i) - NEON_STREET.x, at.getZ(i) - NEON_STREET.z];
    if (Math.abs(x) < 36 && z > -114 && z < 154 && at.getY(i) < 62) tint.setXYZ(i, 0, 0, 0);
  }
  tint.needsUpdate = true;
}
