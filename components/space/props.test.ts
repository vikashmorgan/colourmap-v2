import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { HULL_HALF } from '@/lib/art/space';
import {
  farSun,
  mine,
  mothership,
  portal,
  SKY,
  satellite,
  spaceEnv,
  starfield,
  station,
  turnPortal,
} from './props';

vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakePmrem {
    fromScene() {
      return { texture: new three.Texture() };
    }
    dispose() {}
  }
  return { ...three, PMREMGenerator: FakePmrem };
});

describe('the sky and what is in it', () => {
  it('keeps the sky a warm near-black', () => {
    const c = new THREE.Color(SKY);
    expect(c.r).toBeGreaterThan(0);
    expect(c.r).toBeGreaterThanOrEqual(c.b);
  });

  it('makes the chrome reflection map', () => {
    expect(spaceEnv({} as THREE.WebGLRenderer)).toBeInstanceOf(THREE.Texture);
  });

  it('scatters warm stars on a far shell and puts one far sun out there', () => {
    const s = starfield(100);
    const p = s.geometry.attributes.position;
    expect(p.count).toBe(100);
    expect(Math.hypot(p.getX(0), p.getY(0), p.getZ(0))).toBeCloseTo(5200, 0);
    expect(farSun().children).toHaveLength(3);
  });

  it('builds a satellite and the station, each with a blinking light', () => {
    for (const g of [satellite(), station()]) {
      expect(g.children.some((c) => c.userData.blink)).toBe(true);
    }
  });

  it('gives the motherships turrets and masts that blink', () => {
    const g = mothership('raider', null);
    let blinks = 0;
    g.traverse((o) => {
      if (o.userData.blink) blinks++;
    });
    expect(blinks).toBeGreaterThanOrEqual(2);
  });

  it('builds a spiked mine with a red light that blinks', () => {
    const g = mine();
    expect(g.children.length).toBeGreaterThan(6);
    expect(g.children.some((c) => c.userData.blink)).toBe(true);
  });

  it('builds both motherships about their full length, engines at the stern', () => {
    for (const side of ['ember', 'raider'] as const) {
      const g = mothership(side, null);
      const box = new THREE.Box3().setFromObject(g);
      expect(box.max.z).toBeGreaterThan(HULL_HALF * 0.9);
      expect(box.min.z).toBeLessThan(-HULL_HALF);
    }
  });

  it('builds the station three ways, each longer in the hub', () => {
    const hubs = (['round', 'twin', 'spindle'] as const).map((k) => station(k).userData.hub);
    expect(hubs[0]).toBeLessThan(hubs[1]);
    expect(hubs[1]).toBeLessThan(hubs[2]);
  });

  it('builds the portal as a ring, a hexagon or a twin ring that turns', () => {
    const twin = portal('twin');
    const spin = twin.children.find((c) => c.userData.spin) as THREE.Object3D;
    turnPortal(twin, 4);
    expect(spin.rotation.y).toBeCloseTo(1);
    expect(portal('hex').children.length).toBe(portal('round').children.length);
  });

  it('gives the motherships their finish', () => {
    const colour = (g: THREE.Group) =>
      ((g.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial).color.getHex();
    expect(colour(mothership('ember', null, 'rusted'))).not.toBe(
      colour(mothership('ember', null, 'copper')),
    );
  });

  it('builds the portal with clamps, a swirl and satellites that circle it', () => {
    const g = portal();
    const sats = g.children.filter((c) => c.userData.orbit);
    expect(sats).toHaveLength(3);
    const swirl = g.children.find((c) => c.userData.swirl) as THREE.Object3D;
    turnPortal(g, 0);
    const at = sats[0].position.clone();
    turnPortal(g, 5);
    expect(sats[0].position.distanceTo(at)).toBeGreaterThan(1);
    expect(swirl.rotation.z).toBeCloseTo(1.5);
  });
});
