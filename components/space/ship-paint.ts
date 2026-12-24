/**
 * Your ship's paint on the model (lib/art/space-paint.ts). A colour is a hull like the Garage's; the
 * worn finish works on that hull's material: sun-faded patches, stains drawn back by the flight,
 * soot by the engines and paint flaked to the metal, thickest at the nose. It is computed from
 * where each point sits on the ship, so it runs on from one part to the next, on any model.
 */

import * as THREE from 'three';
import { HULL_MATERIAL } from '@/components/drive/vehicles';
import { type Hull, hullById } from '@/lib/art/drive-design';
import { type ShipColour, type ShipLook, shipColour } from '@/lib/art/space-paint';

/** Bare metal under flaked paint, and the brown tarnish that eats into chrome. */
const BARE = '#8f8272';
const TARNISH = '#6b4128';

/** A ship colour as a hull: chrome stays the mirror it was, the rest is satin metallic paint. */
export function shipHull(id: ShipColour): Hull {
  if (id === 'chrome') return hullById('chrome');
  return {
    ...hullById('paint'),
    colour: shipColour(id).hex,
    metalness: 0.55,
    roughness: 0.3,
    clearcoat: 0.6,
  };
}

const NOISE = `
varying vec3 vWearAt;
uniform vec3 uWearUnder;
uniform vec2 uWearSpan;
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
}`;

const WEAR_COLOUR = `
vec3 wearP = vWearAt + 20.0;
float wearNose = smoothstep(uWearSpan.x, uWearSpan.y, vWearAt.z);
float wearPatch = wearNoise(wearP * 0.9) * 0.65 + wearNoise(wearP * 2.3) * 0.35;
float wearStain = wearNoise(wearP * vec3(5.0, 5.0, 0.7));
float wearGrain = wearNoise(wearP * 3.6) * 0.6 + wearNoise(wearP * 9.0) * 0.4;
float wearFlake = wearGrain * 0.72 + wearPatch * 0.28 + smoothstep(0.55, 1.0, wearNose) * 0.09;
float wearSoft = max(fwidth(wearFlake), 0.012);
float wearBare = smoothstep(0.69 - wearSoft, 0.69 + wearSoft, wearFlake);
float wearLip = smoothstep(0.64 - wearSoft, 0.69, wearFlake) * (1.0 - wearBare);
vec3 wearPaint = diffuseColor.rgb;
float wearGrey = dot(wearPaint, vec3(0.3, 0.59, 0.11));
wearPaint = mix(wearPaint, mix(vec3(wearGrey), vec3(0.62, 0.47, 0.31), 0.45), 0.3 * wearPatch);
wearPaint *= mix(1.08, 0.5, smoothstep(0.35, 0.85, wearStain));
wearPaint *= mix(0.5, 1.0, smoothstep(0.0, 0.4, wearNose + (wearPatch - 0.5) * 0.3));
wearPaint *= 1.0 - 0.45 * wearLip;
diffuseColor.rgb = mix(wearPaint, uWearUnder * (0.75 + 0.5 * wearGrain), wearBare);
`;

/** Lays the worn finish over one hull material. */
function wearMaterial(m: THREE.MeshPhysicalMaterial, chrome: boolean, span: THREE.Vector2) {
  const under = { value: new THREE.Color(chrome ? TARNISH : BARE) };
  // Weather has taken the gloss: no clear coat left (one lobe less to draw, too).
  m.clearcoat = 0;
  m.roughness = chrome ? 0.2 : 0.5;
  m.userData.worn = true;
  m.onBeforeCompile = (s) => {
    s.uniforms.uWearUnder = under;
    s.uniforms.uWearSpan = { value: span };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 wearAt;\nvarying vec3 vWearAt;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWearAt = wearAt;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${WEAR_COLOUR}`)
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor + 0.3 * (wearPatch - 0.4) + 0.15 * wearLip, 0.08, 1.0);
roughnessFactor = mix(roughnessFactor, ${chrome ? '0.7' : '0.38'}, wearBare);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
metalnessFactor = mix(metalnessFactor, ${chrome ? '0.45' : '0.9'}, wearBare);`,
      );
  };
  m.customProgramCacheKey = () => `ship-wear-${chrome}`;
  m.needsUpdate = true;
}

/** Wears down every hull panel of a finished ship. Its glass, engines and lights stay as they are. */
export function wearShip(ship: THREE.Object3D, look: ShipLook) {
  if (look.wear !== 'worn') return;
  ship.updateMatrixWorld(true);
  const toShip = new THREE.Matrix4().copy(ship.matrixWorld).invert();
  const at = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const span = new THREE.Vector2(Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY);
  const done = new Set<THREE.Material>();
  ship.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshPhysicalMaterial)) return;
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
    }
    o.geometry.setAttribute('wearAt', new THREE.BufferAttribute(out, 3));
    if (done.has(o.material)) return;
    done.add(o.material);
    wearMaterial(o.material, look.colour === 'chrome', span);
  });
}
