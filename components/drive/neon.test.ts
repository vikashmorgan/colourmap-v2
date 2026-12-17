import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { BODIES, DEFAULT_DESIGN, fireById, hullById, NEONS } from '@/lib/art/drive-design';

import { addNeon, neonColour, rimShellMaterial } from './neon';
import { buildVehicle } from './vehicles';

const fire = fireById(DEFAULT_DESIGN.fire);

const parts = (g: THREE.Object3D) => {
  let pools = 0;
  let rims = 0;
  g.traverse((o) => {
    if (o.userData.neonPool) pools++;
    if (o.userData.neonRim) rims++;
  });
  return { pools, rims };
};

describe('neon on the cars (2026-12-17)', () => {
  it('gives every car body an underglow and neon rims round its painted panels', () => {
    for (const b of BODIES) {
      const car = buildVehicle('car', hullById('red'), fire, null, b.id, undefined, 'magenta');
      const p = parts(car.group);
      expect(p.pools).toBe(1);
      expect(p.rims).toBeGreaterThan(0);
      car.dispose();
    }
  });

  it('leaves the cars exactly as they were when off, and never touches the ship', () => {
    const off = buildVehicle('car', hullById('red'), fire, null, 'classic', undefined, 'off');
    expect(parts(off.group)).toEqual({ pools: 0, rims: 0 });
    const ship = buildVehicle('ship', hullById('red'), fire, null, 'wedge', undefined, 'gold');
    expect(parts(ship.group)).toEqual({ pools: 0, rims: 0 });
  });

  it('lights the rims and the pool in the chosen colour, the pool on the road', () => {
    const g = new THREE.Group();
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(2, 1, 4),
      new THREE.MeshPhysicalMaterial({ color: 0xff0000 }),
    );
    panel.position.y = 0.8;
    const glass = new THREE.Mesh(
      new THREE.SphereGeometry(0.5),
      new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.3 }),
    );
    g.add(panel, glass);
    const { pool, rims } = addNeon(g, 'cyan');
    // Only the painted panel gets a rim, not the glass.
    expect(rims).toHaveLength(1);
    const want = neonColour('cyan');
    expect((rims[0].material as THREE.ShaderMaterial).uniforms.uColour.value.equals(want)).toBe(
      true,
    );
    expect(pool?.position.y).toBeCloseTo(0.03);
    // Wider and longer than the car.
    const size = new THREE.Box3().setFromObject(pool as THREE.Mesh).getSize(new THREE.Vector3());
    expect(size.x).toBeGreaterThan(2);
    expect(size.z).toBeGreaterThan(4);
  });

  it('keeps the rim a constant width whatever the panel’s scale', () => {
    const g = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshPhysicalMaterial());
    panel.scale.setScalar(2);
    g.add(panel);
    const { rims } = addNeon(g, 'gold');
    expect((rims[0].material as THREE.ShaderMaterial).uniforms.uWidth.value).toBeCloseTo(0.014);
    expect(rimShellMaterial(new THREE.Color(), 0.1).side).toBe(THREE.BackSide);
  });

  it('offers four colours and Off', () => {
    expect(NEONS.map((n) => n.id)).toEqual(['gold', 'magenta', 'cyan', 'violet', 'off']);
  });
});
