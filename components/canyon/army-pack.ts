/**
 * The robot soldiers as the game loads them: public/models/canyon-army.bin, written by
 * scripts/bake-canyon-army.ts out of army.ts, in the format of folk-pack.ts. Where the others say how
 * a point moves, theirs says which two joints it hangs from.
 */

import * as THREE from 'three';
import { type ArmyName, BODY_OF } from './army';
import { type FolkShape, type Level, wholeShape } from './folk-pack';

export const ARMY_FILE = '/models/canyon-army.bin';

/** Two joints and how much of the point goes with the first, in one number of 16 bits. */
export const hung = (first: number, second: number, share: number) =>
  first | (second << 5) | (Math.round(share * 63) << 10);

/** One of them, whole, `size` times as big. `aHow` is his shine; `aHang` his joints and the share. */
export function soldierShape(
  shapes: Map<string, FolkShape>,
  name: ArmyName,
  level: Level,
  size = 1,
): THREE.BufferGeometry {
  const wears = BODY_OF[name];
  const medals = `${wears} medals ${level}`;
  const keys = [`${wears} body ${level}`, `${name} head ${level}`];
  const parts = [...keys, ...(shapes.has(medals) ? [medals] : [])].map((key) => {
    const s = shapes.get(key);
    if (!s) throw new Error(`${ARMY_FILE} has no ${key}`);
    return s;
  });
  const g = wholeShape(parts, size);
  const how = g.attributes.aHow;
  const hang = new Float32Array(how.count * 3);
  for (let i = 0; i < how.count; i++) {
    const n = how.getY(i);
    hang.set([n & 31, (n >> 5) & 31, (n >> 10) / 63], i * 3);
  }
  g.setAttribute('aHang', new THREE.BufferAttribute(hang, 3));
  return g;
}
