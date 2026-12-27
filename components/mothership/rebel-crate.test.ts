import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildRebel } from './rebels';

describe('the square painted chest', () => {
  it('takes the place of the round one, wider at the shoulders than at the waist', () => {
    const r = buildRebel('robot-plain', null, { crate: true, bare: true }, false);
    const skins: THREE.Mesh[] = [];
    r.group.traverse((o) => {
      if (o.userData.part === 'chest paint metal') skins.push(o as THREE.Mesh);
    });
    expect(skins).toHaveLength(1);
    const at = skins[0].geometry.attributes.position;
    const b = new THREE.Box3().setFromBufferAttribute(at as THREE.BufferAttribute);
    const wide = (from: number, to: number) => {
      let x = 0;
      for (let i = 0; i < at.count; i++) {
        const k = (at.getY(i) - b.min.y) / (b.max.y - b.min.y);
        if (k >= from && k <= to) x = Math.max(x, at.getX(i));
      }
      return x;
    };
    expect(wide(0.7, 0.9)).toBeGreaterThan(wide(0.1, 0.3) + 0.02);
    r.dispose();
  });
});
