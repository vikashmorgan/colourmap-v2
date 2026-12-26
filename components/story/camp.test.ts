import * as THREE from 'three';
import { beforeAll, expect, it } from 'vitest';
import { CAMP, GAP, PEAK, startOf } from '@/lib/art/story';
import { Camp, campPosts, TENTS } from './camp';

let camp: Camp;
beforeAll(() => {
  camp = new Camp(() => -320);
});

it('stands on the sand round its fire, in few drawings', () => {
  const box = new THREE.Box3().setFromObject(camp.group);
  expect(box.min.y).toBeGreaterThan(-323);
  let drawings = 0;
  camp.group.traverse((o) => {
    if (o instanceof THREE.Mesh) drawings++;
  });
  expect(drawings).toBeGreaterThan(4);
  expect(drawings).toBeLessThan(12);
  expect(TENTS).toHaveLength(4);
});

it('burns when you are near, and costs nothing from far off', () => {
  const light = camp.group.children.find((o) => o instanceof THREE.PointLight);
  camp.update(1, true);
  expect((light as THREE.PointLight).intensity).toBeGreaterThan(30);
  camp.update(2, false);
  expect((light as THREE.PointLight).intensity).toBe(0);
  expect(camp.group.children[0].visible).toBe(false);
});

it('leaves the way in, the way out to the rocks and the view of the mountain free', () => {
  // All but the fire itself.
  const [, ...stands] = campPosts();
  const clear = (a: [number, number], b: [number, number]) => {
    for (let u = 0; u <= 1; u += 0.01) {
      const [x, z] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
      for (const p of stands) expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(p.r + 0.6);
    }
  };
  clear(startOf('camp').at, startOf('gap').at);
  clear([CAMP[0], CAMP[1] + 4], GAP);
  const far = Math.hypot(PEAK[0] - CAMP[0], PEAK[1] - CAMP[1]);
  clear(CAMP, [
    CAMP[0] + ((PEAK[0] - CAMP[0]) / far) * 40,
    CAMP[1] + ((PEAK[1] - CAMP[1]) / far) * 40,
  ]);
});

it('is let go', () => {
  expect(() => camp.dispose()).not.toThrow();
});
