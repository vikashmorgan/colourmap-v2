import { describe, expect, it } from 'vitest';
import { type FoodKind, FRONTS, HALF_WAY } from './neon-street';
import {
  DEEP,
  DISHES,
  dishAt,
  FOOD_NAMES,
  facing,
  foodBefore,
  houseOf,
  inStreet,
  RING,
} from './street-food';

const KINDS = Object.keys(FOOD_NAMES) as FoodKind[];

describe('where aliens cook', () => {
  it('is two restaurants and two delicatessens, each in a house of its own', () => {
    expect(KINDS).toHaveLength(4);
    expect(new Set(KINDS.map(houseOf)).size).toBe(4);
    expect(FRONTS.filter((f) => f.food)).toHaveLength(4);
    // The mafia keeps its own kitchen.
    expect(FRONTS.some((f) => f.food && f.restaurant)).toBe(false);
  });

  it('turns a place in a front into one on the street, on either side', () => {
    for (const kind of KINDS) {
      const house = houseOf(kind);
      const [x, z] = inStreet(house, 1, 0);
      expect(Math.abs(x)).toBe(HALF_WAY - 1);
      expect(Math.sign(x)).toBe(house.side);
      expect(z).toBe((house.z0 + house.z1) / 2);
      // Whoever faces the street from behind a counter looks to its middle.
      expect(Math.sign(Math.sin(facing(house, Math.PI / 2)))).toBe(-house.side);
    }
  });

  it('knows which one you stand before', () => {
    for (const kind of KINDS) {
      const house = houseOf(kind);
      expect(foodBefore(inStreet(house, 2, 0))).toBe(kind);
      expect(foodBefore([0, (house.z0 + house.z1) / 2])).toBeUndefined();
      expect(foodBefore(inStreet(house, -2, 0))).toBeUndefined();
    }
    expect(foodBefore([-8, 90])).toBeUndefined();
  });
});

describe('the dishes of the diner', () => {
  it('go round the ring without a jump, and stay on it', () => {
    for (let i = 0; i < DISHES; i++) {
      let [x, z] = dishAt(i, 0);
      for (let t = 0.1; t < 50; t += 0.1) {
        const [a, b] = dishAt(i, t);
        expect(Math.hypot(a - x, b - z)).toBeLessThan(0.12);
        const straight = Math.max(-RING.half, Math.min(RING.half, b - RING.z));
        expect(Math.hypot(a - RING.x, b - RING.z - straight)).toBeCloseTo(RING.r, 5);
        [x, z] = [a, b];
      }
    }
  });

  it('keep their distance from each other', () => {
    const at = Array.from({ length: DISHES }, (_, i) => dishAt(i, 7));
    at.forEach(([x, z], i) => {
      for (const [a, b] of at.slice(i + 1)) expect(Math.hypot(a - x, b - z)).toBeGreaterThan(1);
    });
  });

  it('stay inside the room', () => {
    expect(RING.x - RING.r).toBeGreaterThan(-DEEP.diner);
    expect(RING.x + RING.r).toBeLessThan(0);
  });
});
