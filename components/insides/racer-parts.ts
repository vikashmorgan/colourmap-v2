/**
 * What the works make (docs/specs/drive-communist-insides.md). Asked 2026-12-29: "the factory should be
 * for spaceship parts or for space racer parts, not for robot parts". They are the real parts of the hover
 * bikes, by their own builders, with a few pieces of a ship's hull made here.
 */

import * as THREE from 'three';
import { box, inAt, lathe } from '@/components/jazz/furniture';
import { hoop, Kit, type Stuff as KitStuff, place, skin, tube } from '@/components/lake/kit';
import { type Stuff, stuff, V } from '@/components/ride/bike-kit';
import { exhausts } from '@/components/ride/bikes/pipes';
import { prow } from '@/components/ride/bikes/prows';
import { reactor } from '@/components/ride/bikes/reactors';
import { rocket } from '@/components/ride/bikes/rockets';
import { type BikeCoat, OWN_COAT } from '@/lib/art/bikes';
import { PAINT, starPlate } from './room';

const { cream, iron, steel, brass, red, oxblood } = PAINT;

type Build = (m: Stuff) => void;
const COLOURS = [
  ['#b5381f', '#d9c79c'],
  ['#d8c08c', '#8a2f1c'],
  ['#4f7f74', '#d9b25a'],
  ['#d08a2c', '#5a1c12'],
] as const;

/** Its middle at 0, as wide as it says at its longest. */
function part(
  env: THREE.Texture | null,
  fine: boolean,
  colour: number,
  size: number,
  coat: Partial<BikeCoat>,
  build: Build,
): THREE.Group {
  const [paint, second] = COLOURS[colour % COLOURS.length];
  const m = stuff(
    env,
    fine,
    { paint, second, mark: '#b5381f', pad: '#5a2a1a', light: '#ff9a40' },
    { ...OWN_COAT, ...coat },
  );
  build(m);
  const all = new THREE.Box3().setFromObject(m.g);
  const [middle, long] = [all.getCenter(new THREE.Vector3()), all.getSize(new THREE.Vector3())];
  const out = new THREE.Group();
  out.add(m.g);
  m.g.position.sub(middle);
  out.scale.setScalar(size / Math.max(long.x, long.y, long.z));
  const whole = new THREE.Group();
  whole.add(out);
  return whole;
}

/** The size of a part laid down, to stand it on the belt. */
export const lowest = (o: THREE.Object3D) => -new THREE.Box3().setFromObject(o).min.y;

const engine: Build = (m) => {
  reactor(m, { at: V(0, 0, 0), r: 0.24, long: 0.8 });
};
const front =
  (kind: Parameters<typeof rocket>[1]): Build =>
  (m) => {
    rocket(m, kind, V(0, 0, 0), 1.4, 0.2);
  };
const pipes: Build = (m) => {
  exhausts(m, {
    from: V(0.16, 0.2, 0.3),
    end: V(0.3, 0.1, -0.9),
    foot: V(0.3, 0.3, -0.7),
    size: 1.3,
  });
};

export type Part = keyof ReturnType<typeof racerParts>;

export const racerParts = (env: THREE.Texture | null, fine = true) => ({
  giant: part(env, fine, 0, 1.0, { rear: 'giant' }, engine),
  triple: part(env, fine, 2, 1.05, { rear: 'triple' }, engine),
  winged: part(env, fine, 1, 1.15, { rear: 'wings' }, engine),
  drill: part(env, fine, 3, 1.5, {}, front('drill')),
  shark: part(env, fine, 0, 1.5, {}, front('shark')),
  vintage: part(env, fine, 1, 1.5, {}, front('vintage')),
  trumpets: part(env, fine, 3, 1.3, { pipes: 'trumpets' }, pipes),
  dragster: part(env, fine, 2, 1.3, { pipes: 'dragster' }, pipes),
  prow: part(env, fine, 2, 1.5, { prow: 'needle' }, (m) => {
    prow(m);
  }),
  fin: hull(env, fine, fin),
});

function hull(env: THREE.Texture | null, fine: boolean, build: (k: Kit) => void) {
  const k = new Kit(fine);
  build(k);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(k.done(), skin(env, fine)));
  return g;
}

/** A tail fin, as on every rocket of theirs, a star on both sides. */
function fin(k: Kit) {
  const s = new THREE.Shape();
  s.moveTo(-0.5, -0.7);
  s.lineTo(0.55, -0.85);
  s.quadraticCurveTo(0.35, 0.1, -0.2, 0.85);
  s.lineTo(-0.5, 0.75);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.05,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 3,
    curveSegments: 18,
  });
  k.add(g, oxblood, place(0, 0, -0.025));
  k.add(box(0.1, 1.5, 0.16), cream, place(-0.52, 0.02, 0));
  for (const z of [-1, 1])
    k.add(starPlate(0.2, 0.02), brass, place(-0.12, -0.25, z * 0.062, z < 0 ? Math.PI : 0));
}

/** The nose of a ship on its stand, four metres high, one side of it still open ribs. */
export function shipNose(k: Kit, at: THREE.Matrix4) {
  const add = (g: THREE.BufferGeometry, s: KitStuff, x = 0, y = 0, z = 0) =>
    k.add(g, s, at.clone().multiply(place(x, y, z)));
  const wide = (t: number) => 1.25 * Math.sqrt(1 - t ** 2.1);
  const [foot, high] = [0.75, 3.5];
  const rows = (from: number, to: number) =>
    Array.from({ length: 25 }, (_, i): [number, number] => {
      const t = from + ((to - from) * i) / 24;
      return [wide(t), foot + t * high];
    });
  const skinOf = (from: number, to: number, s: KitStuff) =>
    add(
      new THREE.LatheGeometry(
        rows(from, to).map(([r, y]) => new THREE.Vector2(r, y)),
        72,
      ),
      s,
    );
  skinOf(0.32, 0.72, cream);
  skinOf(0.72, 1, red);
  // Below, the ribs stand bare.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const line = [0, 0.11, 0.22, 0.34].map(
      (t) =>
        new THREE.Vector3(
          Math.sin(a) * wide(t) * 0.98,
          foot + t * high,
          Math.cos(a) * wide(t) * 0.98,
        ),
    );
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 8, 0.035, 8), brass);
  }
  for (const t of [0, 0.11, 0.22, 0.33, 0.52, 0.72])
    add(
      hoop(wide(t) + 0.012, t === 0.33 || t === 0.72 ? 0.05 : 0.03, 64),
      t < 0.3 ? brass : iron,
      0,
      foot + t * high,
    );
  add(
    lathe(
      [
        [0, 0],
        [0.09, 0.03],
        [0.03, 0.5],
        [0, 0.55],
      ],
      20,
    ),
    steel,
    0,
    foot + high - 0.03,
  );
  add(tube(0.35, 0.5, 1.5, 32), oxblood, 0, foot + 0.5);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    add(box(0.16, foot, 0.16), iron, Math.sin(a) * 1.1, foot / 2, Math.cos(a) * 1.1);
  }
  add(hoop(1.24, 0.07, 48), iron, 0, foot - 0.04);
}

/** A cart on four iron wheels, its tub narrower below. */
export function cart(k: Kit, at: THREE.Matrix4, big: number, paint: KitStuff = iron) {
  const a = inAt(k, at.clone().multiply(place(0, 0, 0, 0, big)));
  const tub = new THREE.CylinderGeometry(0.62, 0.43, 0.62, 4, 1, true)
    .rotateY(Math.PI / 4)
    .scale(0.9, 1, 1.35);
  a.add(tub.toNonIndexed(), paint, 0, 0.66);
  a.add(box(0.56, 0.03, 0.86), iron, 0, 0.36);
  for (const s of [-1, 1]) {
    a.add(box(0.05, 0.06, 1.24), steel, s * 0.395, 0.97);
    a.add(box(0.84, 0.06, 0.05), steel, 0, 0.97, s * 0.6);
    for (const z of [-0.3, 0, 0.3])
      a.put(
        box(0.03, 0.62, 0.05),
        iron,
        new THREE.Matrix4().makeRotationZ(-s * 0.19).setPosition(s * 0.345, 0.66, z),
      );
    for (const z of [-0.27, 0.27]) {
      a.add(tube(0.16, 0.16, 0.05, 28).rotateZ(Math.PI / 2), iron, s * 0.3, 0.16, z);
      a.add(
        new THREE.TorusGeometry(0.15, 0.022, 8, 28).rotateY(Math.PI / 2),
        steel,
        s * 0.3,
        0.16,
        z,
      );
      a.add(tube(0.045, 0.045, 0.09, 14).rotateZ(Math.PI / 2), brass, s * 0.31, 0.16, z);
    }
  }
  for (const z of [-0.27, 0.27])
    a.add(tube(0.025, 0.025, 0.6, 10).rotateZ(Math.PI / 2), iron, 0, 0.16, z);
}
