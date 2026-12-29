import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { HALF_WAY, HUNG } from '@/lib/art/neon-street';
import { type NeonStreet, neonStreet } from './neon-street';

let street: NeonStreet;
beforeAll(() => {
  // The glow is painted on a canvas, which the test page does not have.
  vi.stubGlobal(
    'Path2D',
    class {
      moveTo() {}
      lineTo() {}
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillRect() {},
    stroke() {},
  } as never);
  street = neonStreet({ sharp: 64, drops: 20 });
}, 60000);
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const meshes = () => {
  const out: THREE.Mesh[] = [];
  street.group.traverse((o) => {
    if (o instanceof THREE.Mesh) out.push(o);
  });
  return out;
};

describe('the neon street, built', () => {
  it('is a few drawings, light enough to walk through', () => {
    expect(meshes().length).toBeLessThan(30);
    const n = meshes().reduce((sum, m) => sum + (m.geometry.index?.count ?? 0) / 3, 0);
    expect(n).toBeGreaterThan(50000);
    expect(n).toBeLessThan(260000);
  });

  it('has no broken corner, and nothing solid in the way at head height', () => {
    for (const m of meshes()) {
      const p = m.geometry.attributes.position;
      let blocked = 0;
      for (let i = 0; i < p.count; i++) {
        expect(Number.isNaN(p.getX(i) + p.getY(i) + p.getZ(i))).toBe(false);
        const [x, y] = [p.getX(i), p.getY(i)];
        if (m.geometry.attributes.aBake && Math.abs(x) < 4 && y > 0.5 && y < 4) blocked++;
      }
      expect(blocked).toBe(0);
    }
  });

  it('hangs a glow at every sign, and mirrors the ground between the fronts', () => {
    const at = meshes().map((m) => m.position);
    for (const h of HUNG)
      expect(at.some((p) => p.distanceTo(new THREE.Vector3(...h.at)) < 0.2)).toBe(true);
    const ground = meshes().find((m) => (m as { isReflector?: boolean }).isReflector);
    ground?.geometry.computeBoundingBox();
    expect(ground?.geometry.boundingBox?.max.x).toBeGreaterThanOrEqual(HALF_WAY);
  });

  it('blinks as time goes by', () => {
    const glass = meshes().find((m) => m.geometry.attributes.aLit) as THREE.Mesh;
    const lit = () =>
      (glass.geometry.attributes.aLit.array as Float32Array).reduce((a, b) => a + b, 0);
    street.update(0);
    const low = lit();
    street.update(0.62 * 3.5);
    expect(lit()).not.toBe(low);
  });
});
