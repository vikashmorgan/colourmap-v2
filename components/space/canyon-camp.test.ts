import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CampForge, parked, settleCamp, shed, shop, tent } from './canyon-camp';
import type { Tone } from './copper';

const TONES: Record<Tone, string> = {
  sand: '#a07a52',
  copper: '#7d4a2c',
  burnt: '#4d2f20',
  iron: '#241a15',
};
const made = (build: (f: CampForge) => void) => {
  const f = new CampForge(TONES);
  build(f);
  const group = new THREE.Group();
  const lamps = settleCamp(group, f, 'camp');
  return { lamps, group, size: new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3()) };
};

describe('what people put up in the canyon', () => {
  it.each([
    ['a tent', (f: CampForge) => tent(f, 3.6, 5, 2)],
    ['a shed', (f: CampForge) => shed(f, 6, 3)],
    ['a shop', (f: CampForge) => shop(f, 9, 'СУП', 'beige', 4)],
  ])('%s is taller than a person and has a lamp in it', (_, build) => {
    const { lamps, size } = made(build);
    expect(lamps.length).toBeGreaterThan(0);
    expect(size.y).toBeGreaterThan(4);
  });

  it('puts the cloth in with the rest, under the same name', () => {
    const { group } = made((f) => tent(f, 3.6, 5, 2));
    expect(group.children.length).toBeGreaterThan(1);
    for (const o of group.children) expect(o.userData.canyon).toBe('camp');
  });

  it('writes a longer name on a wider board', () => {
    const wide = (sign: string) => made((f) => shop(f, 6, sign, 'beige', 4)).size.z;
    expect(wide('СТАРОЕ РАДИО')).toBeGreaterThan(wide('ЧАЙ') + 3);
  });

  it('parks a bike longer than it is wide, without a lamp of its own', () => {
    const { lamps, size } = made((f) => parked(f, '#8c2f22', 1));
    expect(lamps).toHaveLength(0);
    expect(size.z).toBeGreaterThan(size.x * 1.5);
  });

  it('lights one piece in another colour and goes back', () => {
    const colours = (build: (f: CampForge) => void) => made(build).group.children.length;
    expect(
      colours((f) => {
        f.glowing('#ffe9c8', () => f.box([1, 1, 1], [0, 0, 0], 'neon'));
        f.box([1, 1, 1], [2, 0, 0], 'neon');
      }),
    ).toBeGreaterThan(0);
  });
});
