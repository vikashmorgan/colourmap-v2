import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CANYON_CAST } from '@/components/canyon/cast';
import { RECRUITS } from '@/components/pirates/recruits';
import { MARS_GROUND } from '@/lib/art/space';
import { POSTS } from '@/lib/art/space-canyon-land';
import { BEAT } from '@/lib/art/stoker-beat';
import { CanyonCast, SEEN } from './canyon-cast';

const at = (who: string, up = 3) => {
  const p = POSTS.find((q) => q.who === who);
  if (!p) throw new Error(`${who} has no place`);
  return new THREE.Vector3(p.at[0] + 6, MARS_GROUND + p.at[1] + up, p.at[2]);
};

describe('the people of the Canyon Race', () => {
  const cast = new CanyonCast(null, true);
  const seen = () => cast.group.children.filter((o) => o.name && o.visible).map((o) => o.name);

  it('knows everybody who has a place', () => {
    for (const p of POSTS)
      if (p.part === 'guard') expect(RECRUITS).toContain(p.who);
      else if (p.who !== 'stoker') expect(Object.keys(CANYON_CAST)).toContain(p.who);
  });

  it('keeps few of them on a phone, and draws only the nearest one', () => {
    const few = POSTS.filter((p) => p.phone).map((p) => p.who);
    expect(cast.group.children.map((o) => o.name).filter(Boolean)).toEqual(few);
    expect(few.length).toBeLessThan(POSTS.length / 2);
    for (const who of few) {
      cast.update(1, at(who), at(who));
      expect(seen()).toEqual([who]);
    }
    expect(SEEN.phone).toBe(1);
  });

  it('draws nobody from far away', () => {
    cast.update(2, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0));
    expect(seen()).toEqual([]);
    expect(cast.group.children.some((o) => o.visible)).toBe(false);
  });

  it('lets the steam robot walk his beat, and draws him where he is', () => {
    const own = cast.group.children.find((o) => o.name === 'stoker') as THREE.Object3D;
    const home = own.position.clone();
    const you = at('stoker');
    cast.update(BEAT.stands + BEAT.turns + 4, you, you);
    expect(seen()).toEqual(['stoker']);
    expect(own.position.distanceTo(home)).toBeGreaterThan(2);
    cast.update(1, you, you);
    expect(own.position.distanceTo(home)).toBeLessThan(0.01);
  });

  it('stands them where they belong, as tall as the crowd', () => {
    for (const o of cast.group.children) {
      const p = POSTS.find((q) => q.who === o.name);
      if (!p) continue;
      expect(o.position.toArray()).toEqual(p.at);
      const box = new THREE.Box3().setFromObject(o);
      expect(box.max.y - box.min.y).toBeGreaterThan(2.4);
      expect(box.max.y - box.min.y).toBeLessThan(5.5);
    }
  });
});
