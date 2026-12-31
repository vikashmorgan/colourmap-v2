import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { RALLY_TRACK } from '@/lib/art/race-track';
import { IDLE_PAD, MARS_GROUND } from '@/lib/art/space';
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

  it('makes room for the winners, and is back after them', () => {
    const own = { plume: null, film: true, party: true };
    const seen = () => [
      cars.get('ox')?.group.visible,
      pack.group.getObjectByName('start lights')?.visible,
    ];
    pack.update(newRally(RALLY_TRACK), 0, 0.03, 800);
    pack.update(null, 1, 0.03, 800, own);
    expect(seen()).toEqual([false, false]);
    pack.update(null, 2, 0.03, 800);
    expect(seen()).toEqual([true, true]);
  });

  it('gives the truck the heaviest dust', () => {
    expect(cars.get('ox')?.dust.heavy).toBeGreaterThan(cars.get('needle')?.dust.heavy ?? 9);
  });

  describe('the low trail of sand behind everyone', () => {
    const trail = () => {
      let found: THREE.Points | null = null;
      pack.group.traverse((o) => {
        if (o instanceof THREE.Points && o.userData.trail) found = o;
      });
      return (found as unknown as THREE.Points).geometry;
    };
    /** Where the puffs were born, now that everyone rode for a while as `put` says. */
    const ride = (put: (c: ReturnType<typeof newRally>['racers'][number]) => void) => {
      pack.update(null, 0, 0.03, 800);
      const r = newRally(RALLY_TRACK);
      for (const c of r.racers) {
        Object.assign(c, { speed: 100, air: false, wet: false, deck: null });
        put(c);
      }
      for (let t = 0; t < 0.6; t += 0.03) pack.update(r, t, 0.03, 800);
      const [at, look] = [trail().getAttribute('position'), trail().getAttribute('aLook')];
      const born: THREE.Vector3[] = [];
      for (let i = 0; i < at.count; i++)
        if (look.getX(i) > -1) born.push(new THREE.Vector3().fromBufferAttribute(at, i));
      return { racers: r.racers, born };
    };

    it('blows a little out from under those who wait on the grid', () => {
      const few = ride((c) => {
        c.speed = 0;
      });
      expect(few.born.length).toBeGreaterThan(few.racers.length);
      expect(ride(() => {}).born.length).toBeGreaterThan(few.born.length * 2);
    });

    it('lies low behind you and behind each of the others', () => {
      const { racers, born } = ride(() => {});
      for (const c of racers) {
        // In the pack somebody else's may lie before you: only what is nearest to you is yours.
        const far = (p: THREE.Vector3, o = c) => Math.hypot(p.x - o.pos[0], p.z - o.pos[2]);
        const own = born.filter((p) => far(p) < 6 && racers.every((o) => far(p, o) >= far(p)));
        expect(own.length, c.id).toBeGreaterThan(0);
        for (const p of own) {
          const ahead = (p.x - c.pos[0]) * Math.sin(c.yaw) + (p.z - c.pos[2]) * Math.cos(c.yaw);
          expect(ahead).toBeLessThan(0);
          expect(p.y - MARS_GROUND - RALLY_TRACK.floor(p.x, p.z)).toBeLessThan(1);
        }
      }
    });

    it('is not there in the air or on water', () => {
      expect(ride((c) => Object.assign(c, { air: true })).born).toHaveLength(0);
      expect(ride((c) => Object.assign(c, { wet: true })).born).toHaveLength(0);
    });

    it('lies on the floor of a wreck or a pipe you ride in, not on the desert under it', () => {
      const { racers, born } = ride((c) => {
        c.deck = 'ship';
        c.pos[1] += 30;
      });
      expect(born.length).toBeGreaterThan(0);
      const low = Math.min(...racers.map((c) => c.pos[1]));
      for (const p of born) expect(p.y).toBeGreaterThan(low - 4);
    });
  });
});
