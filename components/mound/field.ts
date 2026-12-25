/**
 * The mound field as you see it from far off, from a ship or from the foot of the great one
 * (docs/specs/drive-mounds.md): the mounds of lib/art/mound-hunt.ts at their real spot on Mars.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { later } from '@/components/space/slices';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MOUND_FIELD } from '@/lib/art/mound-hunt';
import { outside, type Vec3 } from '@/lib/art/mound-shape';
import { bakeEarth, outerEarth, sunOn } from './earth';
import { skin } from './nets';

/** Where each stands from the field's middle, how big, how far turned. The first is the one you enter. */
export const MOUNDS: { x: number; z: number; size: number; turn: number }[] = [
  { x: 0, z: 0, size: 1, turn: 1.1 },
  { x: -190, z: -60, size: 1.7, turn: 2.6 },
  { x: -120, z: 150, size: 0.8, turn: 4.4 },
  { x: 95, z: -165, size: 1.25, turn: 0.2 },
  { x: -60, z: -190, size: 0.7, turn: 5.3 },
  { x: 160, z: 95, size: 0.6, turn: 3.5 },
];

/** `whole`: with the great one too; at its own foot it is drawn finer instead. */
export function moundField(whole = true): THREE.Mesh {
  const up = new THREE.Vector3(0, 1, 0);
  const shape = skin(outside, [-46, -3, -92], [40, 68, -8], 2.4);
  const parts: THREE.BufferGeometry[] = [];
  const one = (m: (typeof MOUNDS)[number]) => {
    const sun = new THREE.Vector3(...MARS_LIGHT).applyAxisAngle(up, -m.turn);
    const g = shape.clone();
    bakeEarth(g, outside, 1, sunOn(outside, sun.toArray() as Vec3));
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(m.x, 0, m.z),
        new THREE.Quaternion().setFromAxisAngle(up, m.turn),
        new THREE.Vector3(m.size, m.size, m.size),
      ),
    );
    parts.push(g);
  };
  for (const m of MOUNDS.slice(whole ? 0 : 1)) later(() => one(m));
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), outerEarth());
  later(() => {
    mesh.geometry = mergeGeometries(parts);
    for (const g of [shape, ...parts]) g.dispose();
  });
  mesh.position.set(MOUND_FIELD.x, MOUND_FIELD.y, MOUND_FIELD.z);
  mesh.name = 'mounds';
  return mesh;
}
