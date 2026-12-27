/**
 * What the four duel arenas share (lib/art/duel-arenas.ts): forges that work at a fighter's size, the
 * floor that answers a blow, drifting dust, and shafts of light.
 */

import * as THREE from 'three';
import { type ArenaId, FLOOR_R } from '@/lib/art/duel-arenas';
import type { Mover } from '@/lib/art/fire-bowls';
import { BREATH_GLSL } from '@/lib/art/mars-breath';
import { bakeLight, copperSkin, Forge, PULSE, type Shade, type Spill } from './copper';
import { NOISE } from './hull-skin';
import { TALL, trueSize } from './true-size';

/** The noise alone, for vertex shaders: the rest needs the screen's own slopes. */
export const NOISE_ONLY = NOISE.slice(0, NOISE.indexOf('vec3 bumped'));

export const TAU = Math.PI * 2;
export const HALF = Math.PI / 2;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/**
 * The game's copper, stone and domes are drawn for things a hundred metres wide. An arena is built
 * this many times too big and then shrunk, so plates, seams and wear come out at a fighter's size.
 */
export const BIG = 6;
export const shrunk = <T extends THREE.Object3D>(g: T): T => {
  g.scale.setScalar(1 / BIG);
  return g;
};

/**
 * How far off the fighter you follow stands (m): a Force thins to a veil nearer than that, so it never
 * hides you from the camera. 0: nothing thins.
 */
export const NEAR = { value: 0 };
export const NEAR_GLSL = `uniform float uNear;
  float veil(){ return mix(0.12, 1.0, smoothstep(uNear - 1.2, uNear - 0.2, 1.0 / gl_FragCoord.w)); }`;

/** The same for something solid: what is nearer than the fighter dissolves. */
export function dissolveNear(o: THREE.Object3D) {
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    const skin = m.material as THREE.Material;
    if (skin.userData.dissolves) return;
    skin.userData.dissolves = true;
    const { onBeforeCompile } = skin;
    const key = skin.customProgramCacheKey();
    skin.onBeforeCompile = (s, r) => {
      onBeforeCompile.call(skin, s, r);
      s.uniforms.uNear = NEAR;
      s.fragmentShader = `${NEAR_GLSL}\n${s.fragmentShader.replace(
        'void main() {',
        `void main() {
          float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          if (veil() < 0.14 + 0.85 * grain) discard;`,
      )}`;
    };
    skin.customProgramCacheKey = () => `${key}|near`;
  });
  return o;
}

/** A heavy landing, a push or a last cut: where on the floor (m), and how hard (0..1). */
export interface Hit {
  at: [number, number];
  power: number;
}

/** One arena, as the fight's scene sees it. */
export interface ArenaView {
  id: ArenaId;
  /** All of it: put this in the scene. */
  group: THREE.Group;
  /** Stands on the arena's floor and turns with it: put the fighters in here. */
  stage: THREE.Group;
  /**
   * t: the game's clock (s). hits: the blows that fell since the last step, for the floor to answer.
   * now: the world's own clock (s), which the temple's rings are read off.
   */
  step(t: number, hits?: Hit[], now?: number): void;
  /** Where everybody in the fight is and how they move, every frame: for what feels the air they drag. */
  feel?(movers: Mover[], hits: Hit[], dt: number): void;
  /** Draws the Force: where it is called to, who called it, and seconds since (-1: none). */
  force(at: [number, number], age: number, from?: [number, number]): void;
  dispose(): void;
}

/* ── The floor ─────────────────────────────────────────────── */

const HITS = 4;
/** What the floor of one arena knows: the last blows (x, z, age, strength), and the Force. */
export const floorState = () => ({
  uHits: { value: Array.from({ length: HITS }, () => new THREE.Vector4(0, 0, 99, 0)) },
  uForce: { value: new THREE.Vector3(0, 0, -1) },
  uFrom: { value: new THREE.Vector2() },
  uPulse: PULSE,
});
export type FloorState = ReturnType<typeof floorState>;

/** Blows on a floor, the oldest forgotten first. */
export function blows(state: FloorState) {
  const { value: all } = state.uHits;
  let next = 0;
  let last: number | null = null;
  return (t: number, hits: Hit[] = []) => {
    if (last !== null) for (const h of all) h.z += Math.max(0, t - last);
    last = t;
    for (const { at, power } of hits) {
      all[next].set(at[0], at[1], 0, power);
      next = (next + 1) % HITS;
    }
  };
}

/** GLSL every floor may use. vF: the spot on the floor (m). */
export const FLOOR_GLSL = `
  uniform vec4 uHits[${HITS}]; uniform vec3 uForce; uniform vec2 uFrom; uniform float uPulse;
  ${BREATH_GLSL.replaceAll('marsBreath', 'breathOf')}
  /** The planet's breath, lag seconds later. */
  float floorBreath(float lag){ return breathOf(uPulse, lag); }
  /** A blow runs out through the floor as a ring of light, and dies as it goes. */
  float struck(vec2 p){
    float s = 0.0;
    for (int i = 0; i < ${HITS}; i++) {
      vec4 h = uHits[i]; float d = length(p - h.xy) - h.z * 13.0;
      s += h.w * (exp(-d * d * 1.6) + 0.35 * exp(-max(-d, 0.0) * 0.55) * step(d, 0.0)) * exp(-h.z * 2.1);
    }
    return s;
  }
  float stroke(float d, float w, float px){ return smoothstep(w + px, w - px * 0.5, abs(d)); }`;

/** Seen low along a floor, no lamp may flare up brighter than the blades: every shine is held down. */
const SOFT_SHINE = `#include <lights_fragment_end>
  reflectedLight.directSpecular /= 1.0 + reflectedLight.directSpecular / vec3(0.17, 0.095, 0.045);
  reflectedLight.indirectSpecular /= 1.0 + reflectedLight.indirectSpecular / vec3(0.13, 0.085, 0.05);`;
/** The game's copper for a deck you look along: the same, with its shine held down. */
export function deckSkin() {
  const mat = copperSkin();
  const [paint, key] = [mat.onBeforeCompile, mat.customProgramCacheKey()];
  mat.onBeforeCompile = (s, r) => {
    paint.call(mat, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', SOFT_SHINE);
  };
  mat.customProgramCacheKey = () => `${key}-deck`;
  return mat;
}

/**
 * A floor's stuff. `look` paints it: it reads vF, r (from the middle), a (the angle) and px (how big
 * a pixel is there), and sets diffuseColor.rgb, fRough, fMetal, fHigh (a height, m) and fGlow.
 */
export function floorSkin(
  id: string,
  state: FloorState & Record<string, THREE.IUniform>,
  look: string,
  pars = '',
) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, state);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vF;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = position.xz;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec2 vF; float fRough; float fMetal; float fHigh; vec3 fGlow;
        ${NOISE}${FLOOR_GLSL}${pars}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        fRough = 0.9; fMetal = 0.0; fHigh = 0.0; fGlow = vec3(0.0);
        { float r = length(vF); float a = atan(vF.y, vF.x); float px = max(length(dFdx(vF)), length(dFdy(vF))) * 0.7;
        ${look}
        // Small shapes go flat before they would shimmer.
        fHigh *= smoothstep(0.035, 0.008, px); }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = fRough;',
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = fMetal;',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, fHigh);',
      )
      .replace('#include <lights_fragment_end>', SOFT_SHINE)
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += fGlow;',
      );
  };
  mat.customProgramCacheKey = () => `duel-floor-${id}`;
  return mat;
}

/** The room light the fighters' metal shows is not out here: the land has the place's own
 * light and the blades. */
export function atNight(mat: THREE.MeshStandardMaterial) {
  const [paint, key] = [mat.onBeforeCompile, mat.customProgramCacheKey()];
  mat.onBeforeCompile = (s, r) => {
    paint.call(mat, s, r);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_fragment_maps>',
      `#include <lights_fragment_maps>
      irradiance *= 0.28; iblIrradiance *= 0.0; radiance *= 0.0;`,
    );
  };
  mat.customProgramCacheKey = () => `${key}-night`;
  return mat;
}

export function floorMesh(mat: THREE.Material, r = FLOOR_R + 0.6): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 96).rotateX(-HALF), mat);
  m.receiveShadow = true;
  m.name = 'floor';
  return m;
}

/* ── Works ─────────────────────────────────────────────────── */

export interface Smithy {
  sun: THREE.Vector3;
  metal: THREE.Material;
  shades?: Shade[];
  /** Puts the glass and the lights in the arena's own air. */
  dress?: (m: THREE.Material) => void;
}
/** Builds something in a forge and gives it back at a fighter's size. */
export function forged(
  build: (f: Forge) => void,
  { sun, metal, shades = [], dress }: Smithy,
  lamps: Spill[] = [],
): { group: THREE.Group; spills: Spill[] } {
  const f = new Forge();
  build(f);
  const group = shrunk(f.finish(sun, shades, [...f.spills, ...lamps], metal));
  group.traverse((o) => {
    if (o instanceof THREE.Mesh) dress?.(o.material as THREE.Material);
  });
  return { group, spills: f.spills };
}
export { bakeLight, copperSkin };

/* ── The air ───────────────────────────────────────────────── */

/** Specks of dust hanging in the light, `n` of them within `r` of the middle and `high` up. */
export function specks(
  n: number,
  { r = 24, high = 14, size = 0.035, colour = '#ffc887', rise = 0.12, glow = 0.5 } = {},
): THREE.Points {
  const at = new Float32Array(n * 3);
  const seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = i * 2.399963;
    const d = r * Math.sqrt((i + 0.5) / n);
    seed[i] = (i * 0.618034) % 1;
    at.set([Math.cos(a) * d, ((i * 0.7548777) % 1) * high, Math.sin(a) * d], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uT: PULSE, uC: { value: new THREE.Color(colour).multiplyScalar(glow) } },
      vertexShader: `attribute float aSeed; uniform float uT; ${TALL} varying float vA;
        void main(){ vec3 p = position; float k = aSeed * 40.0;
          p.y = mod(p.y + uT * ${rise.toFixed(3)} * (0.5 + aSeed), ${high.toFixed(1)});
          p.xz += 0.7 * sin(vec2(uT * 0.21 + k, uT * 0.17 + k * 1.7));
          vA = smoothstep(0.0, 1.5, p.y) * smoothstep(${high.toFixed(1)}, ${(high * 0.7).toFixed(1)}, p.y) * (0.4 + 0.6 * sin(uT * (0.6 + aSeed) + k) * sin(k));
          vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v;
          gl_PointSize = clamp(${size.toFixed(3)} * (0.6 + aSeed) * projectionMatrix[1][1] * 0.5 / max(-v.z, 0.5), 0.0, 0.0083) * uTall; }`,
      fragmentShader: `uniform vec3 uC; varying float vA;
        void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uC * max(vA, 0.0) * smoothstep(1.0, 0.1, d), 1.0); }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 7;
  return trueSize(m);
}

/** A shaft of light from `from` to `to`, `r0` wide where it comes in and `r1` where it lands. */
export function shaftOfLight(
  from: THREE.Vector3,
  to: THREE.Vector3,
  r0: number,
  r1: number,
  colour: THREE.ColorRepresentation,
  strength = 0.2,
): THREE.Mesh {
  const l = from.distanceTo(to);
  const g = new THREE.CylinderGeometry(r0, r1, l, 40, 1, true);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uT: PULSE, uC: { value: new THREE.Color(colour).multiplyScalar(strength) } },
      vertexShader: `varying vec2 vU; varying vec3 vN; varying vec3 vE;
        void main(){ vU = uv; vec4 v = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vE = -v.xyz; gl_Position = projectionMatrix * v; }`,
      fragmentShader: `uniform vec3 uC; uniform float uT; varying vec2 vU; varying vec3 vN; varying vec3 vE; ${NOISE}
        void main(){ float e = abs(dot(normalize(vN), normalize(vE)));
          float comb = 0.55 + 0.75 * cNoise(vec3(cos(vU.x * 6.2832) * 5.0, sin(vU.x * 6.2832) * 5.0, uT * 0.05));
          float a = e * e * comb * smoothstep(0.0, 0.25, vU.y) * (0.35 + 0.65 * vU.y);
          gl_FragColor = vec4(uC * a, 1.0); }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    }),
  );
  m.position.copy(from).add(to).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), from.clone().sub(to).normalize());
  m.renderOrder = 7;
  return m;
}

/** Frees everything under a group, each thing once. */
export function freeAll(g: THREE.Object3D) {
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
    o.geometry.dispose();
    for (const m of [o.material].flat()) m.dispose();
  });
}
/** The usual rise and fall of a thing the Force moves: 0 before, 1 while it holds, 0 after. */
export const heldFor = (age: number, wind: number, land: number, over: number) =>
  age < 0 || age > over
    ? 0
    : THREE.MathUtils.smoothstep(age, 0, wind) * (1 - THREE.MathUtils.smoothstep(age, land, over));
