import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { LIMBS, type TowerRobot } from '@/components/tower/robots';
import { type Diner, diner, handOf, ownHand, TALL } from './family';
import { madeMan } from './made-men';
import { M } from './skin';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });
const WHO: Diner[] = ['boss', 'vest', 'jacket', 'elder', 'bookkeeper', 'waiter'];
const skin = (r: TowerRobot) => r.group.children[0] as THREE.SkinnedMesh;
const count = (g: THREE.BufferGeometry, coat: { colour: string; paint: number }) => {
  const [look, tint] = [g.getAttribute('aLook'), g.getAttribute('color')];
  const c = new THREE.Color(coat.colour);
  let n = 0;
  for (let i = 0; i < look.count; i++)
    if (look.getX(i) === coat.paint && Math.abs(tint.getX(i) - c.r) < 1e-5) n++;
  return n;
};

describe('the mafia at table', () => {
  const men = {} as Record<Diner, TowerRobot>;
  beforeAll(() => {
    for (const w of WHO) men[w] = diner(w, null, 0.4);
  });
  afterAll(() => {
    for (const w of WHO) men[w].dispose();
  });

  it('are light enough for a phone, and whole', () => {
    for (const w of WHO) {
      expect(men[w].triangles, w).toBeGreaterThan(20_000);
      expect(men[w].triangles, w).toBeLessThan(100_000);
      const p = skin(men[w]).geometry.getAttribute('position');
      for (let i = 0; i < p.count; i += 53)
        expect(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i)), w).toBe(true);
    }
  });

  it('left their guns at the door', () => {
    for (const w of WHO) expect(count(skin(men[w]).geometry, M.walnut), w).toBe(0);
    const armed = madeMan('gunman', null, 0.4);
    expect(count(skin(armed).geometry, M.walnut)).toBeGreaterThan(0);
    armed.dispose();
  });

  it('has the Boss as the tallest', () => {
    for (const w of WHO) if (w !== 'boss') expect(TALL.boss).toBeGreaterThan(TALL[w]);
    expect(men.boss.group.scale.x).toBe(TALL.boss);
  });

  it('shares the shape of two of a kind, on bones of their own', () => {
    const two = diner('vest', null, 0.4, men.vest);
    expect(skin(two).geometry).toBe(skin(men.vest).geometry);
    expect(two.bones[0]).not.toBe(men.vest.bones[0]);
    expect(two.triangles).toBe(men.vest.triangles);
  });

  it('knows their hands', () => {
    expect(handOf(men.vest, 0)).toBe(men.vest.bones[LIMBS + 2]);
    expect(handOf(men.vest, 1)).toBe(men.vest.bones[LIMBS + 5]);
  });

  it('has a hand for you, no bigger than a hand and a sleeve', () => {
    const g = ownHand(null, 0.4).geometry;
    expect(g.getAttribute('skinIndex')).toBeUndefined();
    g.computeBoundingBox();
    const b = g.boundingBox as THREE.Box3;
    expect(b.min.z).toBeCloseTo(-0.6, 1);
    expect(b.max.z).toBeLessThan(0.2);
    expect(b.max.x - b.min.x).toBeLessThan(0.3);
  });
});
