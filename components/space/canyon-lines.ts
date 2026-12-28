/** The Canyon Race's pipes and high roads (docs/specs/drive-canyon-race.md, "Several lines"), in the
 * canyon's own light. How each is built: race-decks.ts. */

import * as THREE from 'three';
import { CANYON_DECKS } from '@/lib/art/race-decks';
import { CANYON_TRACK } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { RUST, settle } from './canyon-mine';
import { Forge, halos } from './copper';
import { AIR } from './mars-air';
import { buildDeck } from './race-decks';
import { later } from './slices';

export function linesView(): THREE.Group {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const spills: Forge['spills'] = [];
  CANYON_DECKS.forEach((d, i) => {
    later(() => {
      const f = new Forge(false, RUST);
      buildDeck(f, CANYON_TRACK, d, 60 + i);
      spills.push(...settle(group, f, d.id));
    });
  });
  later(() => group.add(halos(spills, AIR.uAirT)));
  return group;
}
