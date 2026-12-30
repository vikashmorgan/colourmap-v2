import * as THREE from 'three';
import { expect, it } from 'vitest';
import { PIER, PLANKS, RAFTS } from '@/lib/art/jack-float';
import { floats } from './float';

const triangles = (o: THREE.Object3D) => {
  let n = 0;
  o.traverse((m) => {
    if (m instanceof THREE.Mesh) {
      const g = m.geometry as THREE.BufferGeometry;
      n += (g.index?.count ?? g.attributes.position.count) / 3;
    }
  });
  return n;
};

it('lays planks at one height on every platform and on the jetty, with posts in the water', () => {
  const g = floats(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), false);
  g.updateMatrixWorld(true);
  const down = new THREE.Raycaster();
  const height = (x: number, z: number) => {
    down.set(new THREE.Vector3(x, PLANKS + 0.4, z), new THREE.Vector3(0, -1, 0));
    return down.intersectObject(g, true)[0]?.point.y ?? Number.NaN;
  };
  for (const r of RAFTS) expect(Math.abs(height(r.x, r.z) - PLANKS)).toBeLessThan(0.15);
  // Between two planks there may be a gap; not between two of three.
  const jetty = [0, 0.11, 0.23].map((d) => height(PIER.x, 20 + d));
  expect(jetty.some((y) => Math.abs(y - PLANKS) < 0.15)).toBe(true);
  expect(new THREE.Box3().setFromObject(g).min.y).toBeLessThan(0);
  expect(triangles(g)).toBeLessThan(120_000);
});
