import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PARKED } from '@/components/ride/bike-kit';
import { RACER_IDS, racerOf } from '@/lib/art/racers';
import { buildMount } from '.';

const faces = (o: THREE.Object3D) => {
  let n = 0;
  o.traverse((m) => {
    if (m instanceof THREE.Mesh)
      n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
  });
  return n;
};
const main = RACER_IDS.filter((id) => racerOf(id).own?.machine);

describe('the machines of the main racers', () => {
  it.each(main)('%s has one that differs from the bike in the garage, light on a phone', (id) => {
    const bike = racerOf(id).own?.bike;
    if (!bike) throw new Error('no bike');
    const [own, plain] = [buildMount(id, 'own', null, false), buildMount(id, bike, null, false)];
    expect(faces(own.group)).not.toBe(faces(plain.group));
    expect(faces(own.group)).toBeLessThan(130_000);
    expect(own.jets.length).toBeGreaterThan(0);
    own.update({ ...PARKED, t: 1, boost: 1, steer: 1 });
    own.dispose();
    plain.dispose();
  });

  it('is never your robot’s, who rides what is in the garage', () => {
    expect(() => buildMount('you', 'own', null, false)).toThrow(/no machine/);
  });
});
