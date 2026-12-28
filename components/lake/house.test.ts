import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DECK, HOUSE, JETTY } from '@/lib/art/jack-lake';
import { jackHouse } from './house';
import { skin } from './kit';

const group = jackHouse(skin(null, false), { value: 0 }, false);
const house = group.getObjectByName('house') as THREE.Mesh;

describe('the house on the lake', () => {
  it('goes from the water to over the roof, and along the whole jetty', () => {
    const b = new THREE.Box3().setFromObject(house);
    expect(b.min.y).toBeLessThan(0);
    expect(b.max.y).toBeGreaterThan(DECK.y + HOUSE.high + 2);
    expect(b.max.z).toBeCloseTo(JETTY.to, -1);
    expect(b.max.x).toBeGreaterThan(DECK.r);
  });

  it('is one drawing, with the juice and the tank beside it', () => {
    expect(group.getObjectByName('tank')).toBeTruthy();
    expect(group.children.length).toBeLessThan(6);
    expect((house.geometry.index?.count ?? 0) / 3).toBeLessThan(100_000);
  });

  it('leaves the way in open: no rail where the jetty meets the terrace', () => {
    const p = house.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const inWay = Math.abs(x) < 1.6 && z > 13 && z < 20 && y > DECK.y + 0.3 && y < DECK.y + 3;
      if (inWay) expect.fail(`something stands at ${x}, ${y}, ${z}`);
    }
  });
});
