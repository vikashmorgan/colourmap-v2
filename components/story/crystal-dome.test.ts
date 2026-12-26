import * as THREE from 'three';
import { expect, it } from 'vitest';
import { crystalDomes, DOOR, type Dome, domeParts, hangingShards } from './crystal-dome';

const dome: Dome = {
  at: new THREE.Vector3(30, 2, -8),
  turn: 1,
  r: 10,
  tall: 1.1,
  fine: 3,
  seed: 2,
};

it('is the same dome every time, about as wide and high as asked', () => {
  const { panes, edges } = domeParts(dome);
  expect(domeParts(dome).panes).toEqual(panes);
  const box = new THREE.Box3().setFromPoints(edges.flat());
  expect(box.max.y).toBeGreaterThan(10);
  expect(box.max.y).toBeLessThan(13);
  expect(box.max.z - box.min.z).toBeGreaterThan(18);
  expect(box.max.z - box.min.z).toBeLessThan(22);
});

it('is open at its door, and a few of its panes are broken', () => {
  const { panes, edges } = domeParts(dome);
  for (const t of panes) {
    const m = t[0]
      .clone()
      .add(t[1])
      .add(t[2])
      .divideScalar(3 * dome.r);
    expect(m.x > 0.4 && Math.abs(m.z) < DOOR.wide && m.y < DOOR.high).toBe(false);
  }
  // Were every pane there, each would share its three edges with its neighbours.
  expect(panes.length * 1.5).toBeLessThan(edges.length);
  expect(panes.length).toBeGreaterThan(60);
});

it('draws every edge of the frame once', () => {
  const key = (v: THREE.Vector3) =>
    v
      .toArray()
      .map((n) => n.toFixed(2))
      .join();
  const seen = domeParts(dome).edges.map((e) => e.map(key).sort().join('/'));
  expect(new Set(seen).size).toBe(seen.length);
});

it('cuts all the domes as one drawing, standing where they are put, every face whole', () => {
  const m = crystalDomes([dome, { ...dome, at: new THREE.Vector3(-30, 0, 0), r: 4, fine: 1 }]);
  const box = new THREE.Box3().setFromObject(m);
  expect(box.max.x).toBeGreaterThan(38);
  expect(box.min.x).toBeLessThan(-33);
  const n = m.geometry.attributes.normal;
  for (let i = 0; i < n.count; i++)
    expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i))).toBeCloseTo(1, 3);
});

it('hangs its shards in a ring round nothing', () => {
  const p = hangingShards(16, 6, 2.6).geometry.attributes.position;
  let near = Infinity;
  for (let i = 0; i < p.count; i++) near = Math.min(near, Math.hypot(p.getX(i), p.getZ(i)));
  expect(near).toBeGreaterThan(4);
});
