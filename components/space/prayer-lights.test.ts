import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MONKS, PRAYER_PLACES } from '@/lib/art/monks';
import { drift } from '@/lib/art/rebel-plan';
import { prayerPlaces } from './prayer-lights';
import { TownForge } from './town-kit';

const f = new TownForge(
  { sand: '#fff', copper: '#fff', burnt: '#fff', iron: '#fff' },
  { neon: ['#fff', 1], window: ['#fff', 1], deep: ['#fff', 1] },
);
prayerPlaces(f);
const named = (name: string) => {
  const all: THREE.Object3D[] = [];
  for (const o of f.alive) o.traverse((m) => m.name === name && all.push(m));
  return all;
};

describe('what stands round the monks', () => {
  it('has a ring of neon for each on the ground, and one on end behind each place', () => {
    const [glow] = named('neon glow') as THREE.InstancedMesh[];
    expect(glow.count).toBe(MONKS.length + PRAYER_PLACES.length);
    const [m, up] = [new THREE.Matrix4(), new THREE.Vector3()];
    const lying: THREE.Vector3[] = [];
    for (let i = 0; i < glow.count; i++) {
      glow.getMatrixAt(i, m);
      up.setFromMatrixColumn(m, 2);
      if (Math.abs(up.y) > 0.9) lying.push(new THREE.Vector3().setFromMatrixPosition(m));
    }
    expect(lying).toHaveLength(MONKS.length);
    // Each round its monk, just over the sand as it lies there.
    lying.forEach((at, i) => {
      const { x, z } = MONKS[i];
      expect(Math.hypot(at.x - x, at.z - z)).toBeLessThan(0.01);
      expect(at.y - drift(x, z)).toBeGreaterThan(0.05);
      expect(at.y - drift(x, z)).toBeLessThan(0.3);
    });
  });

  it('has a flame on every candle, all of them in two drawings', () => {
    const want = PRAYER_PLACES.reduce((s, p) => s + p.candles, 0);
    const [group] = named('candles');
    expect(group.children).toHaveLength(2);
    const [sticks, flames] = group.children as [THREE.InstancedMesh, THREE.Mesh];
    expect(sticks.count).toBe(want);
    const at = (flames.geometry as THREE.InstancedBufferGeometry).attributes.aAt;
    expect(at.count).toBe(want);
    const [m, p] = [new THREE.Matrix4(), new THREE.Vector3()];
    for (let i = 0; i < want; i++) {
      sticks.getMatrixAt(i, m);
      p.set(0, 0.93, 0).applyMatrix4(m);
      expect(p.distanceTo(new THREE.Vector3(at.getX(i), at.getY(i), at.getZ(i)))).toBeLessThan(
        1e-4,
      );
    }
  });

  it('lights the sand there', () => {
    for (const { x, z } of MONKS)
      expect(f.spills.some((s) => Math.hypot(s.at.x - x, s.at.z - z) < s.reach)).toBe(true);
  });
});
