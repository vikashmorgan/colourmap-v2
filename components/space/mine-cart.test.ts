import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CART, GAUGE } from '@/lib/art/old-mine';
import { mineCart, RAIL_HIGH, railAlong } from './mine-cart';
import { Pile, V } from './old-mine-parts';

const skins = { iron: new THREE.MeshStandardMaterial(), stone: new THREE.MeshStandardMaterial() };
const turns = (g: THREE.Object3D) => {
  const out: number[] = [];
  g.traverse((o) => {
    out.push(...o.quaternion.toArray());
  });
  return out;
};

describe('an old mine cart', () => {
  it('is the size of a real one and stands on its rails', () => {
    const { group, load } = mineCart(skins);
    load.visible = false;
    const box = new THREE.Box3().setFromObject(group);
    const size = box.getSize(new THREE.Vector3());
    expect(size.y).toBeGreaterThan(1);
    expect(size.y).toBeLessThan(1.6);
    expect(Math.min(size.x, size.z)).toBeGreaterThan(GAUGE);
    expect(Math.min(size.x, size.z)).toBeLessThan(CART.wide + 0.35);
    expect(box.min.y).toBeGreaterThan(-0.1);
  });

  it('turns its wheels as it rolls', () => {
    const cart = mineCart(skins);
    cart.roll(0);
    const before = turns(cart.group);
    cart.roll(0.2);
    expect(turns(cart.group)).not.toEqual(before);
  });

  it('dents every cart its own way', () => {
    const corners = (seed: number) => {
      const out: number[] = [];
      mineCart(skins, seed).group.traverse((o) => {
        if (o instanceof THREE.Mesh) out.push(...o.geometry.attributes.position.array.slice(0, 90));
      });
      return out;
    };
    expect(corners(1)).toEqual(corners(1));
    expect(corners(1)).not.toEqual(corners(2));
  });
});

describe('a rail', () => {
  it('is as high as the wheels expect', () => {
    const p = new Pile();
    railAlong(p, [V(0, 0, 0), V(0, 0, 1), V(0, 0, 2)]);
    const box = new THREE.Box3().setFromObject(p.mesh(skins.iron));
    expect(box.max.y).toBeCloseTo(RAIL_HIGH, 1);
  });
});
