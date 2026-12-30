import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { STORM_EVERY, STORM_LAST } from '@/lib/art/mars-light';
import { MARS_MOON } from '@/lib/art/mars-ring';
import { MARS_GROUND, marsDishSpots } from '@/lib/art/space';
import { AIR } from './mars-air';
import { type MarsLot, marsGate, marsWorld } from './mars-props';
import { Slices } from './slices';

describe('the Mars props', () => {
  // The whole of Mars takes seconds to build, so every test looks at the same one.
  let w: ReturnType<typeof marsWorld>;
  beforeAll(() => {
    w = marsWorld();
  }, 180_000);

  it('is the same Mars built a little at a time, in pieces small enough for a frame', () => {
    const slices = new Slices(marsWorld);
    let turns = 0;
    let longest = 0;
    let all = 0;
    for (; !slices.done; turns++) {
      const t = performance.now();
      slices.next();
      const took = performance.now() - t;
      longest = Math.max(longest, took);
      all += took;
    }
    // A new part of Mars that is not handed to `later` shows up here as one long piece.
    expect(turns).toBeGreaterThan(400);
    expect(longest).toBeLessThan(all / 8);
    // What stands in it, whatever the order: each shape by its size and the light worked out for it.
    const tell = (g: THREE.Object3D) => {
      const out: string[] = [];
      g.traverse((o) => {
        const { position, aBake } = (o as THREE.Mesh).geometry?.attributes ?? {};
        let light = 0;
        for (let i = 0; aBake && i < aBake.count; i += 37)
          light += aBake.getX(i) + aBake.getY(i) * 3 + aBake.getZ(i) * 7;
        out.push(`${o.type} ${position?.count ?? 0} ${light.toFixed(2)} ${o.children.length}`);
      });
      return out.sort();
    };
    expect(tell(slices.finish().group)).toEqual(tell(w.group));
  }, 180_000);

  it('hands over what only one race sees, or neither, to be made when it is wanted', () => {
    const lots = new Map<MarsLot, () => THREE.Group>();
    const count = (g: THREE.Object3D) => {
      let n = 0;
      g.traverse(() => n++);
      return n;
    };
    const few = marsWorld((lot, make) => lots.set(lot, make));
    expect([...lots.keys()].sort()).toEqual(['canyonLand', 'rallyLand', 'wide']);
    const before = count(few.group);
    expect(before).toBeLessThan(count(w.group));
    // It lives without them, and with them it is all of Mars.
    few.update(3, new THREE.PerspectiveCamera());
    for (const make of lots.values()) {
      const n = count(few.group);
      const own = make();
      expect(own.parent).toBe(few.group);
      expect(count(few.group)).toBeGreaterThan(n + 1);
    }
    expect(count(few.group)).toBe(count(w.group));
    few.update(4, new THREE.PerspectiveCamera());
  }, 180_000);

  it('shows the other place inside the gate', () => {
    for (const to of ['mars', 'space'] as const) {
      const g = marsGate(to);
      expect(g.userData.gateTo).toBe(to);
      let window: string | null = null;
      g.traverse((o) => {
        if (o.userData.window) window = o.userData.window;
      });
      expect(window).toBe(to);
      (g.userData.tick as (t: number) => void)(1);
    }
  });

  it('lays the desert at the floor, every dish of the fields, and a moon in the sky', () => {
    let desert: THREE.Object3D | null = null;
    let dishes = 0;
    let moon: THREE.Object3D | null = null;
    w.group.traverse((o) => {
      if (o.userData.desert) desert = o;
      if (o instanceof THREE.InstancedMesh && o.userData.dishes) dishes = o.count;
      if (o.userData.moon) moon = o;
    });
    expect((desert as THREE.Object3D | null)?.position.y).toBe(MARS_GROUND);
    expect(dishes).toBe(marsDishSpots().length);
    expect((moon as THREE.Object3D | null)?.position.toArray()).toEqual(MARS_MOON.at);
    // Nothing on the desert floor rises above where you may fly.
    const top = new THREE.Box3().setFromObject(desert as unknown as THREE.Object3D).max.y;
    expect(top).toBeLessThanOrEqual(MARS_GROUND);
    w.update(1);
  });

  it('puts everything in the one Mars air: a sky, mesas, a far town, rocks and dust devils', () => {
    const seen = new Set<string>();
    w.group.traverse((o) => {
      for (const k of ['sky', 'mesas', 'farTown', 'boulders', 'devils'])
        if (o.userData[k]) seen.add(k);
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.Material;
      // Nothing solid is left in the scene's plain fog, or its edge would show against the sky.
      if (m instanceof THREE.MeshLambertMaterial || m instanceof THREE.MeshStandardMaterial)
        expect(m.userData.air).toBe(true);
    });
    expect(seen.size).toBe(5);
  });

  it('has the mounds standing in the desert', () => {
    expect(w.group.getObjectByName('mounds')).toBeDefined();
  });

  it('thickens the air when the storm comes', () => {
    w.update(1);
    expect(AIR.uStorm.value).toBe(0);
    w.update(STORM_EVERY - STORM_LAST / 2);
    expect(AIR.uStorm.value).toBeCloseTo(1);
    expect(AIR.uAirT.value).toBe(STORM_EVERY - STORM_LAST / 2);
  });
});
