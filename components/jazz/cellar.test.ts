import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ROOM } from '@/lib/art/jazz-cellar';
import { cellar, vaultLine } from './cellar';

const lamps = (b: { group: THREE.Group }) => {
  const out: THREE.Light[] = [];
  b.group.traverse((o) => {
    if (o instanceof THREE.Light) out.push(o);
  });
  return out;
};

describe('the cellar', () => {
  it('has a vault from foot to foot over its crown', () => {
    const line = vaultLine();
    expect(line[0].toArray()).toEqual([-ROOM.half, 0]);
    expect(line.at(-1)?.toArray()).toEqual([ROOM.half, 0]);
    expect(Math.max(...line.map((p) => p.y))).toBeCloseTo(ROOM.crown);
  });

  it('is lit by fewer lamps where a machine can carry less', () => {
    const [all, most, few] = (['all', 'most', 'few'] as const).map((l) =>
      lamps(cellar({ fine: false, lamps: l })),
    );
    expect(all.length).toBeGreaterThan(most.length);
    expect(most.length).toBeGreaterThan(few.length);
    expect(most.some((l) => l.castShadow)).toBe(true);
    expect(few.some((l) => l.castShadow)).toBe(false);
  });

  it('looks the same when it is bigger: its light reaches as much farther', () => {
    const [one, two] = [1, 2].map((size) =>
      lamps(cellar({ fine: false, size, lamps: 'few' })).filter(
        (l) => l instanceof THREE.PointLight,
      ),
    );
    one.forEach((l, i) => {
      const at = (p: THREE.PointLight, d: number) => p.intensity / d ** p.decay;
      expect(at(two[i], 4)).toBeCloseTo(at(l, 2), 4);
      expect(two[i].distance).toBe(l.distance * 2);
    });
  });

  it('wears the light it is given, and its great wheel turns', () => {
    const b = cellar({ fine: false, lamps: 'few' });
    const env = new THREE.Texture();
    b.dress(env);
    let worn = 0;
    b.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material.envMap === env) worn++;
    });
    expect(worn).toBeGreaterThan(5);
    const turns = () => {
      const all: number[] = [];
      b.group.traverse((o) => all.push(o.rotation.z));
      return all;
    };
    b.update(0);
    const before = turns();
    b.update(1);
    expect(turns().filter((v, i) => Math.abs(v - before[i]) > 0.5)).toHaveLength(1);
  });
});
