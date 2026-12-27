/** Round eyes of the canyon's people (docs/specs/drive-canyon-crew.md): the glass, and its rim. */

import * as THREE from 'three';
import { mesh } from '@/components/pirates/paint';
import { type Site, turned } from '@/components/robots/kit';

const coat = (env: THREE.Texture | null) => ({
  roughness: 0.06,
  clearcoat: 1,
  clearcoatRoughness: 0.03,
  envMap: env,
  side: THREE.DoubleSide,
});

/** Warm glass, lit from behind. */
export const amber = (env: THREE.Texture | null) =>
  new THREE.MeshPhysicalMaterial({
    ...coat(env),
    color: '#b8590c',
    emissive: '#d9690a',
    emissiveIntensity: 0.6,
    metalness: 0.3,
    envMapIntensity: 1.6,
  });

/** Not glass at all: polished copper. */
export const copper = (env: THREE.Texture | null) =>
  new THREE.MeshPhysicalMaterial({
    ...coat(env),
    color: '#f0925a',
    emissive: '#7a3412',
    emissiveIntensity: 0.45,
    metalness: 1,
    roughness: 0.16,
    envMapIntensity: 2.6,
  });

/** A round glass of radius `r` in a rim, looking along the +z of `g`. */
export function port(s: Site, g: THREE.Object3D, r: number, glass: THREE.Material) {
  const { p, t } = s;
  turned(
    s,
    g,
    [
      [r * 1.16, -r * 0.7],
      [r * 1.2, r * 0.34],
      [r * 1.1, r * 0.46],
      [r * 0.98, r * 0.42],
      [r * 0.96, r * 0.2],
    ],
    p.worn(t.trim),
    56,
  );
  const eye = mesh(
    new THREE.SphereGeometry(r * 1.3, p.n(40), p.n(16), 0, Math.PI * 2, 0, 0.86),
    glass,
    g,
  );
  eye.rotation.x = Math.PI / 2;
  eye.position.z = r * 0.3 - r * 0.86;
}
