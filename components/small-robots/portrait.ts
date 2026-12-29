/**
 * What stands on the shelves of the bench (docs/specs/drive-small-robots.md): the part itself, for every
 * choice. The pictures are in public/small-robots, made by `photograph` in robot-builder/portrait.ts.
 */

import * as THREE from 'three';
import type { Subject } from '@/components/robot-builder/portrait';
import { gaitOf } from '@/lib/art/small-gaits';
import { DEFAULT_SMALL, SMALL_ROBOTS, type SmallBuild } from '@/lib/art/small-robots';
import { smallRobot } from './robot';

/** The choices that have pictures: the rest are cans of paint. */
export const PICTURED = [
  'start',
  'head',
  'hat',
  'body',
  'arms',
  'legs',
  'feet',
  'pack',
  'wear',
  'light',
  'walk',
] as const;
export type Pictured = (typeof PICTURED)[number];

/** Plain, so that you look at the part. */
const PLAIN: SmallBuild = { ...DEFAULT_SMALL, pack: 'none', light: 'amber', walk: 'waddle' };

export function subjectOf(
  key: Pictured,
  id: string,
  env: THREE.Texture | null,
  fine = true,
): Subject {
  const start = SMALL_ROBOTS.find((r) => r.id === id);
  // Under a hat, the head that shows it best.
  const under = key === 'hat' ? { head: id === 'cap' ? 'radio' : 'box' } : {};
  const b =
    key === 'start' ? (start?.build ?? PLAIN) : ({ ...PLAIN, ...under, [key]: id } as SmallBuild);
  const v = smallRobot(b, env, fine);
  const gait = gaitOf(b.walk);
  if (key === 'walk') v.show({ phase: 0.12, speed: gait.pace, go: 1, t: 0 });
  // Light in the air has nothing behind it to shine on, on a shelf.
  v.group.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Sprite)
      if (o.material.blending === THREE.AdditiveBlending) o.visible = false;
  });
  const { head, body, arms, legs } = v.pieces;
  /** These pieces, as they stand on the robot. */
  const only = (...parts: THREE.Object3D[]) => {
    v.group.updateMatrixWorld(true);
    const what = new THREE.Group();
    for (const p of parts) what.attach(p);
    return what;
  };
  switch (key) {
    case 'start':
      return { what: v.group, high: 1.1, turn: -0.35 };
    case 'walk':
      return { what: v.group, high: 0.95, turn: -0.95 };
    case 'head':
    case 'hat':
    case 'light':
      return { what: only(head), high: 0.36, turn: -0.3 };
    case 'body':
    case 'wear':
      head.removeFromParent();
      return { what: only(body), high: 0.36, turn: -0.35 };
    case 'pack':
      head.removeFromParent();
      return { what: only(body), high: 0.5, turn: Math.PI - 0.5 };
    case 'arms':
      return { what: only(...arms[0]), high: 0.42, turn: -0.6 };
    case 'legs':
      return { what: only(...legs[0], ...legs[1]), high: 0.42, turn: -0.5 };
    case 'feet':
      return { what: only(legs[0][2], legs[1][2]), high: 0.16, turn: -0.6 };
  }
}
