import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import {
  ARCHES,
  besideCanyon,
  CANYON_BRIDGES,
  CAVE,
  canyonProfile,
  SPLITS,
  WATER,
} from '@/lib/art/space-canyon-land';
import { canyonLight, canyonRock, canyonSkin, HOLES, MIRROR, vaultAt } from './canyon-land';

const marked = (g: THREE.Object3D, key: string) => {
  const out: THREE.Object3D[] = [];
  g.traverse((o) => {
    if (o.userData[key] !== undefined) out.push(o);
  });
  return out;
};
const lightOn = (s: number, off: number) => {
  const [x, z] = besideCanyon(s, off);
  return canyonLight([x, canyonProfile(s, off) + 2, z], s, off, 0);
};

describe('the canyon rock', () => {
  const rock = canyonRock();

  it('stands on the desert floor with its arches, pillars and cave', () => {
    expect(rock.position.y).toBe(MARS_GROUND);
    const stone = CANYON_BRIDGES.filter((b) => b.kind === 'stone');
    expect(marked(rock, 'arch')).toHaveLength(ARCHES.length + stone.length);
    expect(marked(rock, 'split')).toHaveLength(SPLITS.filter((p) => !p.crystal).length);
    expect(marked(rock, 'cave').length).toBeGreaterThan(0);
  });

  it('gives every corner a light and a place', () => {
    rock.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o.material !== canyonSkin('land')) return;
      const n = o.geometry.attributes.position.count;
      expect(o.geometry.attributes.aLit.count).toBe(n);
      expect(o.geometry.attributes.aKind.count).toBe(n);
      for (const v of o.geometry.attributes.position.array.slice(0, 300))
        expect(Number.isFinite(v)).toBe(true);
    });
  });

  it('has fewer stones and bushes on a phone', () => {
    const phone = canyonRock(true);
    for (const what of ['stones', 'bushes'])
      expect(marked(phone, what)[0].userData[what]).toBeLessThan(
        marked(rock, what)[0].userData[what],
      );
  });

  it('mirrors the cave under its water, where there is water to see', () => {
    const [under] = marked(rock, 'mirror');
    expect(under.scale.y).toBe(-1);
    expect(under.position.y).toBe(WATER * 2);
    expect(MIRROR.from).toBeGreaterThan(CAVE.from);
    expect(MIRROR.to).toBeLessThan(CAVE.to);
  });
});

describe('the light in it', () => {
  it('is full sky outside and next to none deep in the cave', () => {
    expect(lightOn(600, 0)[1]).toBe(1);
    expect(lightOn(3680, 40)[1]).toBeLessThan(0.3);
  });

  it('lets the sun in under the holes in the roof', () => {
    expect(HOLES.length).toBeGreaterThan(5);
    let lit = 0;
    for (let s = CAVE.from + 80; s < CAVE.to - 80; s += 6)
      for (let off = -45; off <= 45; off += 6) if (lightOn(s, off)[0] > 0.5) lit++;
    expect(lit).toBeGreaterThan(5);
  });

  it('bows the roof over the way', () => {
    const [left, top] = [vaultAt(3800, -1), vaultAt(3800, 0)];
    expect(top[1]).toBeGreaterThan(left[1] + 15);
  });
});
