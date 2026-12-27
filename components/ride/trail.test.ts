import * as THREE from 'three';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AIR } from '@/components/space/mars-air';
import { REBEL_TOWN } from '@/lib/art/faction-towns';
import { onTrail, STOPS, TRAIL } from '@/lib/art/rebel-trail';
import { newArrival } from '@/lib/art/trail-arrival';
import { RideTrail, type TrailEvent } from './trail';

const ground = { floor: () => 10, sinks: () => 4 };
const DT = 1 / 30;
let trail: RideTrail;
beforeAll(() => {
  trail = new RideTrail(ground, null, 17);
}, 30000);
afterAll(() => trail.dispose());
beforeEach(() => {
  Object.assign(trail.arrival, newArrival());
});

function ride(from: number, to: number, off = 0) {
  const out: TrailEvent[] = [];
  for (let x = from; x < to; x += 26 * DT)
    out.push(...trail.step(x / 26, DT, onTrail(x, off), 10, false));
  return out;
}
const lights = () => ({
  scene: new THREE.Scene(),
  sun: new THREE.DirectionalLight(),
  sky: new THREE.HemisphereLight(),
});

describe('the road in the ride', () => {
  it('tells when to fetch the town, when the guitar plays, and when the town opens', () => {
    expect(ride(-700, -190)).toEqual(['near', 'sting', 'enter']);
  });

  it('draws the camera back from behind you to the whole skyline', () => {
    const you = { at: new THREE.Vector3(1, 15, 2), look: new THREE.Vector3(9, 13, 2), fov: 58 };
    expect(trail.shot(you, 1.8)).toBeNull();
    ride(-402, -390);
    const first = trail.shot(you, 1.8);
    ride(-390, -310);
    const [wide, narrow] = [trail.shot(you, 1.8), trail.shot(you, 0.46)];
    const gone = (p?: THREE.Vector3) => p?.distanceTo(you.at) ?? 0;
    expect(gone(first?.at)).toBeLessThan(gone(wide?.at) * 0.2);
    const [x, z] = onTrail(TRAIL.wide - 2, -7);
    expect(Math.hypot((wide?.at.x ?? 0) - x, (wide?.at.z ?? 0) - z)).toBeLessThan(1);
    expect(wide?.fov).toBeCloseTo(40, 0);
    // A phone held upright needs a wider lens for the same skyline.
    expect(narrow?.fov).toBeGreaterThan(50);
  });

  it('brings the evening down and lays the town down with the dunes from afar', () => {
    const camera = new THREE.PerspectiveCamera(58, 1.6);
    const town = trail.group.children[1];
    const at = (x: number, hour = 1) => {
      const l = lights();
      l.sun.intensity *= hour;
      const p = onTrail(x);
      camera.position.set(p[0], 12, p[1]);
      trail.light(p, camera, l);
      return { dusk: AIR.uDusk.value, sun: l.sun.intensity, y: town.position.y };
    };
    const [far, near] = [at(-1000), at(-210)];
    expect(far.dusk).toBe(0);
    expect(near.dusk).toBeGreaterThan(0.9);
    expect(near.sun).toBeLessThan(far.sun);
    // The sun it is given is the hour's: the evening of the town comes on top of it.
    expect(at(-210, 0.4).sun).toBeCloseTo(near.sun * 0.4);
    expect(near.y - far.y).toBeCloseTo(4);
  });

  it('draws the road and its people only where you can see them', () => {
    const [road, , , nomad, hunter] = trail.group.children;
    trail.step(1, DT, onTrail(STOPS.bell.x), 10, false);
    expect([road.visible, nomad.visible, hunter.visible]).toEqual([true, true, false]);
    trail.step(1, DT, [REBEL_TOWN.x - 2400, REBEL_TOWN.z], 10, false);
    expect([road.visible, nomad.visible]).toEqual([false, false]);
  });

  it('keeps the last stretch quiet', () => {
    expect(trail.quiet(onTrail(-450))).toBe(true);
    expect(trail.quiet(onTrail(-800))).toBe(false);
    expect(trail.quiet(onTrail(-450, 90))).toBe(false);
  });
});
