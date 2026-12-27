/**
 * Which guns whoever you are holds (docs/specs/drive-mothership.md, "His ray gun"): the yellow robot
 * his own small ones, the others the big ray guns.
 */

import type * as THREE from 'three';
import { pocketRay } from '@/components/mothership/pocket-rays';
import { buildGun, type GunView } from '@/components/mothership/ray-guns';
import type { MainCharacter } from '@/lib/art/main-character';
import { GUN_IDS, type GunId } from '@/lib/art/space-crabs';

export function gunsOf(who: MainCharacter, env: THREE.Texture | null, fine = true) {
  const make = (id: GunId) =>
    who === 'yellow' ? pocketRay(env, fine, id === 'machine') : buildGun(id, env);
  return Object.fromEntries(GUN_IDS.map((id) => [id, make(id)])) as Record<GunId, GunView>;
}
