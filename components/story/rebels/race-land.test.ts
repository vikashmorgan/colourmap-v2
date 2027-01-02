import * as THREE from 'three';
import { expect, it, vi } from 'vitest';
import { rideWorld } from '@/components/ride/world';
import { LONG, onLine, POND, START_S } from '@/lib/art/gang-race';
import { inChannel } from '@/lib/art/race-channel';
import { digLand, raceLand } from './race-land';

vi.setConfig({ testTimeout: 90_000 });

it('stands along the line: a lake with its crocodiles, the camp, the station, and nothing on the way', () => {
  const world = rideWorld({ hours: false, open: inChannel });
  const flat = world.ground.floor(...onLine(2300, 22).at);
  const dug = digLand(world, false);
  // The side of the channel stands where the desert was flat.
  expect(world.ground.floor(...onLine(2300, 22).at)).toBeGreaterThan(flat + 4);
  expect(world.ground.floor(...onLine(2300).at)).toBeCloseTo(dug.bed(2300), 1);
  const land = raceLand(world, dug, new THREE.Texture(), false);
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(POND.x, 20, POND.z + 60);
  land.update(1, camera);
  const lake = land.group.children.find(
    (o) => o.position.x === POND.x && o.position.z === POND.z,
  ) as THREE.Group;
  const crocs = lake.children.slice(2).map((c) => c.position.clone());
  expect(crocs).toHaveLength(4);
  land.update(4, camera);
  lake.children.slice(2).forEach((c, i) => {
    expect(c.position.distanceTo(crocs[i])).toBeGreaterThan(1);
    expect(Math.hypot(c.position.x, c.position.z)).toBeLessThan(POND.r);
  });
  // Whoever rides the line is pushed aside by nothing of ours.
  let pushed = 0;
  for (let s = START_S; s < LONG; s += 6) {
    const { at } = onLine(s);
    const p = world.land.hold([...at], 1.2, world.land.floor(...at));
    if (Math.hypot(p[0] - at[0], p[1] - at[1]) > 0.5) pushed++;
  }
  expect(pushed).toBe(0);
  land.dispose();
  world.ground.dispose();
});
