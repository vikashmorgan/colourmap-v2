import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { besideRail, CAR, DECK, RAIL_STOPS, RAIL_TRAINS, trainAt } from '@/lib/art/mars-rail';
import { carOf, marsRail } from './mars-rail';

const view = marsRail();
const find = (key: string) => {
  const out: THREE.Object3D[] = [];
  view.group.traverse((o) => {
    if (o.userData[key]) out.push(o);
  });
  return out;
};
const cars = () => find('cars') as THREE.InstancedMesh[];
/** How many cars are drawn, near or far: one mesh of each kind tells. */
const drawn = (coarse: boolean) =>
  (['loco', 'coach', 'hopper', 'tank'] as const).reduce(
    (n, k) =>
      n + (cars().find((m) => m.userData.cars === k && m.userData.coarse === coarse)?.count ?? 0),
    0,
  );

describe('the high railway, drawn', () => {
  it('builds a hall at every stop', () => {
    expect(find('stop').map((o) => o.userData.stop)).toEqual(RAIL_STOPS.map((s) => s.id));
  });

  it('leads and ends every train with a locomotive, people or ore between', () => {
    for (const kind of ['people', 'ore'] as const) {
      const all = Array.from({ length: CAR.count }, (_, i) => carOf(kind, i));
      expect([all[0], all[CAR.count - 1]]).toEqual(['loco', 'loco']);
      expect(all.slice(1, -1).includes('coach')).toBe(kind === 'people');
    }
  });

  it('draws the cars near you whole and the rest simply, never one twice', () => {
    const eye = new THREE.PerspectiveCamera();
    eye.position.set(...besideRail(trainAt(RAIL_TRAINS[0], 30), 60, 20));
    view.update(30, eye);
    expect(drawn(false)).toBeGreaterThanOrEqual(CAR.count);
    expect(drawn(true)).toBeGreaterThan(0);
    expect(drawn(false) + drawn(true)).toBe(RAIL_TRAINS.length * CAR.count);
  });

  it('sets the cars down on their own track', () => {
    view.update(55);
    const m = new THREE.Matrix4();
    const mesh = cars().find((c) => c.userData.cars === 'loco' && !c.userData.coarse);
    (mesh as THREE.InstancedMesh).getMatrixAt(0, m);
    const at = new THREE.Vector3().setFromMatrixPosition(m);
    const s = trainAt(RAIL_TRAINS[0], 55);
    const near = Math.min(
      ...Array.from({ length: 400 }, (_, i) =>
        at.distanceTo(new THREE.Vector3(...besideRail(s - 200 + i, DECK.track, 0))),
      ),
    );
    expect(near).toBeLessThan(1.5);
  });

  it('rides the two lifts of a stop up and down, one against the other', () => {
    const [mesh] = find('lifts') as THREE.InstancedMesh[];
    const high = (i: number, t: number) => {
      view.update(t);
      const m = new THREE.Matrix4();
      mesh.getMatrixAt(i, m);
      return m.elements[13];
    };
    const ride = Array.from({ length: 26 }, (_, t) => [high(0, t), high(1, t)]);
    expect(Math.max(...ride.map((r) => r[0])) - Math.min(...ride.map((r) => r[0]))).toBeGreaterThan(
      90,
    );
    for (const [a, b] of ride) expect(a + b).toBeCloseTo(ride[0][0] + ride[0][1], 0);
  });
});
