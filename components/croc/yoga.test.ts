import * as THREE from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import { JACK } from './skin';
import { YOGA_SIZE, YogaJack } from './yoga';

const jack = new YogaJack(null, false);
afterAll(() => jack.dispose());
const box = () => {
  jack.group.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(jack.group, true);
};

describe('Jack at his yoga', () => {
  it('stands on one foot, with his snout well ahead of it', () => {
    jack.update(0, 0);
    const b = box();
    expect(Math.abs(b.min.y)).toBeLessThan(0.12);
    expect(b.max.y).toBeGreaterThan(1.7 * YOGA_SIZE);
    expect(b.max.z).toBeGreaterThan(0.8 * YOGA_SIZE);
    expect(b.min.z).toBeLessThan(-0.8 * YOGA_SIZE);
  });

  it('is light enough for a phone', () => {
    expect(jack.triangles).toBeGreaterThan(30_000);
    expect(jack.triangles).toBeLessThan(120_000);
  });

  it('wears the flowered shirt, white linen with its trim, and gold, and his tongue is out', () => {
    const worn = new Set<number>();
    jack.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const look = o.geometry.getAttribute('aLook');
      for (let i = 0; i < look.count; i++) worn.add(look.getX(i));
    });
    for (const k of ['print', 'linen', 'trim', 'gold', 'tongue', 'iris'] as const)
      expect(worn.has(JACK[k].paint), k).toBe(true);
  });

  it('breathes and sways, and shakes more when he nearly loses it', () => {
    const way = (shake: number) => {
      let far = 0;
      for (let t = 0; t < 4; t += 0.1) {
        jack.update(t, shake);
        far = Math.max(far, Math.abs(jack.group.children[0].rotation.z));
      }
      return far;
    };
    expect(way(0)).toBeGreaterThan(0.005);
    expect(way(1)).toBeGreaterThan(way(0) * 2);
  });

  it('goes over backwards when he falls', () => {
    jack.update(0, 0);
    const up = box().max.z;
    jack.update(0, 0, 1);
    expect(box().max.z).not.toBeCloseTo(up, 1);
    expect(jack.group.children[0].rotation.x).toBeLessThan(-0.9);
  });
});
