/**
 * What glows inside the reactors at the back of a bike (docs/specs/drive-bike.md, "Parts you can swap"; asked
 * 2026-12-29: "do options without inner metal wheel", "with 3 neons as we had or other ideas like warm"). The
 * three neons are those of the spaceship's reactor in the electronics shop (components/space/shop-reactor.ts).
 * All the mouths of a bike are one mesh with one shader. Lengths are in mouths: 1 is the mouth's radius.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RINGS } from '@/components/space/shop-reactor';
import type { BikeCore } from '@/lib/art/bikes';

type Lit = Exclude<BikeCore, 'wheel'>;
/** Where a mouth is and how wide it is; it opens along -z. */
export interface Mouth {
  at: THREE.Vector3;
  r: number;
}

/** The neon rings: how wide and how deep each lies. */
const NEONS = RINGS.map(({ r, x }) => ({ r: r / 2, z: x / 2 }));
/** The bell goes in by steps, a ring on each, or in one curve: how wide, how deep. */
const STEPS: [number, number][] = [
  [1, 0],
  [0.9, -0.05],
  [0.87, -0.2],
  [0.68, -0.25],
  [0.64, -0.4],
  [0.44, -0.44],
  [0.4, -0.57],
  [0, -0.6],
];
const CURVE: [number, number][] = [
  [1, 0],
  [0.9, -0.22],
  [0.7, -0.45],
  [0.4, -0.6],
  [0, -0.65],
];
const SUN = { r: 0.5, z: -0.42 };

/** Tags a piece: 0 the bell, 1 a neon tube, 2 a coal or the sun; `seed` its own number. */
function piece(geo: THREE.BufferGeometry, kind: number, seed = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const tag = Array.from({ length: g.attributes.position.count }, () => [kind, seed]).flat();
  g.setAttribute('aTag', new THREE.Float32BufferAttribute(tag, 2));
  g.setAttribute('aAt', g.attributes.position.clone());
  g.deleteAttribute('uv');
  return g;
}

const bell = (line: [number, number][], round: number) =>
  piece(
    new THREE.LatheGeometry(
      // Twice each, so that every step has its own light.
      line
        .flatMap((p, i) => (i && i < line.length - 1 ? [p, p] : [p]))
        .map(([r, z]) => new THREE.Vector2(r, z)),
      round,
    ).rotateX(Math.PI / 2),
    0,
  );

/** The same "chance" each time. */
const chance = (i: number) => {
  const v = Math.sin(i * 127.1 + 3.7) * 43758.5453;
  return v - Math.floor(v);
};

const PIECES: Record<Lit, (round: number, tube: number) => THREE.BufferGeometry[]> = {
  neon: (round, tube) => [
    bell(STEPS, round),
    ...NEONS.map(({ r, z }, i) =>
      piece(new THREE.TorusGeometry(r, 0.05, tube, round).translate(0, 0, z + 0.03), 1, i),
    ),
  ],
  fire: (round) => [bell(CURVE, round)],
  embers: (round) => [
    bell(CURVE, round),
    // Coals heaped in the mouth, the sunflower's way.
    ...Array.from({ length: 30 }, (_, i) => {
      const r = 0.78 * Math.sqrt((i + 0.5) / 30);
      const a = i * 2.39996;
      const size = 0.13 + 0.07 * chance(i);
      const coal = new THREE.IcosahedronGeometry(size, 0)
        .rotateX(chance(i + 40) * 6)
        .rotateY(chance(i + 80) * 6);
      coal.translate(Math.sin(a) * r, Math.cos(a) * r, -0.42 + 0.22 * r + 0.1 * chance(i + 9));
      return piece(coal, 2, chance(i + 20));
    }),
  ],
  sun: (round) => [
    bell(CURVE, round),
    piece(new THREE.SphereGeometry(SUN.r, round, round >> 1).translate(0, 0, SUN.z), 2),
  ],
};

/** The light of each, as a function of where on it you look. */
const LIGHT: Record<Lit, string> = {
  neon: `
    if (vTag.x > 0.5) return tube(breath(vTag.y));
    float l = 0.0;
    ${NEONS.map(({ r, z }, i) => `l += breath(${i}.0) * 0.012 / (0.012 + dot(vec2(d, rho) - vec2(${(-z).toFixed(3)}, ${r.toFixed(3)}), vec2(d, rho) - vec2(${(-z).toFixed(3)}, ${r.toFixed(3)})));`).join('\n    ')}
    return vec3(0.05, 0.03, 0.024) + uNeon * l * 0.7 + HOT * smoothstep(0.42, 0.0, rho) * (0.75 + 0.35 * breath(3.0));`,
  fire: `
    float a = atan(vAt.x, vAt.y);
    float lick = noise(vec2(a * 3.0, d * 5.0 + uT * 5.0)) * 0.6 + noise(vec2(a * 7.0 + 9.0, d * 9.0 + uT * 8.0)) * 0.4;
    float k = clamp(rho * 1.15 - 0.42 * lick, 0.0, 1.0);
    vec3 c = mix(CREAM, GOLD, smoothstep(0.02, 0.3, k));
    c = mix(c, HOT, smoothstep(0.25, 0.55, k));
    return mix(c, vec3(0.24, 0.035, 0.01), smoothstep(0.5, 0.88, k));`,
  embers: `
    float glow = 0.62 + 0.38 * sin(uT * (0.9 + vTag.y) + vTag.y * 40.0);
    if (vTag.x < 0.5) return mix(GOLD, HOT, smoothstep(0.0, 0.8, rho)) * (1.0 - 0.75 * smoothstep(0.7, 1.0, rho));
    float crust = smoothstep(0.2, 0.8, vNor.z) * (0.7 + 0.3 * noise(vAt.xy * 26.0));
    return mix(mix(GOLD, HOT, 0.45) * (0.6 + 0.6 * glow), vec3(0.09, 0.022, 0.012), crust * (1.0 - 0.3 * glow));`,
  sun: `
    if (vTag.x > 0.5) {
      float boil = noise(vAt.xy * 9.0 + vec2(uT * 0.7, -uT * 0.5)) * 0.6 + noise(vAt.xy * 21.0 - uT) * 0.4;
      float edge = 1.0 - max(0.0, dot(vNor, vec3(0.0, 0.0, 1.0)));
      return mix(mix(CREAM, GOLD, boil), HOT, smoothstep(0.25, 0.95, edge + 0.25 * boil));
    }
    float far = length(vec3(vAt.xy, vAt.z - ${SUN.z.toFixed(2)})) - ${SUN.r.toFixed(2)};
    return vec3(0.05, 0.03, 0.024) + HOT * 0.9 * exp(-far * 4.5);`,
};

/** The light in all these mouths, or nothing when a bike keeps its metal wheel. */
export function cores(
  core: BikeCore,
  mouths: Mouth[],
  light: string,
  time: { value: number },
  fine: boolean,
): THREE.Mesh | null {
  if (core === 'wheel' || !mouths.length) return null;
  const all = mouths.flatMap(({ at, r }) => {
    const round = r < 0.09 ? 16 : fine ? 40 : 18;
    return PIECES[core](round, fine ? 8 : 4).map((g) =>
      g.scale(r, r, r).rotateY(Math.PI).translate(at.x, at.y, at.z),
    );
  });
  const mesh = new THREE.Mesh(
    mergeGeometries(all),
    new THREE.ShaderMaterial({
      uniforms: { uT: time, uNeon: { value: new THREE.Color(light) } },
      side: THREE.DoubleSide,
      toneMapped: false,
      vertexShader: `attribute vec2 aTag; attribute vec3 aAt; varying vec2 vTag; varying vec3 vAt; varying vec3 vNor; varying vec3 vN; varying vec3 vE;
        void main(){ vTag = aTag; vAt = aAt; vNor = vec3(-normal.x, normal.y, -normal.z);
          vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vE = -p.xyz; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform float uT; uniform vec3 uNeon; varying vec2 vTag; varying vec3 vAt; varying vec3 vNor; varying vec3 vN; varying vec3 vE;
        const vec3 CREAM = vec3(1.0, 0.86, 0.6); const vec3 GOLD = vec3(1.0, 0.6, 0.16); const vec3 HOT = vec3(1.0, 0.27, 0.05);
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
        // One after the other, from the deepest out to you.
        float breath(float i){ return 0.55 + 0.45 * sin(uT * 2.4 + i * 1.5); }
        // A tube of neon: pale along its middle, its colour at the edges.
        vec3 tube(float k){ float mid = abs(dot(normalize(vN), normalize(vE)));
          return mix(uNeon, CREAM, smoothstep(0.35, 0.95, mid) * (0.35 + 0.5 * k)) * (0.62 + 0.38 * k); }
        vec3 lit(){ float rho = length(vAt.xy); float d = -vAt.z; ${LIGHT[core]} }
        void main(){ gl_FragColor = vec4(lit(), 1.0); }`,
    }),
  );
  mesh.name = 'core';
  return mesh;
}
