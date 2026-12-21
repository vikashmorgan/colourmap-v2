import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { HOOP_RADIUS, HULL_HALF, makeRocks } from '@/lib/art/space';
import {
  farSun,
  HOOP_FUNNEL,
  HOOP_SEGMENTS,
  hoop,
  JUPITER_DISTANCE,
  mine,
  mothership,
  planet,
  portal,
  rockField,
  rockShapes,
  SKY,
  satellite,
  spaceEnv,
  spinHoop,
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

  it('makes four lumpy rock shapes and places every rock in the field', () => {
    const shapes = rockShapes();
    expect(shapes).toHaveLength(4);
    const rocks = makeRocks(11, 40);
    const field = rockField(rocks);
    const total = field.group.children.reduce((n, m) => n + (m as THREE.InstancedMesh).count, 0);
    expect(total).toBe(40);
    const m = field.group.children[rocks[0].shape] as THREE.InstancedMesh;
    const before = new THREE.Matrix4();
    m.getMatrixAt(0, before);
    field.update(0.2);
    field.update(10);
    const after = new THREE.Matrix4();
    m.getMatrixAt(0, after);
    expect(after.equals(before)).toBe(
      rocks.filter((r) => r.shape === rocks[0].shape)[0].spin[0] === 0,
    );
    field.dispose();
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

  it('builds a hoop you fit through, with a glow ring that can light up', () => {
    const g = hoop();
    const box = new THREE.Box3().setFromObject(g);
    expect(box.max.x).toBeGreaterThan(HOOP_RADIUS * 0.9);
    expect(box.max.x).toBeLessThan(HOOP_RADIUS * 1.6);
    expect(g.children.some((c) => c.userData.glow)).toBe(true);
  });

  it('makes a boost ring whose lights chase round and flare when you fly through', () => {
    const g = hoop();
    const kids = (key: string) => g.children.filter((c) => c.userData[key] !== undefined);
    expect(kids('segment')).toHaveLength(HOOP_SEGMENTS);
    expect(kids('funnel')).toHaveLength(HOOP_FUNNEL);
    expect(kids('spin')).toHaveLength(2);
    // The funnel leads through the ring the way you fly (+z), narrowing.
    const funnel = kids('funnel') as THREE.Mesh[];
    expect(funnel.every((f) => f.position.z > 0)).toBe(true);
    const op = (c: THREE.Object3D) =>
      ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity;
    const glow = g.children.find((c) => c.userData.glow) as THREE.Object3D;
    spinHoop(g, 1, 99);
    expect(op(glow)).toBeLessThan(0.01);
    const segs = kids('segment').map(op);
    // One segment leads the chase, the rest are dimmer.
    expect(Math.max(...segs) - Math.min(...segs)).toBeGreaterThan(0.3);
    spinHoop(g, 1, 0);
    expect(op(glow)).toBeGreaterThan(0.8);
    expect(kids('segment').every((c) => op(c) === 1)).toBe(true);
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

  it('hangs Jupiter far off inside the stars, Saturn with its rings, or no planet', () => {
    const j = planet('jupiter');
    expect(j.position.length()).toBeCloseTo(JUPITER_DISTANCE, 0);
    expect(j.position.length()).toBeLessThan(5200);
    expect(j.children).toHaveLength(2);
    const s = planet('saturn');
    expect(s.children).toHaveLength(3);
    expect(s.children[1].children.length).toBeGreaterThan(4);
    expect(planet('none').children).toHaveLength(0);
  });

  it('builds the station three ways, each longer in the hub', () => {
    const hubs = (['ring', 'twin', 'spindle'] as const).map((k) => station(k).userData.hub);
    expect(hubs[0]).toBeLessThan(hubs[1]);
    expect(hubs[1]).toBeLessThan(hubs[2]);
  });

  it('builds the portal as a ring, a hexagon or a twin ring that turns', () => {
    const twin = portal('twin');
    const spin = twin.children.find((c) => c.userData.spin) as THREE.Object3D;
    turnPortal(twin, 4);
    expect(spin.rotation.y).toBeCloseTo(1);
    expect(portal('hex').children.length).toBe(portal('ring').children.length);
  });

  it('gives the motherships their finish', () => {
    const colour = (g: THREE.Group) =>
      ((g.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial).color.getHex();
    expect(colour(mothership('ember', null, 'rusted'))).not.toBe(
      colour(mothership('ember', null, 'steel')),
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
