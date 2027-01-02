import { existsSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { robotOnly, shipOnly } from '@/lib/art/favourites';
import { DEFAULT_BUILD } from '@/lib/art/robot-build';
import { DEFAULT_SPACE_DESIGN, SPACE_CATEGORIES } from '@/lib/art/space-design';
import { picture } from './Drawing';
import { frameOf } from './portrait';
import { moorShip, SHIP_PICTURES, SPAN, savedSubject, shipSubject } from './ship';

const talon = { ...DEFAULT_SPACE_DESIGN, ship: 'talon' } as const;

describe('your ship over your robot', () => {
  it.each([
    'manta',
    'talon',
    'saucer',
    'garage',
  ] as const)('is as wide as any other: %s', (ship) => {
    const m = moorShip({ ...DEFAULT_SPACE_DESIGN, ship }, null);
    const box = new THREE.Box3();
    m.group.updateMatrixWorld(true);
    m.group.traverse((o) => {
      if (o instanceof THREE.Mesh) box.expandByObject(o);
    });
    expect(box.max.x - box.min.x).toBeGreaterThan(SPAN * 0.7);
    expect(box.max.x - box.min.x).toBeLessThan(SPAN * 1.4);
    m.dispose();
  });

  it('turns with him, and stays tipped to you whichever way it faces', () => {
    const m = moorShip(talon, null);
    const up = (turn: number) => {
      m.update(1, turn);
      m.group.updateMatrixWorld(true);
      return new THREE.Vector3(0, 1, 0).transformDirection(m.group.children[0].matrixWorld).z;
    };
    expect(up(0)).toBeGreaterThan(0.3);
    expect(up(Math.PI)).toBeCloseTo(up(0), 5);
    expect(m.group.children[0].rotation.y).toBe(0);
    m.dispose();
  });
});

describe('what stands on the shelves of the ship', () => {
  it.each(SHIP_PICTURES)('has a picture of every choice: %s', (key) => {
    const options = SPACE_CATEGORIES.find((c) => c.id === key)?.options ?? [];
    expect(options.length).toBeGreaterThan(1);
    expect(options.filter(({ id }) => !existsSync(`public${picture(key, id)}`))).toEqual([]);
    const { high, base, box } = frameOf(shipSubject(key, options[0].id, null));
    expect(box.max.y).toBeLessThanOrEqual(base + high);
  });

  it('shows a saved robot by his head, a ship by itself, and a pair with the ship on top', () => {
    const [robot, ship] = [robotOnly(DEFAULT_BUILD), shipOnly(talon)];
    const size = (s: Parameters<typeof savedSubject>[0]) =>
      frameOf(savedSubject(s, null)).box.getSize(new THREE.Vector3());
    expect(size({ robot }).y).toBeLessThan(0.6);
    expect(size({ ship }).x).toBeGreaterThan(1.2);
    expect(size({ robot, ship }).y).toBeGreaterThan(size({ ship }).y + 0.8);
  });
});
