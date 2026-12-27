import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CREST_KINDS, HEAD_KINDS, type HeadKind, rebelHead } from './rebel-heads';
import { stuffs } from './tailor';

const mats = stuffs(null);
const head = (kind: HeadKind) => {
  const g = rebelHead(kind, mats);
  g.updateMatrixWorld(true);
  const part = (name: string) =>
    g.children.find((o) => o.userData.part === `head ${name}`) as THREE.Mesh;
  return { g, part, box: new THREE.Box3().setFromObject(g) };
};

/** What is met first at each height, from the front, on the line `x`: only triangles across it count. */
function front(g: THREE.Object3D, x: number, heights: number[]) {
  const first = heights.map(() => ({
    z: Number.NEGATIVE_INFINITY,
    on: null as THREE.Object3D | null,
  }));
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const at = o.geometry.attributes.position;
    const index = o.geometry.index;
    const n = index ? index.count : at.count;
    for (let i = 0; i < n; i += 3) {
      [a, b, c].forEach((v, k) => {
        v.fromBufferAttribute(at, index ? index.getX(i + k) : i + k).applyMatrix4(o.matrixWorld);
      });
      if (Math.min(a.x, b.x, c.x) > x || Math.max(a.x, b.x, c.x) < x) continue;
      // Where the triangle's edges cross the line, from low to high.
      const cut = [
        [a, b],
        [b, c],
        [c, a],
      ]
        .filter(([p, q]) => p.x > x !== q.x > x)
        .map(([p, q]) => p.clone().lerp(q, (x - p.x) / (q.x - p.x)))
        .sort((p, q) => p.y - q.y);
      if (cut.length < 2) continue;
      const [lo, hi] = cut;
      heights.forEach((y, k) => {
        if (y < lo.y || y > hi.y || hi.y === lo.y) return;
        const z = lo.z + ((hi.z - lo.z) * (y - lo.y)) / (hi.y - lo.y);
        if (z > first[k].z) first[k] = { z, on: o };
      });
    }
  });
  return first.map((f) => f.on);
}

describe('the robot heads', () => {
  it('all show a line of light across a dark visor to someone in front of them', () => {
    const heights = Array.from({ length: 130 }, (_, i) => -0.03 + i * 0.001);
    for (const kind of HEAD_KINDS) {
      const { g, part } = head(kind);
      for (const x of [-0.05, 0.05]) {
        const met = front(g, x, heights);
        expect(met, kind).toContain(part('glow'));
        expect(met, kind).toContain(part('glass'));
      }
    }
  });

  it('are closed on top, with no hat to hide them', () => {
    for (const kind of HEAD_KINDS) {
      const { g } = head(kind);
      for (const [x, z] of [
        [0, 0],
        [0.05, 0.03],
        [-0.05, -0.04],
        [0, -0.08],
      ]) {
        const down = new THREE.Raycaster(new THREE.Vector3(x, 2, z), new THREE.Vector3(0, -1, 0));
        expect(down.intersectObject(g, true)[0].point.y, kind).toBeGreaterThan(0.1);
      }
    }
  });

  it('carry antennas that go up and back from the ears, except the plain one', () => {
    const back = (kind: HeadKind) => head(kind).box.min.z;
    for (const kind of ['swept', 'fin', 'tall', 'lone'] as const)
      expect(back(kind), kind).toBeLessThan(back('plain') - 0.04);
    expect(head('lone').box.max.y).toBeGreaterThan(head('swept').box.max.y);
  });

  it('go dark without their line of light, and are the same otherwise', () => {
    for (const kind of HEAD_KINDS) {
      const lit = (line: boolean) => {
        const g = rebelHead(kind, mats, { line });
        const glow = g.children.find((o) => o.userData.part === 'head glow');
        const at = new THREE.Vector3(0, 0, 0);
        const box = glow && new THREE.Box3().setFromObject(glow);
        return { front: box ? box.max.z : at.z, size: new THREE.Box3().setFromObject(g) };
      };
      const [on, off] = [lit(true), lit(false)];
      expect(on.front, kind).toBeGreaterThan(0.1);
      expect(off.front, kind).toBeLessThan(0.05);
      expect(off.size.max.y, kind).toBeCloseTo(on.size.max.y, 4);
    }
  });

  it('wears a crest that stands well above its helmet', () => {
    const bare = new THREE.Box3().setFromObject(rebelHead('plain', mats)).max.y;
    for (const crest of CREST_KINDS) {
      const top = new THREE.Box3().setFromObject(rebelHead('fin', mats, { crest })).max.y;
      expect(top - bare, crest).toBeGreaterThan(0.1);
    }
  });

  it('puts a brush on any of them when asked, and unasked only on the crested one', () => {
    const brushed = (kind: HeadKind, asked: boolean) => {
      let yes = false;
      const g = rebelHead(kind, mats, asked ? { crest: 'brush' } : {}, false);
      g.traverse((o) => {
        yes ||= o.userData.part === 'bristles';
      });
      return yes;
    };
    for (const kind of HEAD_KINDS) {
      expect(brushed(kind, true), kind).toBe(true);
      expect(brushed(kind, false), kind).toBe(kind === 'fin');
    }
  });
});
