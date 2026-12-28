/** What stands round Jack's lake (docs/specs/drive-jack-lake.md): palms, and a few quiet houses of the
 * rich on the far shore. No city. */

import * as THREE from 'three';
import { palmShape } from '@/components/space/oasis';
import { sandAt, shoreAt } from '@/lib/art/jack-lake';
import { hoop, Kit, place, ringOf, STUFF, type Stuff, TAU, tube } from './kit';

/** x, z, height, which way it leans, which shape. */
export function palmSpots(): [number, number, number, number, 0 | 1][] {
  const out: [number, number, number, number, 0 | 1][] = [];
  const lot = (i: number, k: number) => {
    const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453;
    return s - Math.floor(s);
  };
  for (let i = 0; i < 300 && out.length < 84; i++) {
    const a = lot(i, 1) * TAU;
    const d = 99 + lot(i, 2) ** 2 * 42;
    const [x, z] = [Math.cos(a) * d, -32 + Math.sin(a) * d];
    if (shoreAt(x, z) > -3) continue;
    // The way in stays open.
    if (z > 40 && Math.abs(x) < 24) continue;
    out.push([
      x,
      z,
      13 + 9 * lot(i, 3),
      Math.atan2(-(-32 - z), -x) + lot(i, 4),
      lot(i, 5) > 0.5 ? 1 : 0,
    ]);
  }
  return out;
}

export function palms(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const o = new THREE.Object3D();
  const spots = palmSpots();
  for (const shape of [0, 1] as const) {
    const mine = spots.filter((p) => p[4] === shape);
    const m = new THREE.InstancedMesh(
      palmShape(shape ? 0.36 : 0.12, 5 + shape * 8, false),
      mat,
      mine.length,
    );
    mine.forEach(([x, z, h, turn], i) => {
      o.position.set(x, sandAt(x, z) - 0.3, z);
      o.rotation.set(0, turn, 0);
      o.scale.setScalar(h);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.frustumCulled = false;
    g.add(m);
  }
  return g;
}

const WINDOW: Stuff = { colour: '#c86a22', metal: 0, rough: 1, glow: 0.9 };
/** The far houses: a flat dome over a band of lit windows. */
export function villas(skin: THREE.Material): THREE.Mesh {
  const k = new Kit();
  for (const [x, z, size] of [
    [-58, -116, 1.5],
    [-96, -78, 1.3],
    [34, -132, 1.7],
    [84, -98, 1.4],
    [-12, -140, 1.3],
  ]) {
    const at = place(x, sandAt(x, z) - 0.2, z, 0, size);
    const add = (geo: THREE.BufferGeometry, s: Stuff, y: number) =>
      k.add(geo, s, at.clone().multiply(place(0, y, 0)));
    add(tube(5.6, 6, 0.8, 32), STUFF.post, 1.2);
    add(tube(4.5, 4.5, 1.9, 32), WINDOW, 2.5);
    for (const m of ringOf(22, 4.55, 2.5))
      k.add(new THREE.BoxGeometry(0.35, 2, 0.3), STUFF.dark, at.clone().multiply(m));
    const dome = new THREE.SphereGeometry(5.6, 32, 10, 0, TAU, 0, Math.PI / 2).scale(1, 0.48, 1);
    add(dome, STUFF.roof, 3.4);
    add(hoop(5.6, 0.14, 40), STUFF.brass, 3.45);
  }
  const m = new THREE.Mesh(k.done(), skin);
  m.name = 'villas';
  return m;
}
