import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { forge, horn, lathe, loft, moved } from './forge';

/** The volume a surface holds: below zero when it is inside out. */
function volume(geo: THREE.BufferGeometry): number {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position;
  const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3());
  let v = 0;
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1);
    c.fromBufferAttribute(p, i + 2);
    v += a.dot(b.cross(c)) / 6;
  }
  return v;
}

describe('the forge', () => {
  it('turns every piece its outside out, a loft too, whichever way its slices run', () => {
    const slices: [number, number, number, number][] = [
      [-1, 0.01, 0.01, -0.01],
      [0, 1, 1, -1],
      [1, 0.01, 0.01, -0.01],
    ];
    expect(volume(loft(slices, 2.5))).toBeGreaterThan(1);
    expect(volume(loft([...slices].reverse(), 2.5))).toBeGreaterThan(1);
    const turned = lathe([
      [0.001, -1],
      [1, 0],
      [0.001, 1],
    ]);
    expect(volume(turned)).toBeGreaterThan(1);
  });

  it('bends a horn that tapers to its tip', () => {
    const geo = horn(
      [
        [0, 0, 0],
        [0, 0.5, 1],
        [0, 2, 2],
      ],
      0.3,
      0.02,
    );
    const p = geo.attributes.position;
    const round = (from: number, c: THREE.Vector3) =>
      Math.max(
        ...Array.from({ length: 11 }, (_, j) =>
          new THREE.Vector3().fromBufferAttribute(p, from + j).distanceTo(c),
        ),
      );
    expect(round(0, new THREE.Vector3(0, 0, 0))).toBeCloseTo(0.3, 2);
    expect(round(p.count - 11, new THREE.Vector3(0, 2, 2))).toBeCloseTo(0.02, 2);
  });

  it('joins pieces, each its own colour, with what the skin needs', () => {
    const all = forge(
      [
        { geo: new THREE.BoxGeometry(), colour: '#ff0000' },
        { geo: moved(new THREE.BoxGeometry(), [5, 0, 0]), colour: '#0000ff' },
      ],
      3,
    );
    const { position, color, aSeed, aPlate } = all.attributes;
    expect(aPlate.count).toBe(position.count);
    for (let i = 0; i < position.count; i++) {
      expect(color.getX(i)).toBe(position.getX(i) > 2 ? 0 : 1);
      expect(aSeed.getX(i)).toBe(3);
    }
  });
});
