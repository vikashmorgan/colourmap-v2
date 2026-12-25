import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DOME_FLOOR, MARS_BUBBLES, MARS_DOMES } from '@/lib/art/mars-city';
import { copperSkin, Forge, GOLD } from './copper';
import { goldBall, goldDome, goldenCity, goldShell } from './golden-city';

const UP = new THREE.Vector3(0, 1, 0);

function made(build: (f: Forge) => void) {
  const f = new Forge(false, GOLD);
  build(f);
  const g = f.finish(UP, [], f.spills, copperSkin('gilt'));
  g.updateMatrixWorld(true);
  return { g, box: new THREE.Box3().setFromObject(g) };
}
const meshes = (o: THREE.Object3D) => {
  const out: THREE.Mesh[] = [];
  o.traverse((m) => {
    if (m instanceof THREE.Mesh) out.push(m);
  });
  return out;
};
const weigh = (o: THREE.Object3D) =>
  meshes(o).reduce(
    (n, m) => n + (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3,
    0,
  );

describe('a golden shell', () => {
  it('is a round ball of flat triangles, with lit windows', () => {
    const { g, box } = made((f) => goldShell(f, 50, 4));
    const size = box.getSize(new THREE.Vector3());
    for (const k of ['x', 'y', 'z'] as const) {
      expect(size[k]).toBeGreaterThan(97);
      expect(size[k]).toBeLessThan(106);
    }
    expect(g.children.some((c) => c.userData.light)).toBe(true);
  });

  it('leaves out what lies below the cut', () => {
    const { box } = made((f) => goldShell(f, 50, 4, 10));
    expect(box.min.y).toBeGreaterThan(-12);
    expect(box.max.y).toBeGreaterThan(48);
  });
});

describe('the domes and the balls', () => {
  it('stand a dome on the floor on its wall of windows, a little wider than the shell', () => {
    for (const r of [110, 220]) {
      const { box } = made((f) => goldDome(f, r));
      expect(box.max.y).toBeGreaterThan(r);
      expect(box.max.y).toBeLessThan(r * 1.25);
      expect(box.max.x).toBeGreaterThan(r * 1.02);
      expect(box.max.x).toBeLessThan(r * 1.15);
    }
  });

  it('keeps the shell behind the wall of windows, so it never cuts across one', () => {
    for (const r of [110, 220]) {
      const shell = made((f) => goldShell(f, r, r > 200 ? 6 : 4, r * DOME_FLOOR * 0.9));
      for (const m of meshes(shell.g)) {
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++)
          if (p.getY(i) < r * DOME_FLOOR * 0.45)
            expect(Math.hypot(p.getX(i), p.getZ(i))).toBeLessThan(r * 1.014);
      }
    }
  });

  it('gives a ball a belt round its middle and a collar below it', () => {
    const { box } = made((f) => goldBall(f, 50));
    expect(box.max.x).toBeGreaterThan(51);
    expect(box.min.y).toBeLessThan(-52);
  });
});

describe('the golden dome city', () => {
  const { group, balls } = goldenCity();

  it('sets every ball of the plan in its place', () => {
    expect(balls.map((b) => b.position.toArray())).toEqual(MARS_BUBBLES.map((b) => b.pos));
    expect(group.children).toHaveLength(balls.length + 1);
    expect(group.children[0].userData.goldDomes).toBe(MARS_DOMES.length);
  });

  it('is in the Mars air, has nothing see-through but its halos, and is plainer from far off', () => {
    const lods: THREE.LOD[] = [];
    group.traverse((o) => {
      if (o instanceof THREE.LOD) lods.push(o);
    });
    expect(lods).toHaveLength(balls.length + 1);
    let near = 0;
    for (const l of lods) {
      for (const m of meshes(l)) {
        const mat = m.material as THREE.Material;
        expect(mat.userData.air).toBe(true);
        expect(mat.transparent).toBe(false);
      }
      const [fine, far] = l.levels.map((v) => weigh(v.object));
      expect(far).toBeLessThan(fine / 2);
      near += fine;
    }
    expect(near).toBeLessThan(260000);
  });
});
