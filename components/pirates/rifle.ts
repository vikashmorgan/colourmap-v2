/** The shipyard's long ray rifle (docs/specs/drive-pirates.md), along +y, its origin at the grip. */

import * as THREE from 'three';
import { mesh, type Paint } from './paint';

/** From the grip down to its butt, and up to its mouth (m). */
export const RIFLE = { butt: 0.42, mouth: 1.06 };

export function rayRifle(p: Paint): THREE.Group {
  const g = new THREE.Group();
  const steel = p.metal('#8d8078', 1, 0.3);
  const dark = p.metal('#1c1715', 0.6, 0.45);
  const tube = (r0: number, r1: number, y0: number, y1: number, mat: THREE.Material, x = 0) => {
    mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, 24), mat, g).position.set(x, (y0 + y1) / 2, 0);
  };
  tube(0.026, 0.024, -0.2, 0.1, dark);
  tube(0.034, 0.038, 0.1, 0.42, steel);
  tube(0.019, 0.019, 0.42, 0.98, dark);
  tube(0.034, 0.03, 0.98, RIFLE.mouth, steel);
  tube(0.03, 0.042, -RIFLE.butt, -0.2, steel);
  tube(0.013, 0.013, 0.14, 0.86, steel, 0.045);
  for (const y of [0.5, 0.58, 0.66, 0.74]) {
    const coil = mesh(new THREE.TorusGeometry(0.027, 0.005, 8, 28), p.glow('#ff8a2a', 2), g);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = y;
  }
  return g;
}
