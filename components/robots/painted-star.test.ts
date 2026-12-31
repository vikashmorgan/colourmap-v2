import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { paintStar, solidStars } from './painted-star';

const box = (w: number, h: number, d: number, z = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
  m.position.set(0, 0.3, z);
  return m;
};
const chestOf = (...what: THREE.Object3D[]) => {
  const chest = new THREE.Group();
  chest.add(...what);
  chest.position.set(1, 2, 3);
  chest.rotation.y = 0.6;
  return chest;
};
const sizeOf = (m: THREE.Mesh) => {
  m.geometry.computeBoundingBox();
  return m.geometry.boundingBox as THREE.Box3;
};
/** The places paint was put on. */
const depths = (m: THREE.Mesh) => {
  const at = m.geometry.getAttribute('position');
  return Array.from((m.geometry.index as THREE.BufferAttribute).array, (i) => at.getZ(i));
};

describe('the painted star', () => {
  it('lies on the front of the chest, or on its back, big and in the middle', () => {
    for (const [place, way] of [
      ['chest', 1],
      ['back', -1],
    ] as const) {
      const star = paintStar(chestOf(box(1, 1, 0.4)), [], place, null, false);
      if (!star) throw new Error('no star');
      for (const z of depths(star)) expect(z * way).toBeCloseTo(0.2, 1);
      const { min, max } = sizeOf(star);
      expect(min.x + max.x).toBeCloseTo(0);
      expect(max.x - min.x).toBeGreaterThan(0.3);
    }
  });

  it('is painted on what is outermost, and never on the arms', () => {
    const arm = box(2, 2, 2);
    const star = paintStar(
      chestOf(box(1, 1, 0.4), box(1, 1, 0.1, 0.25), arm),
      [arm],
      'chest',
      null,
      false,
    );
    if (!star) throw new Error('no star');
    for (const z of depths(star)) expect(z).toBeCloseTo(0.3, 1);
  });

  it('leaves a gap where there is nothing to paint on', () => {
    expect(paintStar(chestOf(), [], 'back', null, false)).toBeNull();
    const half = box(0.4, 1, 0.4);
    half.position.x = 0.2;
    const star = paintStar(chestOf(half), [], 'chest', null, false);
    if (!star) throw new Error('no star');
    const at = star.geometry.getAttribute('position');
    for (const i of (star.geometry.index as THREE.BufferAttribute).array)
      expect(at.getX(i)).toBeGreaterThan(-0.001);
  });

  it('is in worn paint: whole in places, gone in others, and nothing in the corners', () => {
    const star = paintStar(chestOf(box(1, 1, 0.4)), [], 'back', null, false);
    const { map } = star?.material as THREE.MeshStandardMaterial;
    const { data, width } = map?.image as { data: Uint8Array; width: number };
    const alpha = (x: number, y: number) => data[(y * width + x) * 4 + 3];
    expect(alpha(2, 2)).toBe(0);
    expect(alpha(width - 3, width - 3)).toBe(0);
    const middle = Array.from({ length: 60 * 60 }, (_, i) =>
      alpha(width / 2 - 30 + (i % 60), width / 2 - 30 + Math.floor(i / 60)),
    );
    expect(Math.max(...middle)).toBeGreaterThan(200);
    expect(Math.min(...middle)).toBeLessThan(40);
  });

  it('is on the metal under an open jacket, and on the cloth of a shut one', () => {
    const front = (kind: 'padded' | 'parade') => {
      const d = rebelRobot('plain', null, { star: 'chest', body: 'shield', army: { kind } }, false);
      let far = 0;
      d.chest.traverse((o) => {
        if (o instanceof THREE.Mesh && o.userData.part === 'painted star')
          far = Math.max(...depths(o));
      });
      return far;
    };
    expect(front('padded')).toBeGreaterThan(0.1);
    expect(front('parade')).toBeGreaterThan(0.1);
    expect(front('parade')).not.toBeCloseTo(front('padded'), 3);
  });

  it('keeps all five points on a back, so that it never looks crooked', () => {
    const star = paintStar(chestOf(box(1, 1, 0.4)), [], 'back', null, false);
    const { map } = star?.material as THREE.MeshStandardMaterial;
    const { data, width } = map?.image as { data: Uint8Array; width: number };
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const seen = [0.5, 0.6, 0.7, 0.8].filter((r) => {
        const [x, y] = [Math.sin(a), Math.cos(a)].map((n) =>
          Math.round(((n * r + 1) / 2) * (width - 1)),
        );
        return data[(y * width + x) * 4 + 3] > 120;
      });
      expect(seen.length, `point ${k}`).toBeGreaterThan(2);
    }
  });

  it('lies on the hair of a fur, not under it', () => {
    const fur = box(1, 1, 0.5);
    fur.userData.part = 'army fur';
    const star = paintStar(chestOf(box(1, 1, 0.4), fur), [], 'back', null, false);
    if (!star) throw new Error('no star');
    for (const z of depths(star)) expect(-z).toBeGreaterThan(0.23);
  });

  it('is a thing of its own on a body drawn as one shape', () => {
    const chest = chestOf(box(1, 1, 0.4));
    const star = paintStar(chest, [], 'back', null, false);
    if (!star) throw new Error('no star');
    const before = star.geometry.index?.count ?? 0;
    solidStars(chest, 0.02);
    expect(star.geometry.index?.count).toBeLessThan(before);
    expect(star.geometry.index?.count).toBeGreaterThan(before / 3);
    expect(star.userData.cell).toBe(0.02);
    const c = star.geometry.getAttribute('color');
    const first = (star.geometry.index as THREE.BufferAttribute).getX(0);
    expect(c.getX(first)).toBeGreaterThan(3 * c.getZ(first));
  });
});
