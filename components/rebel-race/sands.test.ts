import type * as THREE from 'three';
import { expect, it } from 'vitest';
import { campLand, FIELD } from '@/lib/art/camp-land';
import { onLine, SANDS } from '@/lib/art/camp-race';
import { Wake } from './glow';
import { magneticSand } from './sands';

const camp = campLand(() => 0);
const lie = { floor: (x: number, z: number) => camp.high(x, z, 0), sinks: () => 0 };
const mesh = magneticSand(camp, lie, new Wake(), false);
const { position, aOwn } = mesh.geometry.attributes as Record<string, THREE.BufferAttribute>;

it('lies level with the desert round it, and runs in under it at its edges', () => {
  const { at } = onLine((SANDS.from + SANDS.to) / 2, FIELD.half + 4);
  const desert = lie.floor(...at);
  for (let i = 0; i < position.count; i += 97) {
    const [s, off, , open] = [aOwn.getX(i), aOwn.getY(i), aOwn.getZ(i), aOwn.getW(i)];
    const under = position.getY(i) - lie.floor(position.getX(i), position.getZ(i));
    if (open === 1) expect(under).toBeGreaterThan(0.5);
    if (open === 0) expect(under).toBeLessThan(0);
    expect(Math.abs(off)).toBeLessThanOrEqual(FIELD.half);
    expect(s).toBeLessThanOrEqual(SANDS.to);
    expect(Math.abs(position.getY(i) - desert)).toBeLessThan(6);
  }
});

it('faces up, and is light enough for a phone', () => {
  const g = mesh.geometry;
  const [a, b, c] = [0, 1, 2].map((i) => g.index?.getX(i) as number);
  const up =
    (position.getZ(b) - position.getZ(a)) * (position.getX(c) - position.getX(a)) -
    (position.getX(b) - position.getX(a)) * (position.getZ(c) - position.getZ(a));
  expect(up).toBeGreaterThan(0);
  expect((g.index?.count ?? 0) / 3).toBeLessThan(140_000);
});
