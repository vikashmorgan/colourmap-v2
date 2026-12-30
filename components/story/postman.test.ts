import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildPostman, LETTERS, POSTMAN_SIZE, type PostMood } from './postman';

const p = buildPostman(null, false);
const box = () => {
  p.group.updateMatrixWorld(true);
  const b = new THREE.Box3();
  p.group.traverseVisible((o) => {
    if (o instanceof THREE.Mesh) b.expandByObject(o);
  });
  return b;
};

describe('the postman', () => {
  it('lies low in the road while he is hurt, his head to one side', () => {
    for (const mood of ['calls', 'sorry', 'small', 'asks', 'off'] satisfies PostMood[]) {
      p.update(1, mood);
      const { min, max } = box();
      expect(min.y).toBeGreaterThan(-0.12);
      expect(max.y).toBeLessThan(1.35);
      expect(p.head().x).toBeGreaterThan(0.3);
    }
  });

  it('stands up on his mended wheel, his head over it, and takes his letters along', () => {
    p.update(1, 'rolls');
    expect(Math.abs(p.head().x)).toBeLessThan(0.15);
    expect(p.head().y).toBeGreaterThan(0.6 * POSTMAN_SIZE);
    expect(box().min.y).toBeGreaterThan(-0.05);
    expect(p.letters.every((l) => !l.visible)).toBe(true);
  });

  it('gets up a little at a time when time passes', () => {
    p.update(1, 'asks');
    const low = p.head().y;
    p.update(1, 'rolls', 0.05);
    const some = p.head().y;
    p.update(1, 'rolls');
    expect(some).toBeGreaterThan(low);
    expect(p.head().y).toBeGreaterThan(some);
  });

  it('has eleven letters, as he says, most of them blown out of his bag', () => {
    p.update(1, 'calls');
    expect(LETTERS).toBe(11);
    expect(p.letters.length).toBeGreaterThan(5);
    expect(p.letters.every((l) => l.visible)).toBe(true);
  });

  it('goes dark when he is finished', () => {
    const bright = () => {
      let most = 0;
      p.group.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial)
          most = Math.max(most, o.material.color.r);
      });
      return most;
    };
    p.update(1, 'asks');
    const lit = bright();
    p.update(1, 'off');
    expect(bright()).toBeLessThan(lit * 0.2);
  });
});
