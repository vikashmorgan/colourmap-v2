import * as THREE from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import {
  dropEgg,
  EGG_TIME,
  hangEgg,
  newEggs,
  SAND_SLOTS,
  SKY_SLOTS,
  stepEggs,
} from '@/lib/art/dali-eggs';
import { TIME, type Work } from '@/lib/art/dali-stroll';
import { buildEggs, shellPart } from './eggs';

const floor = () => 10;
const view = buildEggs(null);
afterAll(() => view.dispose());
const [sky, goldCup, goldCap, plainCup, plainCap, moon, work] = view.group
  .children as THREE.InstancedMesh[];
const placed = (o: THREE.InstancedMesh, i: number) => {
  const m = new THREE.Matrix4();
  o.getMatrixAt(i, m);
  return new THREE.Vector3().setFromMatrixPosition(m);
};

describe('the shell', () => {
  it('breaks into two parts whose edges fit', () => {
    const [cup, cap] = [shellPart(false), shellPart(true)].map(
      (g) => g.attributes.position as THREE.BufferAttribute,
    );
    const rows = 15;
    for (const j of [0, 7, 30]) {
      const a = new THREE.Vector3().fromBufferAttribute(cup, j * rows + rows - 1);
      const b = new THREE.Vector3().fromBufferAttribute(cap, j * rows);
      expect(a.distanceTo(b)).toBeLessThan(1e-6);
    }
    expect(cup.getY(0)).toBeCloseTo(-1);
    expect(cap.getY(rows - 1)).toBeCloseTo(1);
  });
});

describe('his eggs, drawn', () => {
  it('lie on the sand, gold and plain, each a cup and its cap', () => {
    view.update(0, newEggs(), null, floor);
    expect([goldCup.count, goldCap.count, plainCup.count, plainCap.count]).toEqual([2, 2, 1, 1]);
    expect(placed(goldCup, 0).distanceTo(placed(goldCap, 0))).toBeLessThan(1e-6);
    expect(placed(goldCup, 0).x).toBeCloseTo(SAND_SLOTS[2].pos[0]);
    expect(placed(goldCup, 0).y).toBeGreaterThan(10);
    expect(work.visible).toBe(false);
  });

  it('tip their cap over as they open', () => {
    const eggs = newEggs();
    const { pos } = SAND_SLOTS[2];
    for (let t = 0; t < EGG_TIME.open + 0.3; t += 0.1) stepEggs(eggs, [pos[0] + 3, pos[1]], 0.1);
    view.update(1, eggs, null, floor);
    expect(placed(goldCup, 0).distanceTo(placed(goldCap, 0))).toBeGreaterThan(1);
  });

  it('hang in the sky, and a moon among them', () => {
    const eggs = newEggs();
    hangEgg(eggs, 3);
    view.update(0, eggs, null, floor);
    expect(sky.count).toBe(1);
    expect(placed(sky, 0).y).toBeCloseTo(10 + SKY_SLOTS[3].high);
    expect(moon.visible).toBe(false);
    eggs.sky.push({ id: 9, kind: 'moon', pos: [1, 2], high: 40, half: 3, since: 0 });
    view.update(0, eggs, null, floor);
    expect(sky.count).toBe(1);
    expect(moon.visible).toBe(true);
    expect(moon.position.y).toBeCloseTo(50);
  });

  it('are drawn as a line first, then filled from the foot up, in gold or as plain shell', () => {
    const eggs = newEggs();
    const [stroke, fresh] = work.children as THREE.Mesh[];
    const { uniforms } = fresh.material as THREE.ShaderMaterial;
    const at = (since: number): Work => ({
      sky: false,
      slot: 0,
      pos: [5, 6],
      high: 3,
      half: 1.5,
      yaw: 1,
      since,
    });
    view.update(0, eggs, at(TIME.egg / 2), floor);
    expect(work.visible).toBe(true);
    expect(fresh.visible).toBe(false);
    const half = stroke.geometry.drawRange.count;
    view.update(0, eggs, at(TIME.egg + TIME.real / 2), floor);
    expect(stroke.geometry.drawRange.count).toBeGreaterThan(1.8 * half);
    expect(fresh.visible).toBe(true);
    expect(Math.abs(uniforms.uDone.value)).toBeLessThan(0.1);
    expect(uniforms.uPlain.value).toBe(0);
    dropEgg(eggs, 0, { pos: [0, 0], high: 3 });
    view.update(0, eggs, at(TIME.egg + TIME.real), floor);
    expect(uniforms.uPlain.value).toBe(1);
    view.update(0, eggs, { ...at(TIME.egg + TIME.real), sky: true }, floor);
    expect(uniforms.uPlain.value).toBe(0);
  });
});
