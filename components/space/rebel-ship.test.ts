import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { hallFloor, SHIP_HALL } from '@/lib/art/faction-towns';
import { rebelShip, SHIP, shellAt } from './rebel-ship';
import { TownForge } from './town-kit';

const f = new TownForge(
  { sand: '#cfc6b8', copper: '#9c5a34', burnt: '#5d3a28', iron: '#2c1d15' },
  { neon: ['#ffb765', 1.7], window: ['#f09a3e', 1.05], deep: ['#8a4517', 0.9] },
);
rebelShip(f);
const box = new THREE.Box3();
const ship = f.finish(new THREE.Vector3(0, 1, 0), [], [], new THREE.MeshBasicMaterial());
ship.traverse((o) => {
  if (o instanceof THREE.Mesh) box.expandByObject(o);
});

describe('the Rebels’ ship', () => {
  it('lies half in the sand: its nose deep under it, its arms high over it', () => {
    expect(SHIP.nose.y).toBeLessThan(-20);
    expect(box.min.y).toBeLessThan(-20);
    expect(box.max.y).toBeGreaterThan(35);
  });

  it('is a wide V that opens toward the town', () => {
    expect(box.max.z - box.min.z).toBeGreaterThan(150);
    expect(box.min.x).toBeLessThan(SHIP.hall.mouth);
    expect(SHIP.nose.x).toBeGreaterThan(SHIP.hall.end);
  });

  it('has room to stand up in its hall, lower toward the control room', () => {
    expect(shellAt(SHIP.hall.mouth)).toBeGreaterThan(shellAt(SHIP.hall.end));
    expect(shellAt(SHIP.hall.mouth)).toBeGreaterThan(6);
  });

  it('has its floor where your feet are, in the hall and up in the control room', () => {
    ship.updateMatrixWorld(true);
    for (const [x, z] of [
      [140, 3],
      [148, -4],
      [154, 5],
    ]) {
      const down = new THREE.Raycaster(new THREE.Vector3(x, 1.2, z), new THREE.Vector3(0, -1, 0));
      expect(1.2 - down.intersectObject(ship)[0].distance, `at ${x}`).toBeCloseTo(
        hallFloor(x, z),
        1,
      );
    }
    expect(hallFloor(100, 2)).toBe(0);
    expect(hallFloor(140, 30)).toBe(0);
  });

  it('lies where the plan keeps the sand level for it', () => {
    for (const x of [SHIP.hall.mouth, SHIP.hall.end])
      expect(Math.hypot(x - SHIP_HALL.x, SHIP.hall.z - SHIP_HALL.z)).toBeLessThan(SHIP_HALL.r);
  });
});
