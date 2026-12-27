import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { body, engine, fin, halfRound, PAINTED, pane, skin, steel, wing } from './plane-parts';
import { TownForge, V } from './town-kit';

/** Builds something, and gives back everything it is made of. */
function made(build: (f: TownForge) => void) {
  const f = new TownForge(
    { sand: '#cfc6b8', copper: '#9c5a34', burnt: '#5d3a28', iron: '#2c1d15' },
    { neon: ['#ffb765', 1.7], window: ['#f09a3e', 1.05], deep: ['#8a4517', 0.9] },
  );
  build(f);
  const all = f.finish(V(0, 1, 0), [], [], new THREE.MeshBasicMaterial());
  all.updateMatrixWorld(true);
  return { all, box: new THREE.Box3().setFromObject(all) };
}
/** Whether you see its outside when you look from `from` toward `to`. */
const seen = (all: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) => {
  all.traverse((o) => {
    if (o instanceof THREE.Mesh) o.material = new THREE.MeshBasicMaterial();
  });
  const ray = new THREE.Raycaster(from, to.clone().sub(from).normalize());
  return ray.intersectObject(all, true).length > 0;
};

describe('a skin of plates', () => {
  it('looks outward on every side of a body', () => {
    const { all, box } = made((f) => body(f, V(0, 0, 0), V(-10, 0, 0), () => 3, [4, 12]));
    for (const from of [V(-5, 20, 0), V(-5, -20, 0), V(-5, 0, 20), V(-5, 0, -20)])
      expect(seen(all, from, V(-5, 0, 0))).toBe(true);
    expect(box.max.y).toBeCloseTo(3, 0);
    expect(box.min.x).toBeCloseTo(-10, 1);
  });

  it('is only seen from inside where it has a lining', () => {
    const half = (lining?: string) =>
      made((f) =>
        body(f, V(0, 0, 0), V(-10, 0, 0), () => 3, [4, 8], { from: -0.25, to: 0.25, lining }),
      ).all;
    const [from, up] = [V(-5, 0.5, 0.2), V(-5, 9, 0.2)];
    expect(seen(half(), from, up)).toBe(false);
    expect(seen(half('#8a6148'), from, up)).toBe(true);
  });

  it('leaves a hole where a plate is gone, and nothing at all where all are', () => {
    const sheet = (dye: (i: number) => string | null) =>
      made((f) => {
        skin(f, {
          at: (u, v) => V(u * 4, 0, v * 4),
          mid: (u) => V(u * 4, -1, 2),
          plates: [2, 1],
          dye,
        });
        // Something far away, so there is always something to draw.
        f.box([1, 1, 1], [90, 0, 90], 'iron');
      }).all;
    const torn = sheet((i) => (i ? steel(i, 0) : null));
    expect(seen(torn, V(1, 5, 2), V(1, 0, 2))).toBe(false);
    expect(seen(torn, V(3, 5, 2), V(3, 0, 2))).toBe(true);
    expect(
      seen(
        sheet(() => null),
        V(3, 5, 2),
        V(3, 0, 2),
      ),
    ).toBe(false);
  });
});

describe('the pieces of a plane', () => {
  it('makes a wing that is thin, solid from above and below, and closed at its tip', () => {
    for (const s of [-1, 1]) {
      const { all, box } = made((f) =>
        wing(
          f,
          { at: V(0, 0, 0), back: V(-5, 0, 0), thick: 0.5 },
          { at: V(-1, 0, s * 12), back: V(-3, 0, 0), thick: 0.2 },
          [6, 8],
        ),
      );
      expect(box.max.y - box.min.y).toBeLessThan(1.2);
      expect(seen(all, V(-2, 9, s * 5), V(-2, 0, s * 5))).toBe(true);
      expect(seen(all, V(-2, -9, s * 5), V(-2, 0, s * 5))).toBe(true);
      expect(seen(all, V(-2.3, 0, s * 20), V(-2.3, 0, s * 10))).toBe(true);
    }
  });

  it('stands a fin on its foot, as high as asked', () => {
    const { box } = made((f) => fin(f, 3, 1, -2, 8));
    expect(box.max.y).toBeCloseTo(9, 0);
    expect(box.max.z - box.min.z).toBeLessThan(1.5);
  });

  it('makes an engine as long and as wide as asked, whichever way it looks', () => {
    const lying = made((f) => engine(f, V(0, 0, 0), V(1, 0, 0), 4, 10)).box;
    expect(lying.max.x).toBeCloseTo(0.24, 0);
    expect(lying.min.x).toBeLessThan(-10);
    expect(lying.max.y).toBeCloseTo(4.28, 0);
    const standing = made((f) => engine(f, V(0, 10, 0), V(0, 1, 0), 4, 10, { lit: false })).box;
    expect(standing.max.y).toBeCloseTo(10.24, 0);
    expect(standing.max.x).toBeCloseTo(4.28, 0);
  });

  it('leaves out the low blades of an engine you can walk into', () => {
    const count = (gate: boolean) => {
      let n = 0;
      made((f) => engine(f, V(0, 0, 0), V(1, 0, 0), 4, 10, { gate })).all.traverse((o) => {
        if (o instanceof THREE.Mesh) n += o.geometry.index?.count ?? 0;
      });
      return n;
    };
    expect(count(true)).toBeLessThan(count(false));
  });

  it('puts a window on the outside of a body', () => {
    const { box } = made((f) => {
      const on = body(f, V(0, 0, 0), V(-10, 0, 0), () => 3, [4, 12]);
      pane(f, on, 0.5, 0.25, 0.6);
    });
    expect(Math.max(box.max.z, -box.min.z)).toBeGreaterThan(3.1);
  });

  it('keeps to worn steel, with one red', () => {
    const tones = new Set(Array.from({ length: 40 }, (_, i) => steel(i, i * 3)));
    expect(tones.size).toBe(3);
    expect(tones.has(PAINTED)).toBe(false);
  });

  it('cuts a half round wall that faces the street', () => {
    const g = halfRound(5, 0.8);
    g.computeBoundingBox();
    expect(g.boundingBox?.max.y).toBeCloseTo(4);
    expect(g.boundingBox?.max.z).toBeCloseTo(5);
    expect(g.attributes.normal.getX(0)).toBeCloseTo(1);
  });
});
