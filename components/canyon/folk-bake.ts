/**
 * Draws the canyon's people once, from far and from near, into the file the game loads
 * (docs/specs/drive-canyon-race.md, "Its people"). Building all of them while the game loads would
 * take seconds; reading the file takes none. Run `bun scripts/bake-canyon-folk.ts` after a change to
 * their looks (folk.ts, or the robot pack they wear).
 */

import * as THREE from 'three';
import { statue } from '@/components/town/statue';
import { buildFolk, type FolkBody, type FolkName } from './folk';
import { FOLK_POSES, type FolkShape, LEVELS, type Level, MOVE, packFolk } from './folk-pack';

/** How wide a cell is (m): the face needs the finest, the coat the least. */
const CELL: Record<Level, { body: number; head: number; arms: number }> = {
  near: { body: 0.066, head: 0.036, arms: 0.05 },
  far: { body: 0.15, head: 0.09, arms: 0.12 },
};

/** Draws only what is in `keep` (or all but what is in `drop`), where it is on the whole body. */
function only(body: FolkBody, cell: number, keep: THREE.Object3D[], drop: THREE.Object3D[]) {
  const root = body.view.group;
  const kept = new Set<THREE.Object3D>();
  for (const k of keep) k.traverse((o) => kept.add(o));
  const dropped = new Set<THREE.Object3D>();
  for (const d of drop) d.traverse((o) => dropped.add(o));
  const out: [THREE.Object3D, THREE.Object3D][] = [];
  root.traverse((o) => {
    if (o instanceof THREE.Mesh && o.parent && (keep.length ? !kept.has(o) : dropped.has(o)))
      out.push([o, o.parent]);
  });
  for (const [o, from] of out) from.remove(o);
  const g = statue(root, cell);
  for (const [o, from] of out) from.add(o);
  return g;
}

function shape(key: string, g: THREE.BufferGeometry, move: (i: number) => number): FolkShape {
  const n = g.attributes.position.count;
  if (!g.index) throw new Error(`${key} has no faces`);
  return {
    key,
    position: new Float32Array(g.attributes.position.array),
    normal: new Float32Array(g.attributes.normal.array),
    colour: new Float32Array(g.attributes.color.array),
    shine: new Float32Array(g.attributes.aShine.array),
    move: Uint8Array.from({ length: n }, (_, i) => move(i)),
    index: new Uint16Array(g.index.array),
  };
}

/** One of them: the body and the head once, and the arms for each pose. */
export function bakeOne(name: FolkName, levels: readonly Level[] = LEVELS): FolkShape[] {
  const body = buildFolk(name, null, false);
  const { head, arms, gun, staff } = body.parts;
  const out: FolkShape[] = [];
  for (const level of levels) {
    const cell = CELL[level];
    body.mood('lean', false);
    body.view.update(0, 0);
    const b = only(body, cell.body, [], [head, ...arms, gun, staff]);
    const leg = b.attributes.aLeg;
    out.push(
      shape(`${name} body ${level}`, b, (i) => {
        const side = leg.getX(i);
        return side > 0 ? MOVE.left : side < 0 ? MOVE.right : MOVE.hem;
      }),
      shape(`${name} head ${level}`, only(body, cell.head, [head], []), () => MOVE.head),
    );
    for (const { mood, armed } of FOLK_POSES[name]) {
      body.mood(mood, armed);
      body.view.update(0, 0);
      const held = [...arms, ...(armed ? [gun] : []), ...(mood === 'walk' ? [staff] : [])];
      const up = mood === 'cheer' || mood === 'wave';
      out.push(
        shape(`${name} ${mood} ${level}`, only(body, cell.arms, held, []), () =>
          up ? MOVE.arm : MOVE.still,
        ),
      );
    }
  }
  return out;
}

export const bakeFolk = () =>
  packFolk((Object.keys(FOLK_POSES) as FolkName[]).flatMap((name) => bakeOne(name)));
