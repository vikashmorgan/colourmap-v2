import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FORECOURT } from '@/lib/art/lone-buildings';
import { loneBuildings } from './lone-buildings';
import { pipelines } from './red-lamp-forecourt';

describe('before the door of the Red Lamp Station', () => {
  it('sends pipelines left and right, and they leak on their way', () => {
    // Everything that builds is only counted here.
    const made: string[] = [];
    const forge: unknown = new Proxy(
      {},
      {
        get:
          (_o, name: string) =>
          (...args: unknown[]) => {
            made.push(name);
            for (const a of args) if (typeof a === 'function') a(0);
            return new THREE.Group();
          },
      },
    );
    const leaks = pipelines(forge as Parameters<typeof pipelines>[0], 200);
    expect(made.length).toBeGreaterThan(50);
    expect(leaks.some((l) => l.at.x < -40)).toBe(true);
    expect(leaks.some((l) => l.at.x > 40)).toBe(true);
    for (const l of leaks) expect(Math.abs(l.at.x)).toBeLessThan(210);
  });

  it('keeps the station’s own plan: two pumps under the roof, before the door', () => {
    const { roof, pumps } = FORECOURT;
    const view = loneBuildings(0, ['station']);
    const house = view.group.getObjectByName('lone-station') as THREE.Group;
    house.position.set(0, 0, 0);
    house.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(house);
    for (const [x, z] of pumps) {
      expect(Math.abs(x - roof.x)).toBeLessThan(roof.wide);
      expect(z).toBeLessThan(b.max.z);
    }
    // It builds the whole station, which a slow machine takes its time for.
  }, 60_000);
});
