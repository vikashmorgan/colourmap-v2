/**
 * The paint on the ships (lib/art/space-paint.ts). A colour is a hull like the Garage's; weather
 * works on any hull's material: sun-faded patches, stains drawn back by the flight, soot by the
 * engines and paint flaked to the metal. Your Damaged finish is the first half of it; damage goes on
 * from there on every ship, with more flaking and burnt patches the weaker it gets. The Worn finish
 * between is whole metal with a cast, hand-beaten surface, and the neon draws thin lines of light
 * across the hull. It is computed
 * from where each point sits on the ship, so it runs on from one part to the next, on any model,
 * and costs nothing on a clean, whole ship.
 */

import * as THREE from 'three';
import { HULL_MATERIAL } from '@/components/drive/vehicles';
import { type Hull, hullById } from '@/lib/art/drive-design';
import {
  SHIP_NEONS,
  type ShipColour,
  type ShipGlass,
  type ShipLines,
  type ShipLook,
  type ShipWear,
  shipColour,
} from '@/lib/art/space-paint';

/** Bare metal under flaked paint, and the brown tarnish that eats into chrome. */
const BARE = '#8f8272';
const TARNISH = '#6b4128';
/** The big ships' copper is rubbed bright where its plates are scarred: never grey. */
const BRIGHT = '#c08a5a';

/** The bare metals that are not in the Garage. */
const METALS: Partial<Record<ShipColour, Pick<Hull, 'metalness' | 'roughness' | 'clearcoat'>>> = {
  bronze: { metalness: 1, roughness: 0.3, clearcoat: 0 },
  pyrite: { metalness: 1, roughness: 0.22, clearcoat: 0 },
};

/** A ship colour as a hull: the Garage's own metals, two more, and satin metallic paint. */
export function shipHull(id: ShipColour): Hull {
  if (id === 'chrome' || id === 'oldChrome' || id === 'gold') return hullById(id);
  return {
    ...hullById('paint'),
    colour: shipColour(id).hex,
    metalness: 0.55,
    roughness: 0.3,
    clearcoat: 0.6,
    ...METALS[id],
  };
}

/** Where there is no neon, the lamps are off: dark glass. */
const UNLIT = '#16110d';

/** The neon's colour, bright past white; undefined leaves it the fire's own. */
export function neonColour(look: Pick<ShipLook, 'neon' | 'lines'>): THREE.Color | undefined {
  if (look.lines === 'none') return new THREE.Color(UNLIT);
  const hex = SHIP_NEONS.find((n) => n.id === look.neon)?.hex;
  return hex ? new THREE.Color(hex).multiplyScalar(1.6) : undefined;
}

/** The lines the hull's shader draws; the edges are tubes of light on the frames themselves. */
const LINES: Record<ShipLines, number> = { none: 0, edges: 0, stripes: 1, flow: 2, chevrons: 3 };

/** The black windows: glossy like the saucer's dome, nothing to see inside. */
function blackGlass(env: THREE.Texture | null) {
  return new THREE.MeshPhysicalMaterial({
    color: 0x08080a,
    metalness: 0,
    roughness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMap: env,
    envMapIntensity: 0.8,
  });
}

/** Puts a ship's windows in black glass or in its own hull metal. The saucer's dome is black glass
 * already. Done before weather(), so metal windows wear with the hull. */
export function glazeShip(ship: THREE.Object3D, glass: ShipGlass, env: THREE.Texture | null) {
  if (glass === 'none' || glass === 'open') return;
  const canopies: THREE.Mesh[] = [];
  let hull: THREE.Material | undefined;
  ship.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (o.userData.canopy) canopies.push(o);
    else if (o.material.name === HULL_MATERIAL) hull ??= o.material;
  });
  if (glass === 'black' && canopies.every((c) => c.userData.canopy === 'dark')) return;
  const next = glass === 'metal' ? hull : blackGlass(env);
  if (!next) return;
  for (const c of canopies) {
    const old = c.material as THREE.Material;
    if (old !== next && old.name !== HULL_MATERIAL) old.dispose();
    c.material = next;
  }
}

const NOISE = `
varying vec3 vWearAt;
uniform vec3 uWearUnder;
uniform vec2 uWearSpan;
uniform vec2 uWear;
uniform float uCast;
uniform float uTrio;
uniform vec3 uNeon;
uniform float uLines;
float castHeight;
float castShow;
float wearHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float wearNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(wearHash(i), wearHash(i + vec3(1, 0, 0)), f.x),
        mix(wearHash(i + vec3(0, 1, 0)), wearHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(wearHash(i + vec3(0, 0, 1)), wearHash(i + vec3(1, 0, 1)), f.x),
        mix(wearHash(i + vec3(0, 1, 1)), wearHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float castDents(vec3 p) {
  return wearNoise((p + 20.0) * 4.5) * 0.75 + wearNoise((p + 20.0) * 9.5) * 0.25;
}`;

// uWear.x is the damaged finish, uWear.y the damage, each 0..1.
const WEAR_COLOUR = `
float wearAll = max(uWear.x, uWear.y);
float wearRough = 0.0;
float wearBare = 0.0;
float wearBurn = 0.0;
if (wearAll > 0.0) {
  vec3 wearP = vWearAt + 20.0;
  float wearNose = smoothstep(uWearSpan.x, uWearSpan.y, vWearAt.z);
  float wearPatch = wearNoise(wearP * 0.9) * 0.65 + wearNoise(wearP * 2.3) * 0.35;
  float wearStain = wearNoise(wearP * vec3(5.0, 5.0, 0.7));
  float wearGrain = wearNoise(wearP * 3.6) * 0.6 + wearNoise(wearP * 9.0) * 0.4;
  float wearFlake = wearGrain * 0.72 + wearPatch * 0.28 + smoothstep(0.55, 1.0, wearNose) * 0.09;
  float wearSoft = max(fwidth(wearFlake), 0.012);
  float wearEdge = min(mix(1.0, 0.69, uWear.x), mix(0.82, 0.58, uWear.y));
  wearBare = smoothstep(wearEdge - wearSoft, wearEdge + wearSoft, wearFlake);
  float wearLip = smoothstep(wearEdge - 0.05 - wearSoft, wearEdge, wearFlake) * (1.0 - wearBare);
  float wearScorch = wearNoise(wearP * 0.75 + 9.0) * 0.8 + wearGrain * 0.2;
  float wearHeat = mix(0.85, 0.36, uWear.y);
  wearBurn = smoothstep(wearHeat, wearHeat + 0.2, wearScorch) * smoothstep(0.0, 0.2, uWear.y);
  vec3 wearPaint = diffuseColor.rgb;
  float wearGrey = dot(wearPaint, vec3(0.3, 0.59, 0.11));
  wearPaint = mix(wearPaint, mix(vec3(wearGrey), vec3(0.62, 0.47, 0.31), 0.45), 0.3 * wearPatch);
  wearPaint *= mix(1.08, 0.5, smoothstep(0.35, 0.85, wearStain));
  wearPaint *= mix(0.5, 1.0, smoothstep(0.0, 0.4, wearNose + (wearPatch - 0.5) * 0.3));
  wearPaint = mix(diffuseColor.rgb, wearPaint, wearAll);
  wearPaint *= 1.0 - 0.45 * wearLip;
  diffuseColor.rgb = mix(wearPaint, uWearUnder * (0.75 + 0.5 * wearGrain), wearBare);
  diffuseColor.rgb *= 1.0 - 0.85 * wearBurn;
  wearRough = 0.3 * (wearPatch - 0.4) + 0.15 * wearLip;
}
`;

// The worn finish: whole metal, cast and beaten by hand. Broad warm shades where years of hands and
// dust have been, a soft hammered surface (CAST_BUMP), and no scratch, flake or stain.
const CAST_COLOUR = `
castHeight = 0.0;
castShow = 0.0;
float castTone = 0.5;
if (uCast > 0.0) {
  vec3 castP = vWearAt + 20.0;
  castTone = wearNoise(castP * 1.1) * 0.6 + wearNoise(castP * 2.7) * 0.4;
  castHeight = castDents(vWearAt);
  // Smooth again from far off, where the dimples would only shimmer.
  castShow = uCast * (1.0 - smoothstep(0.03, 0.12, length(fwidth(vWearAt))));
  vec3 castDark = diffuseColor.rgb * vec3(0.6, 0.47, 0.36);
  diffuseColor.rgb = mix(diffuseColor.rgb, castDark, uCast * 0.75 * smoothstep(0.62, 0.3, castTone));
  diffuseColor.rgb *= 1.0 - 0.3 * castShow * smoothstep(0.5, 0.2, castHeight);
}
`;

// Tilts the surface by the slope of the beaten metal (three's bump map, from noise).
const CAST_BUMP = `
if (castShow > 0.0) {
  vec3 castX = dFdx(-vViewPosition);
  vec3 castY = dFdy(-vViewPosition);
  vec3 castA = cross(castY, normal);
  vec3 castB = cross(normal, castX);
  float castDet = dot(castX, castA) * faceDirection;
  // The slope from the noise a pixel over, not from its own steps, which would show as squares.
  float castK = 0.06 * castShow;
  float castU = (castDents(vWearAt + dFdx(vWearAt)) - castHeight) * castK;
  float castV = (castDents(vWearAt + dFdy(vWearAt)) - castHeight) * castK;
  vec3 castG = sign(castDet) * (castU * castA + castV * castB);
  normal = normalize(abs(castDet) * normal - castG);
}
`;

// Thin lines of light laid over the whole ship from where each point sits on it, so they run on from
// the wing to the hull to the fins: across it, along it, or in arrows.
const NEON_LINES = `
if (uLines > 0.5) {
  float neonAt = uLines < 1.5 ? vWearAt.z / 1.4
    : uLines < 2.5 ? (abs(vWearAt.x) - 0.12) / 0.8
    : (vWearAt.z + abs(vWearAt.x) * 0.9) / 1.6;
  float neonGap = uLines < 1.5 ? 1.4 : uLines < 2.5 ? 0.8 : 1.6;
  float neonOff = abs(fract(neonAt) - 0.5) * neonGap;
  float neonPx = max(fwidth(neonAt) * neonGap, 0.0001);
  // None where a face runs along the line (a fin's flank would light up whole).
  float neonFace = smoothstep(0.12, 0.3, neonPx / max(length(fwidth(vWearAt)), 0.0001));
  float neonW = 0.022;
  float neonLine = 1.0 - smoothstep(neonW, neonW + max(neonPx, 0.012), neonOff);
  // Thinner than a pixel, it dims instead of shimmering.
  neonLine *= clamp(neonW * 4.0 / neonPx, 0.0, 1.0);
  float neonGlow = 0.16 * exp(-neonOff * 16.0);
  totalEmissiveRadiance += uNeon * (neonLine + neonGlow) * neonFace * (1.0 - wearBurn);
}
`;

// Three metals on one ship, from where each point sits: a chrome nose, a copper collar behind it and
// copper wing tips with a chrome line, and sand paint for the rest.
const TRIO_COLOUR = `
vec2 trioMetal = vec2(-1.0);
if (uTrio > 0.0) {
  float trioNose = (vWearAt.z - uWearSpan.x) / max(uWearSpan.y - uWearSpan.x, 0.001);
  float trioOut = abs(vWearAt.x) / uTrio;
  float trioSoftN = max(fwidth(trioNose), 0.0015);
  float trioSoftO = max(fwidth(trioOut), 0.0015);
  float trioChrome = smoothstep(0.7 - trioSoftN, 0.7 + trioSoftN, trioNose);
  trioChrome = max(trioChrome, smoothstep(0.69 - trioSoftO, 0.69 + trioSoftO, trioOut));
  float trioCopper = smoothstep(0.62 - trioSoftN, 0.62 + trioSoftN, trioNose)
    * (1.0 - smoothstep(0.7 - trioSoftN, 0.7 + trioSoftN, trioNose));
  trioCopper = max(trioCopper, smoothstep(0.73 - trioSoftO, 0.73 + trioSoftO, trioOut));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.79, 0.77), trioChrome);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.29, 0.13), trioCopper);
  float trioBare = max(trioChrome, trioCopper);
  trioMetal = mix(vec2(-1.0), vec2(1.0, mix(0.09, 0.24, trioCopper)), step(0.5, trioBare));
}
`;

const WEAR_ROUGHNESS = `
if (trioMetal.x > 0.0) roughnessFactor = trioMetal.y;
roughnessFactor = mix(roughnessFactor, clamp(max(roughnessFactor, 0.2) + 0.32 * (0.75 - castTone), 0.12, 0.7), uCast);
roughnessFactor = mix(roughnessFactor, clamp(max(roughnessFactor, uWearMetal.x) + wearRough, 0.08, 1.0), wearAll);
roughnessFactor = mix(roughnessFactor, uWearMetal.y, wearBare);
roughnessFactor = mix(roughnessFactor, 0.9, wearBurn);
`;

/** How a hull stands now: x the damaged finish, y the damage, 0..1. */
type Wear = { value: THREE.Vector2 };

/** What stays the same on a hull: its cast surface and its neon. */
interface Skin {
  cast: boolean;
  neon: THREE.Color;
  lines: ShipLines;
  /** How far out its wings reach, when it wears sand, chrome and copper; 0 in one colour. */
  trio: { value: number };
}

/** Lets one hull material weather. */
function wearMaterial(
  m: THREE.MeshStandardMaterial,
  wear: Wear,
  span: THREE.Vector2,
  { cast, neon, lines, trio }: Skin,
) {
  // Bare chrome and other mirror metal has no paint to flake: it tarnishes brown.
  const mirror = m.metalness > 0.95;
  const uniforms = {
    uWear: wear,
    uCast: { value: cast ? 1 : 0 },
    uTrio: trio,
    uNeon: { value: neon },
    uLines: { value: LINES[lines] },
    uWearSpan: { value: span },
    uWearUnder: { value: new THREE.Color(m.userData.hull ? BRIGHT : mirror ? TARNISH : BARE) },
    // The weathered roughness, and the roughness and metalness of what shows underneath.
    uWearMetal: {
      value: mirror ? new THREE.Vector3(0.2, 0.7, 0.45) : new THREE.Vector3(0.5, 0.38, 0.9),
    },
  };
  m.userData.wear = wear;
  m.userData.skin = { cast, neon, lines, trio };
  // A hull with a skin of its own (hull-skin.ts) keeps it: the wear is laid over its plates.
  const own = m.userData.hull ? { skin: m.onBeforeCompile, key: m.customProgramCacheKey() } : null;
  m.onBeforeCompile = (s, renderer) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 wearAt;\nvarying vec3 vWearAt;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWearAt = wearAt;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\nuniform vec3 uWearMetal;`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\n${TRIO_COLOUR}\n${CAST_COLOUR}\n${WEAR_COLOUR}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>\n${WEAR_ROUGHNESS}`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
if (trioMetal.x > 0.0) metalnessFactor = trioMetal.x;
metalnessFactor = mix(metalnessFactor, uWearMetal.z, wearBare) * (1.0 - 0.6 * wearBurn);`,
      )
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${CAST_BUMP}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${NEON_LINES}`)
      // Weather takes the gloss off, and the cast metal has little.
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat *= (1.0 - wearAll) * (1.0 - 0.8 * uCast);
#endif`,
      );
    // Written in after the wear, so it runs before it.
    own?.skin.call(m, s, renderer);
  };
  m.customProgramCacheKey = () => `ship-wear${own ? `-${own.key}` : ''}`;
  m.needsUpdate = true;
}

/**
 * Lets every hull panel of a finished ship weather, `scale` making the marks larger on the big
 * ships (below 1). Its glass, engines and lights stay as they are. Returns how to set its damage,
 * 0 whole to 1 about to go.
 */
export function weather(
  ship: THREE.Object3D,
  {
    finish = 'clean',
    scale = 1,
    neon = new THREE.Color(0),
    lines = 'edges',
    colour,
  }: {
    finish?: ShipWear;
    scale?: number;
    neon?: THREE.Color;
    lines?: ShipLines;
    colour?: ShipColour;
  } = {},
): (damage: number) => void {
  ship.updateMatrixWorld(true);
  const toShip = new THREE.Matrix4().makeScale(scale, scale, scale);
  toShip.multiply(new THREE.Matrix4().copy(ship.matrixWorld).invert());
  const at = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const span = new THREE.Vector2(Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY);
  const wear: Wear = { value: new THREE.Vector2(finish === 'damaged' ? 1 : 0, 0) };
  const trio = { value: 0 };
  const done = new Set<THREE.Material>();
  ship.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshStandardMaterial)) return;
    if (o.material.name !== HULL_MATERIAL) return;
    at.multiplyMatrices(toShip, o.matrixWorld);
    const pos = o.geometry.attributes.position;
    const out = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i)
        .applyMatrix4(at)
        .toArray(out, i * 3);
      span.x = Math.min(span.x, p.z);
      span.y = Math.max(span.y, p.z);
      if (colour === 'trio') trio.value = Math.max(trio.value, Math.abs(p.x));
    }
    o.geometry.setAttribute('wearAt', new THREE.BufferAttribute(out, 3));
    if (done.has(o.material)) return;
    done.add(o.material);
    wearMaterial(o.material, wear, span, {
      cast: finish === 'worn',
      neon,
      lines,
      trio,
    });
  });
  return (damage) => {
    wear.value.y = Math.max(0, Math.min(1, damage));
  };
}
