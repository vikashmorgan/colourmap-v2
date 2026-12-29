/**
 * The fur of the army's big coats (docs/specs/drive-army-coats.md). Asked 2026-12-29: "Add some
 * robo-communists with big fur jackets as well". Each kind of animal has its own colours and its own way
 * of lying, so none of them is taken for the pirate captain's dark one.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type Coat, furMaterial, furOn } from '@/components/dali/fur';
import { ease, noise } from '@/components/mothership/tailor';

const C = (c: string) => new THREE.Color(c);

interface Beast {
  /** From the root to the tip. */
  tones: [THREE.Color, THREE.Color, THREE.Color];
  /** What the darker patches lean to. */
  patch: THREE.Color;
  /** The hide between the roots. */
  hide: string;
  /** Curled like a sheep's, 0 to 1; else it lies down in locks. */
  curl: number;
  /** How far it stands off before it lies down. */
  lift: number;
  wide: number;
}
export const PELTS = {
  /** Red-brown, the ends burnt lighter by the sun. */
  bear: {
    tones: [C('#1a100a'), C('#4c3322'), C('#93704a')],
    patch: C('#33211a'),
    hide: '#26180f',
    curl: 0,
    lift: 0.5,
    wide: 0.004,
  },
  sheep: {
    tones: [C('#6d5a3f'), C('#b9a37c'), C('#d9c9a4')],
    patch: C('#94805c'),
    hide: '#8d7a5a',
    curl: 1,
    lift: 1.1,
    wide: 0.0046,
  },
  /** Grey, black at the root, with pale ends. */
  wolf: {
    tones: [C('#12100f'), C('#57524b'), C('#b3a996')],
    patch: C('#2a2623'),
    hide: '#26221f',
    curl: 0,
    lift: 0.62,
    wide: 0.0036,
  },
  /** The white bear of the poles, yellowed by the dust. */
  polar: {
    tones: [C('#7d7058'), C('#bdb092'), C('#ddd2b6')],
    patch: C('#a3946f'),
    hide: '#8b7e64',
    curl: 0,
    lift: 0.55,
    wide: 0.0042,
  },
  /** The dearest there is: nearly black, with a frost of silver on its ends. */
  sable: {
    tones: [C('#050404'), C('#120d0c'), C('#5e544c')],
    patch: C('#0a0706'),
    hide: '#120b08',
    curl: 0,
    lift: 0.6,
    wide: 0.0036,
  },
} satisfies Record<string, Beast>;
export type Pelt = keyof typeof PELTS;

/** A piece of fur: the skin it grows on, how many hairs, and how long each is. */
export interface Patch {
  skin: THREE.BufferGeometry;
  hairs: number;
  long: Coat['long'];
  /** How far it lies outward instead of down. */
  out?: number;
}

const DUST = C('#8a6a4a');

/** Grows the patches of one piece of clothing and hangs them on `on`, as one hide and one fur. */
export function growFur(
  on: THREE.Object3D,
  patches: Patch[],
  pelt: Pelt,
  env: THREE.Texture | null,
  { fine, hem }: { fine: boolean; hem?: number },
) {
  if (!patches.length) return;
  const beast: Beast = PELTS[pelt];
  const [root, mid, tip] = beast.tones;
  const c = C('#000');
  const tint: Coat['tint'] = (q, u, r) => {
    const patch = ease(noise(q.x * 9 + 3, q.y * 7, q.z * 9), -0.35, 0.5);
    c.copy(root)
      .lerp(mid, ease(u, 0.02, 0.45))
      .lerp(beast.patch, 0.55 * patch * ease(u, 0.1, 0.5))
      .lerp(tip, ease(u, 0.5, 1) * (0.35 + 0.5 * r) * (1 - 0.45 * patch));
    // The desert, on the hem.
    return hem ? c.lerp(DUST, 0.6 * ease(q.y, hem * 0.45, hem) * ease(u, 0.1, 0.7)) : c;
  };
  const hairs = patches.map(({ skin, hairs: count, long, out = 0.35 }, i) =>
    furOn(
      skin,
      {
        count,
        long,
        tint,
        lay: (p, n) => {
          const lean = (k: number) =>
            (0.5 + beast.curl) * noise(p.x * 16 + k, p.y * (9 + 14 * beast.curl) + k, p.z * 16);
          return new THREE.Vector3(
            n.x * out + lean(0),
            -1 + beast.curl * (0.7 + lean(7)),
            n.z * out + lean(5),
          );
        },
        wide: beast.wide,
        lift: beast.lift,
        seed: 5 + i * 7,
      },
      fine,
    ),
  );
  const hides = patches.map(({ skin }) => {
    // It lies under the roots, so none come out on the inside.
    const [at, n] = [skin.attributes.position, skin.attributes.normal];
    for (let i = 0; i < at.count; i++)
      at.setXYZ(
        i,
        at.getX(i) - n.getX(i) * 0.008,
        at.getY(i) - n.getY(i) * 0.008,
        at.getZ(i) - n.getZ(i) * 0.008,
      );
    for (const name of Object.keys(skin.attributes))
      if (name !== 'position' && name !== 'normal') skin.deleteAttribute(name);
    return skin;
  });
  const add = (list: THREE.BufferGeometry[], mat: THREE.Material, name: string) => {
    const m = new THREE.Mesh(mergeGeometries(list) as THREE.BufferGeometry, mat);
    for (const g of list) g.dispose();
    m.userData.part = `army ${name}`;
    m.castShadow = true;
    on.add(m);
  };
  add(
    hides,
    new THREE.MeshStandardMaterial({ color: beast.hide, roughness: 1, side: THREE.DoubleSide }),
    'hide',
  );
  add(hairs, furMaterial(env), 'fur');
}
