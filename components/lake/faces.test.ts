import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { hairOn, mask, portrait, type Style } from './faces';
import { Kit, STUFF } from './kit';

const at = (m = new THREE.Matrix4()) => m;
const made = (fill: (k: Kit) => void) => {
  const k = new Kit();
  fill(k);
  const g = k.done();
  g.computeBoundingBox();
  const b = g.boundingBox as THREE.Box3;
  const size = b.getSize(new THREE.Vector3());
  return { size, middle: b.getCenter(new THREE.Vector3()), n: g.getAttribute('position').count, g };
};
const LOOK = { skin: '#c98f68', eyes: '#6a4420', brows: '#1c0f09', lips: '#a8443a' };

describe('faces and hair', () => {
  it('is a head of human size, the same on both sides', () => {
    const { size, middle, g } = made((k) => portrait(k, LOOK, false, at));
    expect(size.x).toBeGreaterThan(0.12);
    expect(size.x).toBeLessThan(0.24);
    expect(size.y).toBeGreaterThan(0.18);
    expect(size.y).toBeLessThan(0.42);
    expect(Math.abs(middle.x)).toBeLessThan(0.01);
    expect(g.getAttribute('position').array.every(Number.isFinite)).toBe(true);
  });

  it('is finer on a computer than on a phone', () => {
    const [fine, coarse] = [true, false].map((f) => made((k) => portrait(k, LOOK, f, at)).n);
    expect(fine).toBeGreaterThan(coarse);
  });

  it('has five ways to wear the hair, each its own shape', () => {
    const styles: Style[] = ['waves', 'buns', 'bob', 'tail', 'crown'];
    const shapes = styles.map((s) => {
      const { size, n } = made((k) => hairOn(k, s, '#24140d', false, at));
      expect(n).toBeGreaterThan(100);
      return size
        .toArray()
        .map((v) => v.toFixed(3))
        .join();
    });
    expect(new Set(shapes).size).toBe(styles.length);
  });

  it('has two robotic heads', () => {
    const colours = { shell: '#d8cfbf', accent: '#c2561c', metal: STUFF.gold };
    const [a, b] = (['porcelain', 'glass'] as const).map((m) =>
      made((k) => mask(k, m, colours, false, at)),
    );
    for (const { size } of [a, b]) {
      expect(size.y).toBeGreaterThan(0.18);
      expect(size.y).toBeLessThan(0.45);
    }
    expect(a.n).not.toBe(b.n);
  });
});
