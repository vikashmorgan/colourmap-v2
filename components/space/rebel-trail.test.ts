import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { onTrail } from '@/lib/art/rebel-trail';
import { rebelTrail, type TrailView } from './rebel-trail';

const ground = { floor: () => 10, sinks: () => 4 };
const meshes = (v: TrailView) => {
  const out: THREE.Mesh[] = [];
  v.group.traverse((o) => {
    if (o instanceof THREE.Mesh) out.push(o);
  });
  return out;
};
let road: TrailView;
beforeAll(() => {
  road = rebelTrail(ground);
});

describe('the road, drawn', () => {
  it('is a handful of drawings, light enough for a phone', () => {
    const all = meshes(road);
    const triangles = all.reduce((n, m) => {
      const g = m.geometry as THREE.InstancedBufferGeometry;
      const each = (g.index?.count ?? g.attributes.position.count) / 3;
      return n + each * (m instanceof THREE.InstancedMesh ? m.count : 1);
    }, 0);
    expect(all.length).toBeLessThanOrEqual(12);
    expect(triangles).toBeLessThan(260_000);
  });

  it('goes down with the dunes far off, all but the rolling wire', () => {
    for (const m of meshes(road))
      expect(!!m.geometry.attributes.aSink).toBe(m.name !== 'trail-wire');
  });

  it('has its long shadows worked out, and says where the real ones are', () => {
    const bed = meshes(road).find((m) => m.name === 'trail-bed');
    const { uShade, uReal } = (bed?.material as THREE.ShaderMaterial).uniforms;
    const dark = [...uShade.value.image.data].filter((v: number) => v > 128).length;
    expect(dark).toBeGreaterThan(5000);
    road.shadeNear(1, 2, 3, 17);
    expect(uReal.value.toArray()).toEqual([1, 2, 3, 17]);
  });

  it('throws no shadows of its own when it is told not to', () => {
    const plain = rebelTrail(ground, false);
    const thrown = meshes(plain).filter((m) => m.castShadow && m.name !== 'trail-wire');
    expect(thrown).toEqual([]);
    plain.dispose();
  });

  it('rolls its wire about you, wherever you are', () => {
    const wire = meshes(road).find((m) => m.name === 'trail-wire') as THREE.InstancedMesh;
    const [x, z] = onTrail(-700);
    const m = new THREE.Matrix4();
    const at = (t: number) => {
      road.update(t, [x, z]);
      return Array.from({ length: wire.count }, (_, i) => {
        wire.getMatrixAt(i, m);
        return new THREE.Vector3().setFromMatrixPosition(m);
      });
    };
    const [a, b] = [at(3), at(3.2)];
    for (const p of a) {
      expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(330);
      expect(p.y).toBeGreaterThan(10);
    }
    expect(a[0].distanceTo(b[0])).toBeGreaterThan(1);
  });
});
