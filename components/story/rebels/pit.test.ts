import * as THREE from 'three';
import { expect, it } from 'vitest';
import { AIR } from '@/components/space/mars-air';
import { bikersPit, PIT } from './pit';

const lights = (g: THREE.Object3D) => {
  let n = 0;
  g.traverse((o) => {
    if (o instanceof THREE.Light) n++;
  });
  return n;
};

it('is a ring of sand that is free inside, with walls you can look over', () => {
  const pit = bikersPit({ fine: false, few: true, size: 2 });
  expect(pit.group.scale.x).toBe(2);
  let nearest = 99;
  pit.group.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !(o.material instanceof THREE.MeshStandardMaterial)) return;
    // The walls and what stands round them; not the ground.
    if (!o.geometry.attributes.aLook) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++)
      if (p.getY(i) < 2) nearest = Math.min(nearest, Math.hypot(p.getX(i), p.getZ(i)));
  });
  expect(nearest).toBeGreaterThan(PIT.r - 0.15);
  expect(PIT.plank).toBeLessThan(PIT.wall);
});
it('has fewer lamps on a phone, and its fires flicker', () => {
  const [few, many] = [bikersPit({ fine: false, few: true }), bikersPit({ fine: false })];
  expect(lights(few.group)).toBeLessThan(lights(many.group));
  const fire = few.group.children.find((o) => o instanceof THREE.PointLight) as THREE.PointLight;
  few.update(1);
  const was = fire.intensity;
  few.update(1.1);
  expect(fire.intensity).not.toBe(was);
  expect(AIR.uAirT.value).toBe(1.1);
  const env = new THREE.Texture();
  few.dress(env);
  let dressed = 0;
  few.group.traverse((o) => {
    if (o instanceof THREE.Mesh && (o.material as THREE.MeshStandardMaterial).envMap === env)
      dressed++;
  });
  expect(dressed).toBeGreaterThan(1);
});
