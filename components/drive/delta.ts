/**
 * Builds a Delta Hero's model by id (docs/specs/drive-arena.md, Delta Heroes): Krabir the crab,
 * Vatoctopus the octopus, Jim Bittar the owl, and the people (Ahmed, Tunnel Man, Professeur X).
 */

import type * as THREE from 'three';

import { type DeltaId, deltaById } from '@/lib/art/delta';
import { buildCrab } from './crab';
import type { DeltaView } from './delta-rig';
import { buildHuman } from './human';
import { buildOctopus } from './octopus';
import { buildOwl } from './owl';

export function buildDelta(id: DeltaId, env: THREE.Texture | null = null): DeltaView {
  const model = deltaById(id).model;
  if (model === 'crab') return buildCrab(env);
  if (model === 'octopus') return buildOctopus(env);
  if (model === 'owl') return buildOwl(env);
  return buildHuman(
    id === 'ahmed' || id === 'tunnel' || id === 'profx' || id === 'stephane' ? id : 'ahmed',
    env,
  );
}
