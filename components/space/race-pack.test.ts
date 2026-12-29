import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { RALLY_TRACK } from '@/lib/art/race-track';
import { IDLE_PAD } from '@/lib/art/space';
import { newRally, stepRally } from '@/lib/art/space-rally';
import { inCar, RacePack } from './race-pack';
import { CARS } from './rally-cars';

describe('the racers and what they throw up', () => {
  const cars = new Map(CARS.map((id) => [id, inCar(id)]));
  const pack = new RacePack(RALLY_TRACK, cars, 80);
  const born = () => {
    let dust: THREE.Points | null = null;
    pack.group.traverse((o) => {
      if (o instanceof THREE.Points && o.userData.dust) dust = o;
    });
    const a = (dust as unknown as THREE.Points).geometry.getAttribute('aLook');
    let n = 0;
    for (let i = 0; i < a.count; i++) if (a.getX(i) > -1) n++;
    return n;
  };

  it('waits on the grid, races, and goes back when you leave', () => {
    const grid = newRally(RALLY_TRACK).racers.find((c) => c.id === 'ox');
    const ox = cars.get('ox')?.group.position;
    expect(ox?.x).toBeCloseTo(grid?.pos[0] ?? 0);
    const r = newRally(RALLY_TRACK);
    for (let t = 0; t < 6; t += 0.03) {
      stepRally(r, IDLE_PAD, 0.03);
      pack.update(r, t, 0.03, 800);
    }
    expect(
      Math.hypot((ox?.x ?? 0) - (grid?.pos[0] ?? 0), (ox?.z ?? 0) - (grid?.pos[2] ?? 0)),
    ).toBeGreaterThan(50);
    expect(born()).toBeGreaterThan(20);
    pack.update(null, 6, 0.03, 800);
    expect(ox?.x).toBeCloseTo(grid?.pos[0] ?? 0);
    expect(born()).toBe(0);
  });

  it('leaves out whoever you race as, and has them back for the next race', () => {
    const r = newRally(RALLY_TRACK, 'ox');
    pack.update(r, 0, 0.03, 800);
    expect(cars.get('ox')?.group.visible).toBe(false);
    expect(cars.get('rust')?.group.visible).toBe(true);
    pack.update(null, 1, 0.03, 800);
    expect(cars.get('ox')?.group.visible).toBe(true);
  });

  it('gives the truck the heaviest dust', () => {
    expect(cars.get('ox')?.dust.heavy).toBeGreaterThan(cars.get('needle')?.dust.heavy ?? 9);
  });
});
