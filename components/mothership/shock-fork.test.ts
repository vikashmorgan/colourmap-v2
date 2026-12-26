import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BARS, shockFork } from './shock-fork';
import { stuffs } from './tailor';

const build = () => {
  const fork = shockFork(stuffs(null));
  const find = (is: (o: THREE.Object3D) => boolean) => {
    const all: THREE.Object3D[] = [];
    fork.group.traverse((o) => {
      if (is(o)) all.push(o);
    });
    return all;
  };
  const arcs = find((o) => o.userData.arcs)[0] as THREE.Mesh;
  /** Every corner of the electricity drawn now. */
  const drawn = () => {
    const { index, attributes, drawRange } = arcs.geometry;
    const at = attributes.position;
    return Array.from({ length: drawRange.count }, (_, i) =>
      new THREE.Vector3().fromBufferAttribute(at, (index as THREE.BufferAttribute).getX(i)),
    );
  };
  return { fork, find, arcs, drawn };
};

describe('the shock fork', () => {
  it('is two separate bars, one clearly shorter than the other', () => {
    const { find } = build();
    const [long, short] = ['bar long metal', 'bar short metal'].map((name) =>
      new THREE.Box3().setFromObject(find((o) => o.userData.part === name)[0]),
    );
    expect(short.max.y - short.min.y).toBeLessThan((long.max.y - long.min.y) * 0.7);
    expect(short.min.x - long.max.x).toBeGreaterThan(0.05);
  });

  it('crackles between its bars at rest, in warm orange, and stays close to them', () => {
    const { fork, find, arcs, drawn } = build();
    const seen = new Set<string>();
    for (let t = 0; t < 3; t += 0.1) {
      fork.update(t, null);
      const all = drawn();
      expect(all.length).toBeGreaterThan(0);
      for (const p of all) {
        expect(p.y).toBeGreaterThan(BARS.foot);
        expect(p.y).toBeLessThan(BARS.long + 0.2);
        expect(Math.hypot(p.x, p.z)).toBeLessThan(0.25);
      }
      seen.add(all[0].toArray().join());
    }
    expect(seen.size).toBeGreaterThan(10);
    expect(find((o) => o.userData.burn)[0].visible).toBe(false);
    const c = arcs.geometry.attributes.color;
    for (let i = 0; i < 12; i++) {
      expect(c.getX(i)).toBeGreaterThan(c.getY(i));
      expect(c.getY(i)).toBeGreaterThan(c.getZ(i));
    }
  });

  it('throws its shock all the way to whoever it strikes, and stops when told', () => {
    const { fork, find, drawn } = build();
    const foe = new THREE.Vector3(0.2, 2.4, -0.1);
    for (let t = 0; t < 2; t += 0.1) {
      fork.update(t, foe);
      const near = drawn().map((p) => p.distanceTo(foe));
      expect(Math.min(...near)).toBeLessThan(0.4);
      // It covers the way there, with no hole in it.
      for (let y = BARS.long; y < foe.y; y += 0.3)
        expect(drawn().some((p) => Math.abs(p.y - y) < 0.2)).toBe(true);
    }
    const burn = find((o) => o.userData.burn)[0];
    expect(burn.visible).toBe(true);
    expect(burn.position.distanceTo(foe)).toBeCloseTo(0);
    fork.update(2, null);
    expect(burn.visible).toBe(false);
    expect(Math.max(...drawn().map((p) => p.y))).toBeLessThan(BARS.long + 0.2);
  });
});
