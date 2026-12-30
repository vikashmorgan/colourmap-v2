/** One of the gang's bikes as it is seen from afar (docs/specs/drive-story-rebels.md). */

import * as THREE from 'three';
import { thin } from '@/components/space/far-town';
import { inFewPieces } from '@/components/space/lounge-robots';

/** What is smaller than this is left out (m). */
const SMALL = 0.045;

/** A bike with its rider as it is seen from afar: without what is small, in few pieces, still. */
export function fromFar(near: THREE.Group): THREE.Group {
  near.updateMatrixWorld(true);
  const g = near.clone(true);
  const out: THREE.Object3D[] = [];
  g.traverse((o) => {
    if (o instanceof THREE.InstancedMesh || o instanceof THREE.Sprite || o instanceof THREE.Points)
      out.push(o);
    else if (o instanceof THREE.Mesh && (o.material as THREE.Material).transparent) out.push(o);
  });
  for (const o of out) o.removeFromParent();
  inFewPieces(g, []);
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) thin(o.geometry, SMALL);
  });
  return g;
}
