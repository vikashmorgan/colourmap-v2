import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Bar } from '@/components/jazz/cellar';
import { Kit, place } from '@/components/lake/kit';
import { hat, restaurant, violinCase } from './room';

const lamps = (b: Bar) => {
  const out: THREE.Light[] = [];
  b.group.traverse((o) => {
    if (o instanceof THREE.Light) out.push(o);
  });
  return out;
};
const at = place(0, 0, 0);

describe('the room', () => {
  let all: Bar;
  let few: Bar;
  let big: Bar;
  beforeAll(() => {
    all = restaurant({ fine: false, lamps: 'all' });
    few = restaurant({ fine: false, lamps: 'few' });
    big = restaurant({ fine: false, lamps: 'few', size: 2 });
  }, 60_000);

  it('is lit by fewer lamps on a phone, and still by the blinds', () => {
    expect(lamps(all).length).toBeGreaterThan(lamps(few).length);
    expect(lamps(few).filter((l) => l.castShadow)).toHaveLength(1);
  });

  it('looks the same when it is bigger: its light reaches as much farther', () => {
    const [one, two] = [few, big].map((b) =>
      lamps(b).filter((l) => l instanceof THREE.PointLight || l instanceof THREE.SpotLight),
    ) as THREE.PointLight[][];
    expect(one.length).toBeGreaterThan(0);
    one.forEach((l, i) => {
      const lit = (p: THREE.PointLight, d: number) => p.intensity / d ** p.decay;
      expect(lit(two[i], 4)).toBeCloseTo(lit(l, 2), 4);
    });
  });

  it('wears the light it is given, and something in it moves', () => {
    const env = new THREE.Texture();
    few.dress(env);
    let worn = 0;
    few.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material.envMap === env) worn++;
    });
    expect(worn).toBeGreaterThan(2);
    const turns = () => {
      const out: number[] = [];
      few.group.traverse((o) => out.push(o.rotation.y));
      return out;
    };
    few.update(0);
    const before = turns();
    few.update(1);
    expect(turns().some((v, i) => Math.abs(v - before[i]) > 0.05)).toBe(true);
  });

  it('has a hat and a violin case for the hall', () => {
    for (const [draw, long] of [
      [hat, 0.7],
      [violinCase, 1.2],
    ] as const) {
      const k = new Kit(false);
      draw(k, at);
      const g = k.done();
      g.computeBoundingBox();
      const b = g.boundingBox as THREE.Box3;
      expect(b.max.distanceTo(b.min)).toBeGreaterThan(0.2);
      expect(b.max.distanceTo(b.min)).toBeLessThan(long);
    }
  });
});
