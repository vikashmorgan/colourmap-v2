/**
 * The reactor of a spaceship, kept as a lamp at the back of the electronics shop (docs/specs/drive-towns.md,
 * "Dead Air"; asked 2026-12-27: "more like a reactor from one of the spaceships with the orange rings.
 * 1, 2, or 3 orange rings inside of it. Of neon rings, I mean"). Its bell goes in, step by step, and on
 * each step lies a ring of neon. They breathe one after the other, from the deepest out to you.
 */

import * as THREE from 'three';
import { AIR, AIR_GLSL } from './mars-air';
import { PAINTED, STEEL } from './plane-parts';
import { HALF, TAU, type TownForge, V } from './town-kit';

/** How wide its mouth is (its radius), and how deep it goes (m). */
export const REACTOR = { r: 2, deep: 1.3 } as const;
/** The neon rings: how wide each is and how deep it lies (m), from the mouth in. */
export const RINGS = [
  { r: 1.64, x: -0.3 },
  { r: 1.16, x: -0.72 },
  { r: 0.7, x: -1.06 },
] as const;
const TUBE = 0.045;
/** Steps down the bell: how wide, how deep. */
const BELL = [
  [1.98, 0.04],
  [1.8, -0.1],
  [1.74, -0.36],
  [1.36, -0.46],
  [1.27, -0.78],
  [0.88, -0.86],
  [0.8, -1.12],
  [0.46, -1.18],
  [0.4, -1.3],
  [0.02, -1.3],
] as const;

/** One breath of the rings (s), and how dark they get. */
const BREATH = { long: 5.2, low: 0.5 } as const;
/** How bright ring `i` is at a moment, in the shader and here. */
export const ringGlow = (i: number, t: number) =>
  BREATH.low + (1 - BREATH.low) * (0.5 + 0.5 * Math.sin((t / BREATH.long) * TAU + i * 1.1));
export const RING_GLSL = `float ringGlow(float i, float t){
  return ${BREATH.low.toFixed(2)} + ${(1 - BREATH.low).toFixed(2)} * (0.5 + 0.5 * sin(t * ${(TAU / BREATH.long).toFixed(4)} + i * 1.1)); }`;

/** What stands still round it: the collar, its red band, the clamps that hold it and two feed pipes. The
 * middle of its mouth is at 0, 0, 0 and it looks along +x. */
export function reactorShell(f: TownForge) {
  const { r, deep } = REACTOR;
  // Turned round y, then laid down so that y becomes x.
  f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HALF), () => {
    const band = (colour: string, line: [number, number][]) =>
      f.dyed(colour, () => f.turned(line, [0, 0, 0], 'sand', { seg: 40, plate: 1.1 }));
    band(STEEL[0], [
      [r * 0.72, -deep],
      [r * 1.02, -deep * 0.62],
      [r * 1.16, -0.3],
      [r * 1.17, -0.04],
    ]);
    band(PAINTED, [
      [r * 1.17, -0.04],
      [r * 1.16, 0.12],
      [r * 1.09, 0.17],
    ]);
    band(STEEL[1], [
      [r * 1.09, 0.17],
      [r * 1.0, 0.15],
      [r * 0.985, 0.03],
    ]);
  });
  for (let i = 0; i < 8; i++)
    f.at(
      0,
      0,
      0,
      new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), ((i + 0.5) / 8) * TAU),
      () => {
        f.box([0.5, 0.26, 0.34], [-0.02, r * 1.08, 0], 'iron');
        f.shaft([0.06, 0.06, 0.1], [0.12, r * 1.18, 0], 'sand', { seg: 8 });
      },
    );
  for (const s of [-1, 1])
    f.pipe(
      [
        [-0.3, -r * 0.95, s * 0.8],
        [0.05, -r * 1.25, s * 0.95],
        [-0.2, -r * 1.52, s * 1.25],
      ],
      0.1,
      'copper',
      7,
    );
}

/** What glows: the inside of the bell in the light of its rings, the rings, and the air before them. */
export function reactorLight(f: TownForge): THREE.Mesh {
  const [pos, nor, at, idx]: number[][] = [[], [], [], []];
  // `kind`: 0 the bell, 1 to 3 a ring, 4 to 6 the shine round it.
  const put = (
    x: number,
    r: number,
    a: number,
    n: readonly [number, number],
    kind: number,
    u: number,
  ) => {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const o = f.where(x, r * c, r * s);
    pos.push(...o.toArray());
    nor.push(
      ...f
        .where(x + n[0], (r + n[1]) * c, (r + n[1]) * s)
        .sub(o)
        .toArray(),
    );
    at.push(x, r, kind, u);
  };
  const seg = 48;
  const sheet = (rows: number, row: (j: number, a: number) => void) => {
    const first = pos.length / 3;
    for (let j = 0; j < rows; j++) for (let i = 0; i <= seg; i++) row(j, (i / seg) * TAU);
    for (let j = 0; j < rows - 1; j++)
      for (let i = 0; i < seg; i++) {
        const k = first + j * (seg + 1) + i;
        idx.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1);
      }
  };
  for (let j = 0; j < BELL.length - 1; j++) {
    const [[r0, x0], [r1, x1]] = [BELL[j], BELL[j + 1]];
    const l = Math.hypot(r1 - r0, x1 - x0);
    // Toward the mouth and the middle.
    const n = [(r0 - r1) / l, (x1 - x0) / l] as const;
    sheet(2, (k, a) => put(k ? x1 : x0, k ? r1 : r0, a, n, 0, a / TAU));
  }
  RINGS.forEach(({ r, x }, i) => {
    sheet(9, (j, a) => {
      const b = (j / 8) * TAU;
      const n = [Math.sin(b), Math.cos(b)] as const;
      put(x + n[0] * TUBE, r + n[1] * TUBE, a, n, 1 + i, 0);
    });
    sheet(2, (j, a) => put(x + 0.06, r + (j ? 0.34 : -0.34), a, [1, 0], 4 + i, j * 2 - 1));
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 4));
  g.setIndex(idx);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `attribute vec4 aAt; varying vec4 vAt; varying vec3 vN; varying vec3 vW;
        void main(){
          vAt = aAt; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
          vN = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `varying vec4 vAt; varying vec3 vN; varying vec3 vW; ${AIR_GLSL}
        ${RING_GLSL}
        void main(){
          float t = uAirT; float kind = floor(vAt.z + 0.5);
          vec3 neon = vec3(1.0, 0.36, 0.07);
          if (kind > 3.5) {
            // Shine only: it is added to what lies behind it.
            float k = pow(1.0 - abs(vAt.w), 2.4) * 0.75 * ringGlow(kind - 4.0, t);
            gl_FragColor = vec4(neon * k * (1.0 - marsHaze(vW)), 0.0);
            return;
          }
          if (kind > 0.5) {
            float k = ringGlow(kind - 1.0, t);
            float mid = abs(dot(normalize(vN), normalize(cameraPosition - vW)));
            vec3 c = mix(neon * 1.15, vec3(1.0, 0.80, 0.50), smoothstep(0.45, 0.95, mid) * k) * (0.5 + 0.5 * k);
            gl_FragColor = vec4(marsAir(c, vW), 1.0);
            return;
          }
          // Dark steel, lit by each ring as far as it reaches.
          float l = 0.0;
          ${RINGS.map(({ r, x }, i) => `l += ringGlow(${i}.0, t) * 0.03 / (0.03 + dot(vAt.xy - vec2(${x.toFixed(2)}, ${r.toFixed(2)}), vAt.xy - vec2(${x.toFixed(2)}, ${r.toFixed(2)})));`).join('\n          ')}
          float ribs = smoothstep(0.42, 0.47, abs(fract(vAt.w * 24.0) - 0.5));
          float worn = 0.7 + 0.5 * airNoise(vec2(vAt.w * 60.0, vAt.y * 9.0));
          vec3 c = vec3(0.055, 0.036, 0.028) * worn + neon * l * 0.62 * worn;
          c *= 1.0 - 0.6 * ribs;
          // The heart of it, still warm.
          c += vec3(1.0, 0.30, 0.06) * 0.5 * smoothstep(0.42, 0.0, vAt.y) * ringGlow(3.0, t);
          gl_FragColor = vec4(marsAir(c, vW), 1.0);
        }`,
      transparent: true,
      // What has an alpha of 1 covers, what has 0 only adds.
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      side: THREE.DoubleSide,
      toneMapped: false,
      fog: false,
    }),
  );
  m.name = 'reactor';
  return m;
}
