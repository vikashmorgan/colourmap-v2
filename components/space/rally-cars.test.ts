import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { RIVALS } from '@/lib/art/space-rally';
import { buildCar } from './rally-cars';

const box = (g: THREE.Group) => new THREE.Box3().setFromObject(g);
const size = (g: THREE.Group) => box(g).getSize(new THREE.Vector3());

describe('the rivals', () => {
  it.each(RIVALS)('%s stands on the sand with its flame behind or above it', (id) => {
    const car = buildCar(id);
    const b = box(car.group);
    expect(Math.abs(b.min.y)).toBeLessThan(0.25);
    expect(car.pipes.length).toBeGreaterThan(0);
    for (const p of car.pipes) expect(id === 'ox' ? p.y > 2 : p.z < 0).toBe(true);
    expect(car.tracks.x).toBeGreaterThan(0);
  });

  it('are three different shapes: the truck towers, Needle lies low', () => {
    const [rust, ox, needle] = (['rust', 'ox', 'needle'] as const).map((i) =>
      size(buildCar(i).group),
    );
    expect(ox.y).toBeGreaterThan(rust.y);
    expect(ox.z).toBeGreaterThan(rust.z);
    expect(needle.y).toBeLessThan(rust.y);
  });

  it('turn their wheels as they roll', () => {
    const car = buildCar('rust');
    const turns = () => {
      const out: number[] = [];
      car.group.traverse((o) => out.push(...o.quaternion.toArray()));
      return out;
    };
    const still = turns();
    car.update(40, 0.03, 0);
    expect(turns()).not.toEqual(still);
  });
});
