import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAVE_DEEP, CAVE_LIP, MINE } from '@/lib/art/jungle-land';
import { jungleMine } from './jungle-mine';

describe('the great mine', () => {
  it('goes 600 m down, burns, and moves only while it is seen', () => {
    const m = jungleMine(true);
    expect(m.group.position.toArray()).toEqual([MINE.x, CAVE_LIP, MINE.z]);
    const box = new THREE.Box3().setFromObject(m.shell);
    expect(box.min.y).toBeLessThan(-CAVE_DEEP + 40);
    let fires = 0;
    let motes = 0;
    m.deep.traverse((o) => {
      fires += o.userData.fires ?? 0;
      motes += o.userData.motes ?? 0;
    });
    expect(fires).toBeGreaterThan(12);
    expect(motes).toBeGreaterThan(100);
    const at = () =>
      m.deep.children.flatMap((o) => [...o.position.toArray(), ...o.quaternion.toArray()]);
    m.update(0);
    const a = at();
    m.update(6);
    const b = at();
    expect(b).not.toEqual(a);
    m.deep.visible = false;
    m.update(12);
    expect(at()).toEqual(b);
    expect(m.vents.length).toBe(6);
  });
});
