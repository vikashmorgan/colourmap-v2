import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_ARCH } from '@/lib/art/mars-city';
import { PIER, worksSolid } from '@/lib/art/pulse-works';
import { Forge } from './copper';
import { triumphGate } from './triumph-gate';

const made = (coarse: boolean) => {
  const f = new Forge(coarse);
  triumphGate(f);
  const g = f.finish(
    new THREE.Vector3(1, 0.3, 0),
    [],
    [],
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
  );
  g.updateMatrixWorld(true);
  return { g, f };
};

describe('the triumphal arch of the works', () => {
  const { g, f } = made(false);
  const through = (y: number, z: number) =>
    new THREE.Raycaster(new THREE.Vector3(-300, y, z), new THREE.Vector3(1, 0, 0)).intersectObject(
      g,
      true,
    ).length === 0;

  it('opens along the way you fly, round at the top', () => {
    expect(through(60, 0)).toBe(true);
    expect(through(MARS_ARCH.high - 8, 0)).toBe(true);
    expect(through(MARS_ARCH.high - 8, MARS_ARCH.half - 6)).toBe(false);
    expect(through(MARS_ARCH.high + 20, 0)).toBe(false);
    expect(through(60, MARS_ARCH.half + PIER.deep / 2)).toBe(false);
  });

  it('is open to you where it looks open', () => {
    const solids = worksSolid(0, MARS_ARCH).filter((s) => ['pier', 'arch'].includes(s.tag));
    const { half, high } = MARS_ARCH;
    const inside = (y: number, z: number) =>
      solids.some(
        (s) => s.kind === 'box' && y > s.min[1] && y < s.max[1] && z > s.min[2] && z < s.max[2],
      );
    for (let a = 0.1; a < Math.PI; a += 0.2) {
      const at = (r: number): [number, number] => [high - half + Math.sin(a) * r, Math.cos(a) * r];
      expect(inside(...at(half * 0.8))).toBe(false);
      expect(inside(...at(half * 1.16))).toBe(Math.sin(a) * 1.16 < 1);
    }
  });

  it('keeps the round windows, the lamps and the pulse of the old gate', () => {
    expect(f.spills.length).toBeGreaterThan(20);
    expect(g.children.some((c) => c.userData.pulse)).toBe(true);
    expect(g.children.some((c) => c.userData.light)).toBe(true);
  });

  it('has a far copy a good deal lighter', () => {
    const count = (o: THREE.Object3D) => {
      let n = 0;
      o.traverse((c) => {
        if (c instanceof THREE.Mesh) n += (c.geometry.index?.count ?? 0) / 3;
      });
      return n;
    };
    expect(count(made(true).g)).toBeLessThan(count(g) * 0.35);
    expect(count(g)).toBeLessThan(70_000);
  });
});
