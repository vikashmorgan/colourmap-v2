import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { yourBody } from '@/components/mothership/your-robot';
import { EMBER_KINDS } from '@/lib/art/space';
import { DEFAULT_SHIP_LOOK, type ShipLook } from '@/lib/art/space-paint';
import { buildFighter } from './fighters';
import { cutOval } from './open-cockpit';

const look = (more: Partial<ShipLook>): ShipLook => ({ ...DEFAULT_SHIP_LOOK, ...more });
const robot = () => yourBody(null, false);
const boxOf = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);

describe('the hole in the hull', () => {
  it('opens the top to a clean oval, and leaves the belly whole', () => {
    const body = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.SphereGeometry(2, 48, 32), new THREE.MeshBasicMaterial());
    hull.position.z = 1;
    body.add(hull);
    const through = () => {
      body.updateMatrixWorld(true);
      const down = new THREE.Raycaster(
        new THREE.Vector3(0.07, 9, 1.05),
        new THREE.Vector3(0, -1, 0),
      );
      (hull.material as THREE.Material).side = THREE.DoubleSide;
      return down.intersectObject(hull).map((h) => Math.sign(Math.round(h.point.y)));
    };
    expect(through()).toContain(1);
    cutOval(body, { z: 1, rx: 0.5, rz: 0.8, floor: 0 });
    expect(through()).not.toContain(1);
    expect(through()).toContain(-1);
    const pos = hull.geometry.attributes.position;
    for (const i of hull.geometry.index?.array ?? [])
      if (pos.getY(i) > 0)
        expect(Math.hypot(pos.getX(i) / 0.5, pos.getZ(i) / 0.8)).toBeGreaterThan(0.999);
  });
});

describe('an open ship', () => {
  it('shows your robot in every kind of ship, its head clear above the hull', () => {
    for (const kind of EMBER_KINDS)
      for (const glass of ['open', 'none'] as const) {
        const v = buildFighter(kind, null, undefined, 0, look({ glass }), robot);
        v.update(1, 0.02, 0.4);
        const name = `${kind} ${glass}`;
        const driver = v.group.getObjectByName('driver');
        if (!driver) throw new Error(name);
        const kit = v.group.getObjectByName('cockpit') as THREE.Object3D;
        // At a size of its own over a hull whose back is at the kit's middle.
        const back = kit.getWorldPosition(new THREE.Vector3()).y;
        const high = boxOf(driver).max.y - back;
        expect(high, name).toBeGreaterThan(0.6);
        expect(high, name).toBeLessThan(1.8);
        expect(v.group.getObjectByName('cockpit rim') !== undefined, name).toBe(glass === 'open');
        v.dispose();
      }
  });

  it('never makes a robot for a closed ship', () => {
    const driver = vi.fn(robot);
    buildFighter('manta', null, undefined, 0, look({ glass: 'black' }), driver);
    buildFighter('manta', null, undefined, 0, look({ glass: 'metal' }), driver);
    expect(driver).not.toHaveBeenCalled();
  });

  it('has the round window only when you choose it, and only on an open ship', () => {
    const has = (more: Partial<ShipLook>) =>
      !!buildFighter('dart', null, undefined, 0, look(more)).group.getObjectByName('round window');
    expect(has({ glass: 'open' })).toBe(false);
    expect(has({ glass: 'open', screen: 'round' })).toBe(true);
    expect(has({ glass: 'none', screen: 'round' })).toBe(true);
    expect(has({ glass: 'black', screen: 'round' })).toBe(false);
  });

  it('keeps the ship as wide as it was, and lets the robot leave its seat', () => {
    const closed = buildFighter('manta', null);
    const v = buildFighter('manta', null, undefined, 0, look({ glass: 'open' }), robot);
    expect(v.half).toBeCloseTo(closed.half, 3);
    const driver = v.group.getObjectByName('driver');
    v.board(false);
    expect(driver?.visible).toBe(false);
    v.board(true);
    expect(driver?.visible).toBe(true);
  });

  it('turns the yoke and his head with the ship', () => {
    const v = buildFighter('manta', null, undefined, 0, look({ glass: 'open' }), robot);
    const pose = (turn: number) => {
      v.update(1, 0.02, 0.4, { turn, fight: 0, boost: false });
      const at: number[] = [];
      v.group.getObjectByName('driver')?.traverse((o) => at.push(...o.quaternion.toArray()));
      return at;
    };
    expect(pose(1)).not.toEqual(pose(-1));
  });
});
