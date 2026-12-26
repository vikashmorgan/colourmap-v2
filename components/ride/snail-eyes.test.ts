import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildEyes, SNAIL_LOOKS, type SnailLook } from './snail-eyes';

const glassesOf = (look: SnailLook) => buildEyes(look).group.getObjectByName('sunglasses');
const boxOf = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);

describe('the snail’s eyes', () => {
  it('gives every look its own glasses, and one of them none', () => {
    const lenses = SNAIL_LOOKS.map(glassesOf).filter(Boolean);
    expect(lenses).toHaveLength(SNAIL_LOOKS.length - 1);
    const sizes = lenses.map((g) => {
      const s = boxOf(g as THREE.Object3D).getSize(new THREE.Vector3());
      return `${s.x.toFixed(2)} ${s.y.toFixed(2)}`;
    });
    expect(new Set(sizes).size).toBe(sizes.length);
  });

  it('are huge, biggest where nothing covers them', () => {
    const tall = (look: SnailLook) => {
      const box = boxOf(buildEyes(look).group.getObjectByName('eyeballs') as THREE.Object3D);
      return box.max.y - box.min.y;
    };
    expect(tall('aviators')).toBeGreaterThan(1.1);
    expect(tall('bare')).toBeGreaterThan(tall('aviators') * 1.1);
  });

  it('look at you over the top of the glasses', () => {
    for (const look of SNAIL_LOOKS.filter((l) => l !== 'bare')) {
      const { group } = buildEyes(look);
      group.updateMatrixWorld(true);
      const eyes = boxOf(group.getObjectByName('eyeballs') as THREE.Object3D);
      const glasses = boxOf(group.getObjectByName('sunglasses') as THREE.Object3D);
      expect(eyes.max.y).toBeGreaterThan(glasses.max.y + 0.1);
      expect(glasses.max.z).toBeGreaterThan(eyes.max.z);
    }
  });

  it('leaves the thin frame out from far off, and copes with having none', () => {
    const v = buildEyes('round');
    const seen = () => {
      let n = 0;
      v.group.traverse((o) => {
        if (o instanceof THREE.Mesh && o.visible) n++;
      });
      return n;
    };
    const near = seen();
    v.coarse(true);
    expect(seen()).toBe(near - 1);
    v.dispose();
    const bare = buildEyes('bare');
    expect(() => bare.coarse(true)).not.toThrow();
  });
});
