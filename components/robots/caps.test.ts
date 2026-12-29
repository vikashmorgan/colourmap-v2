import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { hairTriangles } from '@/components/dali/fur';
import { stuffs } from '@/components/mothership/tailor';
import { buildHat, type HatKind } from './hats';
import { robotHead } from './head';

const mats = stuffs(null);
const parts = (kind: HatKind, fine = true) =>
  buildHat(kind, mats, fine).children.map((c) => c.userData.part as string);
const triangles = (o: THREE.Object3D) => {
  let n = 0;
  o.traverse((m) => {
    if (m instanceof THREE.Mesh) n += (m.geometry.index?.count ?? 0) / 3;
  });
  return n;
};

describe('the caps and the fur hats', () => {
  it('has a lit lamp on the miner’s helmet and nowhere else', () => {
    expect(parts('miner')).toContain('hat glow');
    for (const kind of ['peaked', 'side', 'budenovka', 'ushanka', 'siberian'] as const)
      expect(parts(kind)).not.toContain('hat glow');
  });

  it('has fur only on the fur hats, and far less of it on a phone', () => {
    expect(parts('peaked')).not.toContain('hat fur');
    for (const kind of ['ushanka', 'siberian'] as const) {
      expect(parts(kind)).toContain('hat fur');
      const [full, phone] = [true, false].map((fine) => triangles(buildHat(kind, mats, fine)));
      expect(phone).toBeLessThan(full * 0.6);
      expect(phone).toBeLessThan(hairTriangles(10000, true));
    }
  });

  it('has the miners’ pickaxes behind the star of the officer’s cap, on the cloth', () => {
    const hat = buildHat('peaked', mats, true);
    hat.updateMatrixWorld(true);
    // From in front: metal to both sides over the star, where only cloth would be.
    const metal = hat.children.filter((c) => c.userData.part === 'hat metal');
    const look = (x: number, y: number) =>
      new THREE.Raycaster(new THREE.Vector3(x, y, 2), new THREE.Vector3(0, 0, -1));
    const first = (o: THREE.Object3D[], x: number, y: number) =>
      look(x, y).intersectObjects(o, true)[0]?.point.z;
    const over = (side: number) =>
      Array.from({ length: 40 }, (_, i) => 0.06 + i * 0.002).flatMap((y) => {
        const [pick, all] = [first(metal, side * 0.04, y), first([hat], side * 0.04, y)];
        return pick !== undefined && pick === all ? [y] : [];
      });
    expect(over(-1).length).toBeGreaterThan(1);
    expect(over(1).length).toBeGreaterThan(1);
  });

  it('hangs its flaps where the ears would be', () => {
    const low = (hat: HatKind) =>
      new THREE.Box3().setFromObject(buildHat(hat, mats, false), true).min.y;
    expect(low('siberian')).toBeLessThan(-0.15);
    expect(low('ushanka')).toBeGreaterThan(-0.06);
    const head = (ears?: 'shell') =>
      robotHead(
        { skull: 'block', face: 'lone', tone: 'ochre', hat: 'siberian', ears },
        null,
        false,
      );
    expect(triangles(head('shell').group)).toBe(triangles(head().group));
  });
});
