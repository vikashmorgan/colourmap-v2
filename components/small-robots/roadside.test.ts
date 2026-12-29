import * as THREE from 'three';
import { expect, it } from 'vitest';
import type { RoadSpot } from '@/lib/art/small-play';
import { RoadBand, SEEN } from './roadside';

const SPOTS: RoadSpot[] = [
  { at: [0, 0], yaw: 0 },
  { at: [0, 400], yaw: 0 },
];
const make = (fine = false) => {
  let i = 0;
  return new RoadBand(SPOTS, null, {
    fine,
    floor: () => 3,
    hold: (p) => p,
    rand: () => (i++ * 0.37) % 1,
  });
};

it('plays at the place you are nearest to, and nowhere when you are far', () => {
  const b = make();
  b.step([0, 200], 1 / 30);
  expect(b.group.visible).toBe(false);
  b.step([0, 80], 1 / 30);
  expect(b.group.visible).toBe(true);
  expect(b.play?.spot).toEqual(SPOTS[0]);
  b.step([0, 400 - SEEN + 5], 1 / 30);
  expect(b.play?.spot).toEqual(SPOTS[1]);
  b.dispose();
});

it('stands them and their things on the ground, and puts what they hold in their hands', () => {
  const b = make(true);
  const you: [number, number] = [0, 70];
  b.step(you, 1 / 30);
  expect(b.group.children).toHaveLength(3 + 5);
  let held = 0;
  for (let t = 0; t < 14; t += 1 / 30) {
    b.step(you, 1 / 30);
    b.play?.things.forEach((t, i) => {
      const g = b.group.children[3 + i];
      expect(g.position.y).toBeGreaterThan(3);
      if (t.by === null) return;
      held++;
      const kid = b.group.children[t.by].position;
      expect(g.position.distanceTo(new THREE.Vector3(...kid.toArray()))).toBeLessThan(1.6);
    });
  }
  expect(held).toBeGreaterThan(30);
  b.dispose();
});

it('sees how fast you come, and has them run in time', () => {
  const b = make();
  for (let z = 100; z > 45; z -= 1) b.step([0, z], 1 / 30);
  expect(b.play?.kids.every((k) => k.does === 'flee' || k.does === 'hide')).toBe(true);
  b.dispose();
});

it('is bigger where everybody is, and runs to the side it is told to', () => {
  const spot: RoadSpot = { at: [30, 60], yaw: 0, flee: { side: -1, off: 40 } };
  const b = new RoadBand([spot], null, { fine: false, floor: () => 0, scale: 2 });
  b.step([30, 0], 1 / 30);
  expect(b.group.children[0].scale.x).toBe(2);
  for (const o of b.group.children) {
    expect(Math.abs(o.position.x - 30)).toBeLessThan(8);
    expect(Math.abs(o.position.z - 60)).toBeLessThan(14);
  }
  for (let t = 0; t < 8; t += 1 / 30) b.step([30, 50], 1 / 30);
  for (const o of b.group.children.slice(0, 2)) expect(o.position.x).toBeLessThan(-6);
  b.dispose();
});
