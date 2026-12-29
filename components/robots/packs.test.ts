import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { shop } from './kit';
import { behind, PACK_KINDS, PACKS } from './packs';
import { TONES } from './tones';

const p = shop(null, false);
const boxOf = (kind: (typeof PACK_KINDS)[number]) => {
  const g = new THREE.Group();
  g.position.z = -0.15;
  PACKS[kind]({ p, g, t: TONES.rebel });
  g.position.z = 0;
  return new THREE.Box3().setFromObject(g, true);
};

describe('what a robot carries on its back', () => {
  // The map case hangs at the hip: army-packs.test.ts.
  const packs = PACK_KINDS.filter((kind) => kind !== 'mapcase');
  it.each(packs)('%s stands off the back, over the belt, as big as a pack', (kind) => {
    const box = boxOf(kind);
    expect(box.min.z).toBeLessThan(-0.1);
    expect(box.min.z).toBeGreaterThan(-0.45);
    expect(box.min.y).toBeGreaterThan(-0.12);
    expect(box.max.y).toBeLessThan(1);
    // The two small bottles are the only short ones.
    expect(box.max.y - box.min.y).toBeGreaterThan(kind === 'small' ? 0.3 : 0.45);
  });

  it('has lighter bottles than the first ones, all in the paint of the robot', () => {
    const size = (kind: (typeof PACK_KINDS)[number]) => {
      const g = new THREE.Group();
      PACKS[kind]({ p, g, t: TONES.rebel }, false);
      const box = new THREE.Box3().setFromObject(g, true);
      const v = box.getSize(new THREE.Vector3());
      const paints: string[] = [];
      g.traverse((o) => {
        if (o instanceof THREE.Mesh)
          paints.push((o.material as THREE.MeshStandardMaterial).color.getHexString());
      });
      return { deep: v.z, paints };
    };
    const main = (p.worn(TONES.rebel.plate, TONES.rebel.painted) as THREE.MeshStandardMaterial)
      .color;
    const first = size('bottles');
    expect(first.paints).toContain(main.getHexString());
    for (const kind of ['slim', 'single', 'small', 'slung'] as const) {
      expect(size(kind).deep).toBeLessThan(first.deep * 0.75);
      expect(size(kind).paints).toContain(main.getHexString());
    }
  });

  it('leaves its air hose off when there is a glass bubble in the way', () => {
    for (const kind of ['bottles', 'slim', 'single', 'small', 'trio'] as const) {
      const g = new THREE.Group();
      PACKS[kind]({ p, g, t: TONES.rebel }, false);
      const front = new THREE.Box3().setFromObject(g, true).max.z;
      expect(front).toBeLessThan(0.05);
      expect(boxOf(kind).max.z).toBeGreaterThan(0.1);
    }
  });

  it('hangs on whatever covers the back', () => {
    const chest = new THREE.Group();
    const back = (deep: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.6, deep));
      m.position.y = 0.3;
      return m;
    };
    chest.add(back(0.3));
    // Turned and moved, its own back stays where it is.
    chest.rotation.y = 1;
    chest.position.set(3, 1, -2);
    expect(behind(chest)).toBeCloseTo(-0.15, 3);
    chest.add(back(0.5));
    expect(behind(chest)).toBeCloseTo(-0.25, 3);
    chest.add(back(2));
    expect(behind(chest)).toBe(-0.34);
    expect(behind(new THREE.Group())).toBe(-0.1);
  });
});
