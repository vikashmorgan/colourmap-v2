/**
 * Draws the aliens of the neon street's kitchens once, from near and from far, into the file the game
 * loads (docs/specs/drive-street-food.md). Run `bun scripts/bake-street-diners.ts` after a change to
 * their looks, their clothes or what they do.
 */

import * as THREE from 'three';
import { F } from '@/components/aliens/flesh';
import { type FolkShape, LEVELS, type Level, packFolk } from '@/components/canyon/folk-pack';
import { type Pose, posed } from '@/components/jazz/folk';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { GLOWS, statue } from '@/components/town/statue';
import { BIG, COUNTER, STOOL } from '@/lib/art/street-food';
import { DINERS, type Diner, EYE_STEPS, type FoodDeed } from './diners';

const TOP = COUNTER / BIG;
const POSES: Record<FoodDeed, Pose> = {
  cook: {
    seat: null,
    lean: 0.14,
    look: [0.1, 0, 0],
    hands: [
      [0.3, TOP + 0.05, 0.42],
      [-0.2, TOP + 0.2, 0.44],
    ],
  },
  serve: {
    seat: null,
    lean: 0.06,
    look: [0.02, 0, 0],
    hands: [
      [0.34, TOP + 0.08, 0.36],
      [-0.3, TOP + 0.3, 0.4],
    ],
  },
  eat: {
    seat: STOOL / BIG,
    lean: 0.16,
    look: [0.06, 0, 0],
    hands: [
      [0.22, TOP + 0.06, 0.44],
      [-0.18, TOP + 0.16, 0.42],
    ],
    feet: [
      [0.13, 0.3, 0.3],
      [-0.13, 0.3, 0.3],
    ],
  },
  buy: {
    seat: null,
    lean: 0.1,
    look: [0.14, 0.1, 0],
    hands: [
      [0.24, 0.92, 0.2],
      [-0.2, 1.1, 0.42],
    ],
  },
};

/** How wide a cell is (m): their hands and faces need the finest. */
const CELL: Record<Level, { cloth: number; flesh: number; head: number }> = {
  near: { cloth: 0.054, flesh: 0.021, head: 0 },
  far: { cloth: 0.1, flesh: 0.08, head: 0.055 },
};

/** A printed shirt is drawn finer than the rest of what they wear (m). */
const PRINT = 0.04;

/** Cloth whose colour is all in its picture gets that colour in its own points. */
function dyeCloth(root: THREE.Object3D, dye = '#ffffff') {
  const dip = new THREE.Color(dye);
  const [mine, c] = [new THREE.Color(), new THREE.Color()];
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const mat = o.material as THREE.MeshStandardMaterial;
    const { map } = mat;
    if (!(map instanceof THREE.DataTexture)) return;
    const { data, width, height } = map.image as {
      data: Uint8Array;
      width: number;
      height: number;
    };
    const g = (o.geometry as THREE.BufferGeometry).clone();
    const { uv, color, position } = g.attributes;
    const dyed = new Float32Array(position.count * 3);
    // A shirt's picture is wide; corduroy and beads are small ones that repeat.
    const printed = height >= 256;
    if (width >= 384) o.userData.cell = PRINT;
    const round = (u: number, n: number) => ((Math.floor(u * n) % n) + n) % n;
    for (let i = 0; i < position.count; i++) {
      const k = (round(uv.getY(i), height) * width + round(uv.getX(i), width)) * 4;
      c.setRGB(data[k] / 255, data[k + 1] / 255, data[k + 2] / 255, map.colorSpace);
      if (color && mat.vertexColors) c.multiply(mine.fromBufferAttribute(color, i));
      if (printed) c.multiply(dip);
      c.toArray(dyed, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(dyed, 3));
    const plain = mat.clone();
    plain.map = null;
    plain.vertexColors = true;
    o.geometry = g;
    o.material = plain;
  });
}

/** Flesh is no metal, whatever its own skin works out; from afar an eye is dark round its iris. */
function plainFlesh(root: THREE.Object3D) {
  const flesh = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0 });
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.part !== 'alien') return;
    o.material = flesh;
    const g = (o.geometry as THREE.BufferGeometry).clone();
    const { aLook: look, color } = g.attributes;
    for (let i = 0; i < look.count; i++)
      if (look.getX(i) === F.eye && look.getY(i) > 1)
        color.setXYZ(i, color.getX(i) * 0.16, color.getY(i) * 0.16, color.getZ(i) * 0.16);
    o.geometry = g;
  });
}

/** The head as it is modelled, every ring of its eyes kept. */
function ownHead(key: string, m: THREE.Mesh): FolkShape {
  const g = (m.geometry as THREE.BufferGeometry).clone().applyMatrix4(m.matrixWorld);
  const { position, normal, color, aLook: look } = g.attributes;
  const paint = Array.from({ length: look.count }, (_, i) => look.getX(i));
  return {
    key,
    position: new Float32Array(position.array),
    normal: new Float32Array(normal.array),
    colour: new Float32Array(color.array),
    shine: Float32Array.from(paint, (p) => (p === F.lamp ? GLOWS : p === F.gold ? 1 : 0)),
    move: Uint16Array.from(paint, (p, i) =>
      p === F.eye ? 1 + Math.round(Math.min(2, look.getY(i)) * EYE_STEPS) : 0,
    ),
    index: new Uint16Array(g.index?.array ?? []),
  };
}

function shape(key: string, parts: THREE.BufferGeometry[]): FolkShape {
  const all = (name: string) =>
    Float32Array.from(parts.flatMap((g) => [...g.attributes[name].array]));
  let from = 0;
  const index = parts.flatMap((g) => {
    const own = [...(g.index?.array ?? [])].map((i) => i + from);
    from += g.attributes.position.count;
    return own;
  });
  return {
    key,
    position: all('position'),
    normal: all('normal'),
    colour: all('color'),
    shine: all('aShine'),
    move: new Uint16Array(from),
    index: new Uint16Array(index),
  };
}

/** `root` with only the meshes that `keep` says, as one shape. */
function only(root: THREE.Object3D, cell: number, keep: (o: THREE.Object3D) => boolean) {
  const out: [THREE.Object3D, THREE.Object3D][] = [];
  root.traverse((o) => {
    if (o instanceof THREE.Mesh && o.parent && !keep(o)) out.push([o, o.parent]);
  });
  // A mesh can carry others, so only its own drawing is left out.
  const was = out.map(([o]) => (o as THREE.Mesh).geometry);
  const nothing = new THREE.BufferGeometry().setAttribute(
    'position',
    new THREE.Float32BufferAttribute([], 3),
  );
  for (const [o] of out) (o as THREE.Mesh).geometry = nothing;
  const g = statue(root, cell);
  out.forEach(([o], i) => {
    (o as THREE.Mesh).geometry = was[i];
  });
  return g;
}

/** One of them: the body, the head, and the point the head turns on. */
export function bakeDiner(d: Diner, levels: readonly Level[] = LEVELS): FolkShape[] {
  const nr = DINERS.indexOf(d);
  const body = rebelRobot(
    'plain',
    null,
    { alien: d.who, groovy: d.wears, cloth: nr % 2 ? 'jeans' : 'sand', cut: 'boots' },
    false,
  );
  const root = new THREE.Group();
  root.add(body.root);
  posed(body, POSES[d.does]);
  root.updateMatrixWorld(true);
  dyeCloth(root, d.dye);
  const heads: THREE.Mesh[] = [];
  body.head.traverse((o) => {
    if (o instanceof THREE.Mesh) heads.push(o);
  });
  if (heads.length !== 1) throw new Error(`${d.who} has a head in ${heads.length} pieces`);
  const near = ownHead(`${d.who} head near`, heads[0]);
  plainFlesh(root);
  const flesh = (o: THREE.Object3D) => o.userData.part === 'alien';
  const neck = body.head.getWorldPosition(new THREE.Vector3());
  const point: FolkShape = {
    key: `${d.who} neck near`,
    position: new Float32Array(neck.toArray()),
    normal: new Float32Array([0, 1, 0]),
    colour: new Float32Array(3),
    shine: new Float32Array(1),
    move: new Uint16Array(1),
    index: new Uint16Array(0),
  };
  return [
    ...(levels.includes('near') ? [point] : []),
    ...levels.flatMap((level) => {
      const cell = CELL[level];
      return [
        shape(`${d.who} body ${level}`, [
          only(root, cell.cloth, (o) => !flesh(o)),
          only(root, cell.flesh, (o) => flesh(o) && o !== heads[0]),
        ]),
        level === 'near'
          ? near
          : shape(`${d.who} head far`, [only(root, cell.head, (o) => o === heads[0])]),
      ];
    }),
  ];
}

export const bakeDiners = () => packFolk(DINERS.flatMap((d) => bakeDiner(d)));
