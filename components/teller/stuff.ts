/** What the fortune teller is made of: her few materials, and how finely she is drawn. */

import * as THREE from 'three';
import { clothes } from './cloth';
import { inTent } from './light';

export interface Stuff {
  fine: boolean;
  /** How big a cell of a skin is here, from its size on a computer (m). */
  cell(h: number, coarse?: number): number;
  skin: THREE.Material;
  eye: THREE.Material;
  lash: THREE.Material;
  hair: THREE.Material;
  cloth: THREE.Material;
  /** Old gold and copper, coloured corner by corner. */
  metal: THREE.Material;
}

/** Where the shawl hangs from. */
export const NECK = new THREE.Vector3(0, 1.075, -0.015);

export function stuff(env: THREE.Texture | null, fine: boolean): Stuff {
  return {
    fine,
    cell: (h, coarse = 1.7) => (fine ? h : h * coarse),
    skin: inTent(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.55,
        envMap: env,
        side: THREE.DoubleSide,
      }),
      { key: 'skin', soft: 0.38, gloss: [0.09, 18] },
    ),
    eye: inTent(
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, envMap: env }),
      { key: 'eye', soft: 0.3, gloss: [3, 260] },
    ),
    lash: inTent(
      new THREE.MeshStandardMaterial({ color: '#0d0806', roughness: 0.8, side: THREE.DoubleSide }),
      { key: 'lash' },
    ),
    hair: inTent(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.6,
        side: THREE.DoubleSide,
      }),
      { key: 'hair', soft: 0.3, through: 0.15, gloss: [0.22, 26] },
    ),
    cloth: clothes(NECK),
    metal: inTent(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        metalness: 0.95,
        roughness: 0.34,
        envMap: env,
      }),
      { key: 'metal', metal: true, gloss: [2.2, 40] },
    ),
  };
}
