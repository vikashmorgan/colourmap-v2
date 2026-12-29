import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { gloves } from './cowboy';
import { frameHand } from './rebel-hands';
import { buildRebel } from './rebels';

const parts = (hands: boolean) => {
  const r = buildRebel('robot-plain', null, { hands, bare: true }, false);
  r.update(0, 0);
  r.group.updateMatrixWorld(true);
  const boxes: Record<string, THREE.Box3[]> = {};
  r.group.traverse((o) => {
    const p = o.userData.part as string | undefined;
    if (!p) return;
    const name = p.split(' ')[0];
    boxes[name] = [...(boxes[name] ?? []), new THREE.Box3().setFromObject(o, true)];
  });
  r.dispose();
  return boxes;
};

describe('bare hands and forearms', () => {
  it('are put on both arms, the hand below the forearm', () => {
    const { hand, forearm } = parts(true);
    const middle = (b: THREE.Box3) => b.getCenter(new THREE.Vector3());
    for (const side of [1, -1]) {
      const [h, f] = [hand, forearm].map((l) => l.find((b) => Math.sign(middle(b).x) === side));
      if (!h || !f) throw new Error(`nothing on side ${side}`);
      expect(middle(h).y).toBeLessThan(middle(f).y);
      // They meet at the wrist.
      expect(h.max.y).toBeGreaterThan(f.min.y);
    }
  });

  it('are flat for a salute: longer and thinner than half closed', () => {
    const size = (closed: number, glove = false) => {
      const tip = new THREE.Group();
      const arm = { group: new THREE.Group(), low: new THREE.Group(), tip };
      const m = new THREE.MeshBasicMaterial();
      const mats = new Proxy({}, { get: () => m }) as Parameters<typeof frameHand>[2];
      if (glove) gloves(arm, -1, mats, '#222222', '#888888', closed === 0);
      else frameHand(arm, -1, mats, '#888888', closed);
      return new THREE.Box3().setFromObject(tip, true).getSize(new THREE.Vector3());
    };
    for (const glove of [false, true]) {
      const [flat, half] = [size(0, glove), size(0.35, glove)];
      expect(flat.y).toBeGreaterThan(half.y);
      expect(flat.x).toBeLessThan(half.x);
      expect(flat.z).toBeLessThan(half.z);
    }
  });

  it('are only for those who are given them', () => {
    expect(parts(false).forearm).toBeUndefined();
  });
});
