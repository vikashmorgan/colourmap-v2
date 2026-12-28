/** The Mars Rally's pipes and high roads (docs/specs/drive-canyon-race.md, "Several lines"), in the
 * desert's light. How each is built: race-decks.ts. */

import * as THREE from 'three';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { RALLY_DECKS } from '@/lib/art/race-decks';
import { RALLY_TRACK } from '@/lib/art/race-track';
import { MARS_GROUND } from '@/lib/art/space';
import { copperSkin, Forge, halos, UMBER } from './copper';
import { buildDeck } from './race-decks';
import { later } from './slices';

export function rallyLines(time: { value: number }): THREE.Group {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const spills: Forge['spills'] = [];
  const metal = copperSkin('umber');
  RALLY_DECKS.forEach((d, i) => {
    later(() => {
      const f = new Forge(false, UMBER);
      buildDeck(f, RALLY_TRACK, d, 80 + i);
      group.add(f.finish(new THREE.Vector3(...MARS_LIGHT), [], f.spills, metal));
      spills.push(...f.spills);
    });
  });
  later(() => group.add(halos(spills, time)));
  return group;
}
