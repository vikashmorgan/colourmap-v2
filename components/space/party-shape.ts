/**
 * The people at the end of a race (docs/specs/drive-race-finale.md) as shapes: a whole robot, coat and
 * all, as one shape that knows its joints (components/town/statue.ts), and how it is kept in a file. Each
 * of them has a file of their own in public/models/party, written by scripts/bake-party.ts, so that a
 * race fetches only who comes.
 */

import * as THREE from 'three';
import { jointsOf } from '@/components/canyon/army';
import { hung } from '@/components/canyon/army-pack';
import { type FolkShape, loadFolk, packFolk } from '@/components/canyon/folk-pack';
import type { Dressed } from '@/components/mothership/cowboy';
import { LEG } from '@/components/mothership/lantern-suit';
import { solidStars } from '@/components/robots/painted-star';
import { statue } from '@/components/town/statue';

/** Winners and whoever hugs you, and everybody else. */
export type Detail = 'near' | 'far';
/** How wide a cell is (m, at 1.8 m tall): the head needs the finest. */
const CELL: Record<Detail, { body: number; head: number }> = {
  near: { body: 0.026, head: 0.0115 },
  far: { body: 0.04, head: 0.018 },
};
/** The joints everybody has; the two halves of a coat come after them. */
export const LIMBS = 15;

export interface PartyShape {
  geometry: THREE.BufferGeometry;
  /** Where each joint is and how it is turned as he stands: a place and a quaternion. */
  rest: number[][];
  /** His thigh and shin (m). */
  long: [number, number];
  size: number;
}

export const partyFile = (name: string, detail: Detail) =>
  `/models/party/${name.replaceAll(' ', '-')}-${detail}.bin`;

const isTail = (o: THREE.Object3D): o is THREE.Group =>
  o.children.some((c) => String(c.userData.part ?? '').startsWith('army tail'));

/** `d` as one shape, its cells so much wider than usual. The body it was made from is not needed any more. */
export function shapeOf(d: Dressed, detail: Detail, wider = 1): PartyShape {
  solidStars(d.root, 0.013);
  const size = d.root.scale.x;
  d.root.position.set(0, 0, 0);
  d.root.rotation.set(0, 0, 0);
  d.root.scale.setScalar(1);
  const joints = jointsOf({ ...d, tails: d.chest.children.filter(isTail) });
  const [body, head] = [CELL[detail].body * wider, CELL[detail].head * wider];
  // The head by itself, in finer cells.
  const heads = [...d.head.children];
  for (const o of heads) o.removeFromParent();
  const parts = [statue(d.root, body, joints)];
  const rest: THREE.Object3D[] = [];
  d.root.traverse((o) => {
    if (o instanceof THREE.Mesh) rest.push(o);
  });
  for (const o of rest) o.removeFromParent();
  if (heads.length) d.head.add(...heads);
  parts.push(statue(d.root, head, joints));
  return {
    geometry: whole(parts),
    rest: joints.map((o) => [...o.position.toArray(), ...o.quaternion.toArray()]),
    long: d.long ?? [LEG[0], LEG[1]],
    size,
  };
}

/** The shapes of one body as one, each point on its two bones. */
function whole(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const total = parts.reduce((n, g) => n + g.attributes.position.count, 0);
  const g = new THREE.BufferGeometry();
  const all = (name: string, size: number) => {
    const values = new Float32Array(total * size);
    let at = 0;
    for (const p of parts) {
      values.set(p.attributes[name].array, at);
      at += p.attributes[name].array.length;
    }
    g.setAttribute(name, new THREE.BufferAttribute(values, size));
  };
  all('position', 3);
  all('normal', 3);
  all('color', 3);
  all('aShine', 1);
  const index: number[] = [];
  const hang: number[] = [];
  for (const p of parts) {
    const { aJoint, aShare, position } = p.attributes;
    const from = hang.length;
    for (let i = 0; i < position.count; i++)
      hang.push(hung(aJoint.getX(i), aJoint.getY(i), aShare.getX(i)));
    for (const i of p.index?.array ?? []) index.push(i + from);
    p.dispose();
  }
  g.setIndex(index);
  return skinned(g, hang);
}

/** Tells the points of `g` their two joints, each told in one number (army-pack.ts). */
function skinned(g: THREE.BufferGeometry, hang: ArrayLike<number>) {
  const joint = new Uint8Array(hang.length * 4);
  const share = new Float32Array(hang.length * 4);
  for (let i = 0; i < hang.length; i++) {
    const n = hang[i];
    const first = (n >> 10) / 63;
    joint.set([n & 31, (n >> 5) & 31], i * 4);
    share.set([first, 1 - first], i * 4);
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(joint, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(share, 4));
  return g;
}

/** For the file: his bones are told in the name of the shape. */
export function packParty({ geometry: g, rest, long, size }: PartyShape): ArrayBuffer {
  const { position, normal, color, aShine, skinIndex, skinWeight } = g.attributes;
  if (!g.index || position.count > 65535) throw new Error('Too big a shape for the file');
  const round = (n: number) => Math.round(n * 1e5) / 1e5;
  return packFolk([
    {
      key: JSON.stringify({ rest: rest.map((r) => r.map(round)), long, size }),
      position: position.array as Float32Array,
      normal: normal.array as Float32Array,
      colour: color.array as Float32Array,
      shine: aShine.array as Float32Array,
      move: Uint16Array.from({ length: position.count }, (_, i) =>
        hung(skinIndex.getX(i), skinIndex.getY(i), skinWeight.getX(i)),
      ),
      index: new Uint16Array(g.index.array),
    },
  ]);
}

export function unpackParty(file: Map<string, FolkShape>): PartyShape {
  const [s] = file.values();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(s.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(s.normal, 3));
  g.setAttribute('color', new THREE.BufferAttribute(s.colour, 3));
  g.setAttribute('aShine', new THREE.BufferAttribute(s.shine, 1));
  g.setIndex(new THREE.BufferAttribute(s.index, 1));
  return { geometry: skinned(g, s.move), ...JSON.parse(s.key) };
}

export const loadParty = (name: string, detail: Detail): Promise<PartyShape> =>
  loadFolk(partyFile(name, detail)).then(unpackParty);
