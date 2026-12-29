/**
 * Draws the robot soldiers once, from near and from far, into the file the game loads
 * (docs/specs/drive-race-parade.md). Unlike the rest of the canyon's people (folk-bake.ts) they can
 * still move every limb: each point knows its joints. Run `bun scripts/bake-canyon-army.ts` after a
 * change to their looks.
 */

import type * as THREE from 'three';
import { statue } from '@/components/town/statue';
import { attention } from '@/lib/art/space-race-drill';
import { ARMY_NAMES, type ArmyName, type Bones, buildSoldier, jointsOf, pose } from './army';
import { hung } from './army-pack';
import { type FolkShape, LEVELS, type Level, packFolk } from './folk-pack';

/** How wide a cell is (m). */
const CELL: Record<Level, { body: number; head: number }> = {
  near: { body: 0.03, head: 0.0125 },
  far: { body: 0.085, head: 0.055 },
};

function shape(key: string, g: THREE.BufferGeometry): FolkShape {
  const { position, normal, color, aShine, aJoint, aShare } = g.attributes;
  if (!g.index) throw new Error(`${key} has no faces`);
  return {
    key,
    position: new Float32Array(position.array),
    normal: new Float32Array(normal.array),
    colour: new Float32Array(color.array),
    shine: new Float32Array(aShine.array),
    move: Uint16Array.from({ length: position.count }, (_, i) =>
      hung(aJoint.getX(i), aJoint.getY(i), aShare.getX(i)),
    ),
    index: new Uint16Array(g.index.array),
  };
}

/** All of a soldier but `drop`, in his own space as he stands. */
function without(b: Bones, drop: THREE.Object3D[], cell: number) {
  // Counted first: the joints keep their numbers.
  const joints = jointsOf(b);
  const from = drop.map((o) => o.parent);
  drop.forEach((o) => {
    o.removeFromParent();
  });
  const g = statue(b.root, cell, joints);
  drop.forEach((o, i) => {
    from[i]?.add(o);
  });
  return g;
}

/** One of them: a head, and a body unless he wears the same as the first. */
export function bakeSoldier(name: ArmyName, levels: readonly Level[] = LEVELS): FolkShape[] {
  const b = buildSoldier(name, null, false);
  pose(b, attention());
  const body = [
    ...b.hips.children.filter((o) => o !== b.chest),
    ...b.chest.children.filter((o) => o !== b.head),
  ];
  const own = name === 'officer' || name === 'first';
  return levels.flatMap((level) => [
    ...(own
      ? [shape(`${name} body ${level}`, without(b, [...b.head.children], CELL[level].body))]
      : []),
    shape(`${name} head ${level}`, without(b, body, CELL[level].head)),
  ]);
}

export const bakeArmy = () => packFolk(ARMY_NAMES.flatMap((name) => bakeSoldier(name)));
