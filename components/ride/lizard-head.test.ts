import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildHead, type Head } from './lizard-head';

let h: Head;
const [skin, seam] = [new THREE.MeshStandardMaterial(), new THREE.MeshBasicMaterial()];
beforeAll(() => {
  h = buildHead(skin, seam);
});
afterAll(() => h.dispose());

const eyes = () => {
  const out: THREE.Object3D[] = [];
  h.group.traverse((o) => {
    if (o.name === 'eye') out.push(o);
  });
  return out;
};

describe('the lizard’s head', () => {
  it('has two camera eyes a side, the smaller one in front, looking out and ahead', () => {
    for (const x of [1, -1]) {
      const [big, small] = eyes()
        .filter((e) => Math.sign(e.position.x) === x)
        .sort((a, b) => b.scale.x - a.scale.x);
      expect(small.scale.x).toBeLessThan(big.scale.x * 0.7);
      expect(small.position.z).toBeGreaterThan(big.position.z + 0.3);
      for (const e of [big, small]) {
        const look = new THREE.Vector3(0, 0, 1).applyQuaternion(e.quaternion);
        expect(look.x * x).toBeGreaterThan(0.4);
        expect(look.z).toBeGreaterThan(0.4);
      }
    }
    expect(eyes()).toHaveLength(4);
  });

  it('slides its eyes to focus, and never far', () => {
    const at = Array.from({ length: 60 }, (_, i) => {
      h.pose(i / 8, 0, 1);
      return eyes()[0].position.clone();
    });
    const far = Math.max(...at.map((p) => p.distanceTo(at[0])));
    expect(far).toBeGreaterThan(0.03);
    expect(far).toBeLessThan(0.15);
  });

  it('opens its jaw on pistons that stay joined at both ends', () => {
    const rods = () => {
      const out: { sleeve: THREE.Vector3; rod: THREE.Vector3; reach: number }[] = [];
      const parts = (n: string) => {
        const found: THREE.Object3D[] = [];
        h.group.traverse((o) => {
          if (o.name === n) found.push(o);
        });
        return found;
      };
      const [a, b] = [parts('sleeve'), parts('rod')];
      a.forEach((s, i) => {
        out.push({
          sleeve: s.position.clone(),
          rod: b[i].position.clone(),
          reach: s.scale.y + b[i].scale.y,
        });
      });
      return out;
    };
    h.pose(0, 0, 1);
    const shut = rods();
    h.pose(0, 1, 1);
    const open = rods();
    expect(open).toHaveLength(4);
    open.forEach((p, i) => {
      expect(p.sleeve.distanceTo(shut[i].sleeve)).toBe(0);
      expect(p.rod.distanceTo(shut[i].rod)).toBeGreaterThan(0.05);
      // The rod still runs into its sleeve.
      expect(p.reach).toBeGreaterThan(p.sleeve.distanceTo(p.rod));
    });
  });

  it('has a bit for the reins on each side', () => {
    expect(h.bits.map((b) => Math.sign(b.position.x))).toEqual([1, -1]);
  });
});
