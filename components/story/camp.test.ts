import * as THREE from 'three';
import { beforeAll, expect, it } from 'vitest';
import { CAMP, GAP, PEAK, startOf } from '@/lib/art/story';
import { Camp, campPosts, HOMES } from './camp';

const eye = new THREE.PerspectiveCamera();
let camp: Camp;
beforeAll(() => {
  camp = new Camp(() => -320);
});

it('stands on the sand round its fire, in few drawings', () => {
  // The crystals have their roots in the sand.
  const box = new THREE.Box3().setFromObject(camp.group);
  expect(box.min.y).toBeGreaterThan(-326);
  let drawings = 0;
  camp.group.traverse((o) => {
    if (o instanceof THREE.Mesh) drawings++;
  });
  expect(drawings).toBeGreaterThan(4);
  expect(drawings).toBeLessThan(30);
  expect(HOMES).toHaveLength(4);
});

it('has bare roofs: the crystals grow low in the sand', () => {
  const crystals: THREE.Object3D[] = [];
  camp.group.traverse((o) => {
    if (o.name === 'crystals') crystals.push(o);
  });
  expect(crystals.length).toBeGreaterThan(0);
  for (const c of crystals) expect(new THREE.Box3().setFromObject(c).max.y).toBeLessThan(-320 + 5);
});

it('burns when you are near, and costs nothing from far off', () => {
  const light = camp.group.children.find((o) => o instanceof THREE.PointLight);
  camp.update(1, true, eye);
  expect((light as THREE.PointLight).intensity).toBeGreaterThan(30);
  camp.update(2, false, eye);
  expect((light as THREE.PointLight).intensity).toBe(0);
  for (const o of camp.group.children) if (o !== light) expect(o.visible).toBe(false);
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

it("lets you walk in at the chief's door, up to his lamp, and nowhere else", () => {
  const [{ a, off, r }] = HOMES;
  const free = (d: number, side: number) => {
    const at = [
      CAMP[0] + Math.sin(a) * d + Math.cos(a) * side,
      CAMP[1] + Math.cos(a) * d - Math.sin(a) * side,
    ];
    return campPosts().every((p) => Math.hypot(p.x - at[0], p.z - at[1]) > p.r + 0.6);
  };
  for (let d = 5; d < off - 2.1; d += 0.5) expect(free(d, 0)).toBe(true);
  for (const s of [-1, 1]) {
    expect(free(off, s * (r - 2.5))).toBe(true);
    expect(free(off, s * r)).toBe(false);
  }
  expect(free(off + r, 0)).toBe(false);
});

it('is let go', () => {
  expect(() => camp.dispose()).not.toThrow();
});
