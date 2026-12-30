/**
 * The lizard men of the desert (components/desert-lizards/) as what comes at you in the story
 * (docs/specs/drive-story.md, "The ambush"): up out of the sand, at you, a blow, and down again.
 */

import * as THREE from 'three';
import { buildDesertLizard } from '@/components/desert-lizards/crew';
import { reelOf } from '@/components/ride/reel';
import { inAir } from '@/components/space/mars-air';
import type { DesertLizard } from '@/lib/art/desert-lizards';
import { PACE } from '@/lib/art/lizard-manner';
import type { Foe, Vec2 } from '@/lib/art/lizard-ride';
import { FALL_TIME } from '@/lib/art/lizard-ride';
import { SNAP_TIME } from '@/lib/art/space-crabs';
import type { FoeView } from './termite';

export type LizardManKind = 'lizardman' | 'chief';
const LOOKS: DesertLizard[] = ['cape', 'scarf', 'shawl', 'bare'];
export const lookOf = (kind: LizardManKind, look: number): DesertLizard =>
  kind === 'chief' ? 'chief' : LOOKS[look % LOOKS.length];

export interface LizardManView extends FoeView {
  readonly who: DesertLizard;
  /** He shows the way to a place with his free arm, or lets it down. */
  point(at: Vec2 | null): void;
}

export function buildLizardMan(
  kind: LizardManKind,
  env: THREE.Texture | null,
  look: number,
  fine = true,
): LizardManView {
  const who = lookOf(kind, look);
  const man = buildDesertLizard(who, env, fine);
  const { group } = man;
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = true;
    // It moves by its bones: where it stands at rest says nothing of what is seen.
    o.frustumCulled = false;
    const m = o.material as THREE.Material;
    if (m instanceof THREE.MeshStandardMaterial && !m.userData.air) inAir(m, { ownSand: true });
  });
  let id: number | null = null;
  let last: Vec2 = [0, 0];
  let walk = 0;
  let aim: Vec2 | null = null;
  return {
    group,
    kind,
    who,
    point(at) {
      aim = at;
    },
    update(t: number, c: Foe, _floor, dt) {
      if (c.id !== id) {
        id = c.id;
        last = c.pos;
        walk = 0;
      }
      const speed = dt > 0 ? Math.hypot(c.pos[0] - last[0], c.pos[1] - last[1]) / dt : 0;
      last = c.pos;
      walk += (Math.min(1.6, speed / (PACE * man.size)) - walk) * (1 - Math.exp(-10 * dt));
      const down = c.state === 'pop' ? Math.min(1, c.since / (FALL_TIME * 0.45)) : 0;
      // Once it lies there the sand takes it back.
      const under = c.state === 'pop' ? Math.max(0, c.since / FALL_TIME - 0.6) * 2 : 0;
      group.position.set(c.pos[0], c.y - under - (c.sunk ?? 0), c.pos[1]);
      group.rotation.y = c.yaw;
      const way = aim && Math.atan2(aim[0] - c.pos[0], aim[1] - c.pos[1]) - c.yaw;
      man.update(
        t,
        walk,
        c.state === 'snap' ? Math.min(1, c.since / SNAP_TIME) : null,
        down,
        way === null ? null : Math.atan2(Math.sin(way), Math.cos(way)),
        reelOf(c),
      );
    },
    dispose: man.dispose,
  };
}
