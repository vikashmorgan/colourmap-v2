import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { AlienHand } from './alien-hand';
import type { Curl, HandShape } from './hands';

const all = (c: Curl, thumb: Curl): HandShape => ({ fingers: [c, c, c, c], thumb });
const flat = all([0, 0, 0], [0, 0, 0]);
const fist = all([1.3, 1.4, 0.9], [0.9, 0.6, 0.4]);

/** Where the skin is now, as it is drawn. */
function skin(h: AlienHand) {
  h.group.updateMatrixWorld(true);
  const p = h.skin.geometry.attributes.position;
  return Array.from({ length: p.count }, (_, i) =>
    h.skin.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(h.skin.matrixWorld),
  );
}

describe('the hand of the alien', () => {
  const left = new AlienHand(1, null, false);

  it('has the index finger and the thumb on the right side of each hand', () => {
    const right = new AlienHand(-1, null, false);
    for (const [h, s] of [
      [left, 1],
      [right, -1],
    ] as const) {
      h.shape(flat);
      expect(h.tip(0).x * s).toBeLessThan(h.tip(3).x * s);
      expect(h.tip(4).x * s).toBeLessThan(h.tip(0).x * s);
    }
  });

  it('curls toward the palm, and its skin goes with its bones', () => {
    left.shape(flat);
    const open = left.tip(1);
    left.shape(fist);
    const shut = left.tip(1);
    expect(shut.y).toBeLessThan(open.y - 0.06);
    expect(shut.z).toBeGreaterThan(open.z);
    for (const shape of [flat, fist]) {
      left.shape(shape);
      const drawn = skin(left);
      for (let i = 0; i < 5; i++) {
        const tip = left.tip(i);
        const near = Math.min(...drawn.map((v) => v.distanceTo(tip)));
        expect(near, `finger ${i}`).toBeLessThan(0.012);
      }
    }
  });

  it('gives each point of the skin whole weights', () => {
    const w = left.skin.geometry.attributes.skinWeight;
    for (let i = 0; i < w.count; i++)
      expect(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i)).toBeCloseTo(1, 4);
  });

  it('turns the forearm to the elbow and leaves the fingers where they are', () => {
    left.shape(flat);
    const elbow = new THREE.Vector3(0.2, -0.3, 0.1);
    const before = left.tip(2);
    left.follow(elbow);
    expect(left.tip(2).distanceTo(before)).toBeLessThan(1e-6);
    const way = elbow.normalize();
    const far = skin(left).reduce((a, b) => (b.dot(way) > a.dot(way) ? b : a));
    // The end of the skin is round the line to the elbow.
    expect(far.clone().addScaledVector(way, -far.dot(way)).length()).toBeLessThan(0.06);
    expect(far.dot(way)).toBeGreaterThan(0.2);
  });
});
