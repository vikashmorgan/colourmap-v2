/** Plaster, tin, tiles and linen of the mafia's restaurant (docs/specs/drive-mafia-restaurant.md), and the
 * light that falls in through its blinds. Its colours are quiet on purpose: here tone counts, not colour. */

import * as THREE from 'three';
import { worked } from '@/components/jazz/skins';
import { NOISE } from '@/components/space/hull-skin';

/** Old plaster with a pale stencil on it, brown with smoke toward the ceiling, cracked. */
export const plaster = () =>
  worked(
    'plaster',
    `float broad = cFbm(w * 0.8 + 3.0); float fine = cFbm(w * 7.0);
     vec2 b = p / vec2(0.42, 0.56); b.x += 0.5 * mod(floor(b.y), 2.0); vec2 f = (fract(b) - 0.5) * vec2(0.42, 0.56);
     float a = atan(f.y, f.x); float d = length(f * vec2(1.25, 0.85)); float leaf = 0.1 + 0.045 * cos(a * 4.0) + 0.018 * cos(a * 8.0);
     float mark = smoothstep(0.012, 0.0, abs(d - leaf)) + smoothstep(0.03, 0.022, d); mark *= 0.35 + 0.65 * smoothstep(0.35, 0.6, fine);
     c = mix(vec3(0.23, 0.205, 0.17), vec3(0.34, 0.31, 0.26), broad); c = mix(c, vec3(0.45, 0.41, 0.34), 0.34 * mark);
     c *= 0.8 + 0.4 * fine; c *= mix(1.0, 0.42, smoothstep(2.1, 3.6, w.y + 0.7 * (broad - 0.5)));
     float stain = smoothstep(0.5, 0.75, cFbm(vec3(w.x * 1.4, w.y * 0.5, w.z * 1.4) + 9.0)); c *= 1.0 - 0.3 * stain;
     r = 0.86 - 0.12 * mark; h = fine * 0.004 + mark * 0.001;`,
  );

/** Sheets of pressed tin, painted once, gone brown. */
export const tin = () =>
  worked(
    'tin',
    `vec2 b = p / 0.62; vec2 f = abs(fract(b) - 0.5); float o = max(f.x, f.y); float worn = cFbm(w * 2.0); float fine = cFbm(w * 14.0);
     float d = length(f); float rise = smoothstep(0.5, 0.47, o) + 0.8 * smoothstep(0.4, 0.36, o) - 0.6 * smoothstep(0.33, 0.3, o) + smoothstep(0.17, 0.02, d) + 0.5 * smoothstep(0.02, 0.0, abs(d - 0.23));
     c = mix(vec3(0.17, 0.15, 0.125), vec3(0.3, 0.27, 0.22), worn) * (0.75 + 0.5 * fine); c *= 0.6 + 0.4 * smoothstep(0.5, 0.485, o);
     m = 0.35; r = 0.42 + 0.25 * fine; h = rise * 0.016;`,
  );

/** Marble tiles laid cornerwise, waxed, dull where people walk. */
export const marble = () =>
  worked(
    'marble',
    `vec2 b = mat2(0.7071, -0.7071, 0.7071, 0.7071) * p / 0.42; vec2 id = floor(b); vec2 f = fract(b); float t = cHash(vec3(id, 3.0)); float two = mod(id.x + id.y, 2.0);
     float worn = cFbm(vec3(p * 1.1, 1.0)); float vein = cFbm(vec3(p * 5.0 + t * 20.0, 2.0) + 1.5 * cFbm(vec3(p * 9.0, t * 9.0)));
     vec2 q = min(f, 1.0 - f) * 0.42; float in1 = smoothstep(0.0015, 0.0045, min(q.x, q.y));
     float line = smoothstep(0.03, 0.0, abs(vein - 0.5)); vec3 pale = vec3(0.47, 0.44, 0.385) * (0.8 + 0.35 * t) * (1.0 - 0.35 * line); vec3 dark = vec3(0.026, 0.024, 0.023) * (0.7 + 0.8 * t) + 0.09 * line * vec3(0.8, 0.75, 0.68);
     c = mix(dark, pale, two) * (0.72 + 0.5 * worn); c = mix(vec3(0.04, 0.035, 0.03), c, in1);
     r = mix(0.75, 0.13 + 0.34 * smoothstep(0.35, 0.7, worn) + 0.06 * t, in1); h = in1 * 0.0018 + t * 0.0006;`,
  );

/** Heavy white linen, ironed in squares. */
export const linen = () =>
  worked(
    'linen',
    `float broad = cFbm(vec3(p * 3.0, w.x + w.z)); float px = 1.0 - smoothstep(0.0008, 0.004, length(fwidth(p)));
     float weave = 0.5 + 0.25 * (sin(p.x * 2600.0) + sin(p.y * 2600.0)) * px; vec2 q = abs(fract(p / 0.46 + 0.5) - 0.5) * 0.46; float iron = exp(-q.x * q.x / 0.00002) + exp(-q.y * q.y / 0.00002);
     c = vec3(0.56, 0.53, 0.475) * (0.86 + 0.2 * broad) * (0.94 + 0.12 * weave); r = 0.94; h = broad * 0.005 + iron * 0.0014 + weave * 0.00015 * px;`,
  );

/** The night outside behind wet glass: a street lamp, and the city's signs gone soft. */
export const street = () => {
  const m = new THREE.ShaderMaterial({
    vertexShader:
      'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vU; ${NOISE}
      float spot(vec2 p, float r){ return smoothstep(r, r * 0.55, length((vU - p) * vec2(1.6, 1.0))); }
      void main(){ float n = cFbm(vec3(vU * vec2(14.0, 9.0), 1.0)); float drop = cFbm(vec3(vU * vec2(60.0, 26.0), 4.0));
      float l = 0.13 + 1.5 * exp(-dot((vU - vec2(0.36, 0.74)) * vec2(1.7, 1.0), (vU - vec2(0.36, 0.74)) * vec2(1.7, 1.0)) * 9.0);
      l += 0.35 * spot(vec2(0.72, 0.52), 0.07) + 0.25 * spot(vec2(0.83, 0.61), 0.05) + 0.3 * spot(vec2(0.6, 0.38), 0.045) + 0.22 * spot(vec2(0.14, 0.42), 0.06);
      l *= 0.7 + 0.5 * n + 0.35 * smoothstep(0.55, 0.7, drop);
      gl_FragColor = vec4(vec3(1.0, 0.93, 0.82) * l, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide,
  });
  return m;
};

/** Sheets of light between the slats of a blind: from the gaps, `long` metres along `way`. */
export function shafts(
  gaps: { x0: number; x1: number; y: number; z: number }[],
  way: THREE.Vector3,
  long: number,
  power: number,
  clock: THREE.IUniform<number>,
): THREE.Mesh {
  const [at, uv, idx]: [number[], number[], number[]] = [[], [], []];
  const d = way.clone().normalize().multiplyScalar(long);
  gaps.forEach(({ x0, x1, y, z }, i) => {
    at.push(x0, y, z, x1, y, z, x1 + d.x, y + d.y, z + d.z, x0 + d.x, y + d.y, z + d.z);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: clock, uK: { value: power } },
    vertexShader:
      'varying vec2 vU; varying vec3 vP; varying float vD; void main(){ vU = uv; vP = position; vec4 e = modelViewMatrix * vec4(position, 1.0); vD = -e.z; gl_Position = projectionMatrix * e; }',
    fragmentShader: `varying vec2 vU; varying vec3 vP; varying float vD; uniform float uT; uniform float uK; ${NOISE}
      void main(){ float n = cFbm(vP * vec3(1.1, 1.6, 1.1) + vec3(uT * 0.05, -uT * 0.04, 0.0)); n = mix(0.25, 1.7, smoothstep(0.3, 0.75, n));
      float a = uK * n * pow(1.0 - vU.y, 1.3) * smoothstep(0.0, 0.06, vU.x) * smoothstep(1.0, 0.94, vU.x) * smoothstep(0.4, 2.0, vD);
      gl_FragColor = vec4(vec3(1.0, 0.93, 0.82) * a, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.userData.air = true;
  return mesh;
}

/** A thread of cigar smoke: it goes straight up, then curls. It always faces you. */
export function wisps(
  spots: { at: THREE.Vector3; high: number; k: number }[],
  clock: THREE.IUniform<number>,
  size = 1,
): THREE.InstancedMesh {
  const g = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: clock },
    vertexShader: `attribute float aK; varying vec2 vU; varying float vK; varying float vS;
      void main(){ vU = uv; vK = aK; vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      vec2 s = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)); vS = instanceMatrix[3].x * 7.0 + instanceMatrix[3].z * 3.0; c.xy += position.xy * s; gl_Position = projectionMatrix * c; }`,
    fragmentShader: `varying vec2 vU; varying float vK; varying float vS; uniform float uT; ${NOISE}
      float line(float o, float k){ float y = vU.y; float t = uT * 0.35; float free = smoothstep(0.12, 0.75, y);
        float x = 0.5 + (cNoise(vec3(y * 3.2 - t * 1.6, o, t * 0.3)) - 0.5) * 0.62 * free + (cNoise(vec3(y * 9.0 - t * 3.0, o + 4.0, t)) - 0.5) * 0.17 * free + sin(o * 9.0) * 0.012;
        float w = 0.012 + 0.09 * free * free * k; return exp(-pow((vU.x - x) / w, 2.0)) * mix(1.0, 0.24, free); }
      void main(){ float a = line(vS, 0.8) + 0.8 * line(vS + 1.7, 1.2) + 0.5 * line(vS + 3.1, 2.0);
      a *= vK * smoothstep(1.0, 0.45, vU.y) * smoothstep(0.0, 0.02, vU.y);
      gl_FragColor = vec4(vec3(1.0, 0.95, 0.87) * a, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.InstancedMesh(g, m, spots.length);
  const at = new THREE.Matrix4();
  spots.forEach((s, i) => {
    mesh.setMatrixAt(
      i,
      at.makeScale(s.high * 0.42 * size, s.high * size, 1).setPosition(s.at.x, s.at.y, s.at.z),
    );
  });
  g.setAttribute(
    'aK',
    new THREE.InstancedBufferAttribute(new Float32Array(spots.map((s) => s.k)), 1),
  );
  mesh.frustumCulled = false;
  mesh.userData.air = true;
  return mesh;
}
