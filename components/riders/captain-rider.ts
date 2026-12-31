/**
 * Captain Hask in the saddle (docs/specs/drive-bike-racers.md): the big boss with the crest and the fur,
 * its skirts thrown back over the bike.
 */

import type * as THREE from 'three';
import type { Dressed } from '@/components/mothership/cowboy';
import { captainBody } from '@/components/pirates/captain';

export function captainRider(env: THREE.Texture | null, fine: boolean): Dressed {
  const { body, skirts, flap } = captainBody(env, fine);
  body.root.scale.setScalar(1.12);
  return {
    ...body,
    sway: () => {},
    drape: () => {
      skirts.forEach((s, i) => {
        s.rotation.set(0.62, 0, i ? -0.34 : 0.34);
      });
      flap.rotation.x = -1.15;
    },
  };
}
