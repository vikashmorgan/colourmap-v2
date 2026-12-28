import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MINE_HEAD_KINDS, mineHead } from './mine-heads';

describe('heads of the mine', () => {
  it.each(MINE_HEAD_KINDS)('%s is whole, the size of a head, and light', (kind) => {
    const h = mineHead(kind, null, false);
    h.update(1.3);
    let [n, sound] = [0, true];
    h.group.traverse((m) => {
      if (!(m instanceof THREE.Mesh)) return;
      const at = m.geometry.attributes.position;
      n += (m.geometry.index ?? at).count / 3;
      for (const v of at.array) sound &&= Number.isFinite(v);
    });
    expect(sound).toBe(true);
    expect(n).toBeLessThan(40_000);
    const size = new THREE.Box3().setFromObject(h.group, true).getSize(new THREE.Vector3());
    expect(size.x).toBeGreaterThan(0.2);
    expect(size.x).toBeLessThan(0.45);
    h.dispose();
  });

  it('has a canary that looks about', () => {
    const h = mineHead('canary', null, false);
    const turns = () => {
      const all: number[] = [];
      h.group.traverse((o) => void all.push(o.rotation.y));
      return all.join();
    };
    h.update(0.5);
    const was = turns();
    h.update(4.5);
    expect(turns()).not.toBe(was);
    h.dispose();
  });
});
