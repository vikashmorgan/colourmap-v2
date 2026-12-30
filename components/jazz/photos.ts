/** Old photographs on the walls (docs/specs/drive-jazz-bars.md): places and people of Mars, in black and
 * white or sepia. All of them are one picture, four by four; a frame shows one square of it. */

import * as THREE from 'three';
import { type Kit, place, type Stuff } from '@/components/lake/kit';
import { box, LOOKS } from './furniture';

export const PHOTOS = [
  'miners',
  'boiler',
  'mouth',
  'carts',
  'gallery',
  'wheel',
  'train',
  'ring',
  'scavengers',
  'chief',
  'captain',
  'fight',
  'family',
  'four',
  'clock',
  'saxophone',
] as const;
export type Photo = (typeof PHOTOS)[number];
export const PICTURE = '/bars/photos.webp';

export interface Hung {
  of: Photo;
  /** Along the wall and up it, how wide, and how far it has slipped round. */
  x: number;
  y: number;
  wide: number;
  tilt?: number;
  wood?: Stuff;
}

/** Hangs them on the wall `at` (its own +z looks into the room). Frames go to `k`; the pictures come back. */
export function hang(k: Kit, at: THREE.Matrix4, list: readonly Hung[]): THREE.BufferGeometry {
  const [p, uv, nn, idx]: [number[], number[], number[], number[]] = [[], [], [], []];
  const [v, n] = [new THREE.Vector3(), new THREE.Vector3(0, 0, 1).transformDirection(at)];
  list.forEach(({ of, x, y, wide, tilt = 0, wood = LOOKS.mahogany }, i) => {
    const high = wide * 0.75;
    const here = at.clone().multiply(new THREE.Matrix4().makeRotationZ(tilt).setPosition(x, y, 0));
    const edge = 0.02 + wide * 0.03;
    k.add(box(wide, high, 0.012), LOOKS.lacquer, here.clone().multiply(place(0, 0, 0.012)));
    for (const s of [-1, 1]) {
      k.add(
        box(wide + edge * 2, edge, 0.035),
        wood,
        here.clone().multiply(place(0, s * (high / 2 + edge / 2), 0.02)),
      );
      k.add(
        box(edge, high, 0.035),
        wood,
        here.clone().multiply(place(s * (wide / 2 + edge / 2), 0, 0.02)),
      );
    }
    const nr = PHOTOS.indexOf(of);
    const [c, r] = [nr % 4, Math.floor(nr / 4)];
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      v.set((a - 0.5) * wide, (b - 0.5) * high, 0.022).applyMatrix4(here);
      p.push(v.x, v.y, v.z);
      nn.push(n.x, n.y, n.z);
      uv.push((c + a) / 4, 1 - (r + 1 - b) / 4);
    }
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export function photoSkin(): THREE.MeshStandardMaterial {
  const map = new THREE.TextureLoader().load(PICTURE);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0 });
}
