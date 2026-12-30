import * as THREE from 'three';
import { expect, it } from 'vitest';
import { bikerShop, HALL } from './shop-room';

it('is a closed hangar as high as its plan, open only at the door', () => {
  const shop = bikerShop({ fine: false, few: true, size: 1 });
  shop.group.updateMatrixWorld(true);
  const ray = (x: number, y: number, z: number) =>
    new THREE.Raycaster(new THREE.Vector3(0, 1.5, 1), new THREE.Vector3(x, y, z).normalize(), 0, 20)
      .intersectObject(shop.group, true)
      .filter(
        (h) => h.object instanceof THREE.Mesh && !(h.object.material as THREE.Material).transparent,
      );
  expect(ray(0, 1, 0)[0].point.y).toBeLessThanOrEqual(HALL.high + 0.01);
  expect(ray(1, 0, 0.2)[0].point.x).toBeLessThanOrEqual(HALL.x + 0.01);
  // Through the door you look at the desert.
  expect(ray(-1, 0.05, 0)).toHaveLength(0);
});
it('lights up where he welds, and the lamps are fewer on a phone', () => {
  const shop = bikerShop({ fine: false, few: true });
  const lamps = (s: typeof shop) => {
    const all: THREE.Light[] = [];
    s.group.traverse((o) => {
      if (o instanceof THREE.Light) all.push(o);
    });
    return all;
  };
  const sum = () => lamps(shop).reduce((n, l) => n + l.intensity, 0);
  shop.update(1, 0);
  const dark = sum();
  shop.update(1, 1);
  expect(sum()).toBeGreaterThan(dark);
  const shades = (s: typeof shop) => lamps(s).filter((l) => l.castShadow).length;
  expect(shades(shop)).toBe(0);
  expect(shades(bikerShop({ fine: false }))).toBeGreaterThan(0);
  const env = new THREE.Texture();
  shop.dress(env);
});
