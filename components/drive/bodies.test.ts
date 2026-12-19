import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { DEFAULT_DESIGN, fireById, hullById } from '@/lib/art/drive-design';
import { newVehicle } from '@/lib/art/vehicle';

import { BIKE_HOVER, buildBody, jetPower, PLAYER_RIDER } from './bodies';
import { buildVehicle } from './vehicles';

const fire = fireById(DEFAULT_DESIGN.fire);

describe('the extra bodies', () => {
  for (const id of ['classic', 'future', 'bike', 'cycle', 'ufo', 'garbage'] as const)
    it(`${id}: builds, spins its wheels, shows its flames only when asked, repaints`, () => {
      const view = buildBody(id, hullById('red'), fire, null);
      const box = new THREE.Box3().setFromObject(view.group);
      const size = box.getSize(new THREE.Vector3());
      const twoWheels = id === 'bike' || id === 'cycle';
      const hover = id === 'ufo' || id === 'garbage';
      expect(size.z).toBeGreaterThan(twoWheels ? 1.8 : hover ? 2.4 : 4);
      // The ground shadow and tail glow included (the hover bikes' pools of light too).
      expect(size.x).toBeLessThan(twoWheels ? 1.2 : 2.7);
      const v = { ...newVehicle('car', 0, 0, 0), vLong: 20 };
      const flames: THREE.Mesh[] = [];
      // The exhaust flames (the hover bikes' fire jet burns always: tested below).
      view.group.traverse((o) => {
        if (o instanceof THREE.Mesh && o.userData.lenK && !o.userData.jet) flames.push(o);
      });
      expect(flames.length).toBeGreaterThan(0);
      // The engine reads two feet for the dust and the tyre marks.
      expect(view.feet).toHaveLength(2);
      view.update(v, 1, 0.1, 1, 0.5, 0);
      expect(flames.every((f) => !f.visible)).toBe(true);
      view.update(v, 1.1, 0.1, 1, 1, 1);
      expect(flames.every((f) => f.visible)).toBe(true);
      expect(() => view.setHull(hullById('gold'), null)).not.toThrow();
      expect(() => view.setFire(fireById('plasma'))).not.toThrow();
      view.dispose();
    });

  it('the classic GT: wider haunches at the back, a narrower glasshouse, lamps on its tail', () => {
    const view = buildBody('classic', hullById('red'), fire, null);
    view.update(newVehicle('car', 0, 0, 0), 0, 0.016, 1, 0.5, 0);
    view.group.updateMatrixWorld(true);
    const box = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);
    const meshes: THREE.Mesh[] = [];
    view.group.traverse((o) => {
      if (o instanceof THREE.Mesh) meshes.push(o);
    });
    // The tail lamps: red, glowing past white, facing back from the very tail.
    const lamps = meshes.filter(
      (m) =>
        m.material instanceof THREE.MeshBasicMaterial &&
        m.material.color.r > 2 &&
        m.material.color.g < 0.5,
    );
    expect(lamps).toHaveLength(4);
    // The shell's tail (the first mesh in the body).
    const tail = box(meshes[0]).min.z;
    for (const l of lamps) expect(box(l).min.z).toBeLessThan(tail + 0.05);
    // The rear wheels sit wider than the front ones (the stance).
    const wheels = view.group.children.filter(
      (c) => c instanceof THREE.Group && c !== view.group.children[0],
    );
    const xs = wheels.map((w) => [Math.abs(w.position.x), w.position.z]);
    const rear = xs.filter(([, z]) => z < 2).map(([x]) => x);
    const front = xs.filter(([, z]) => z > 2).map(([x]) => x);
    expect(Math.min(...rear)).toBeGreaterThan(Math.max(...front));
    // Glass on the glasshouse, narrower than the body.
    const glass = meshes.filter(
      (m) => m.material instanceof THREE.MeshPhysicalMaterial && m.material.transparent,
    );
    expect(glass.length).toBeGreaterThanOrEqual(3);
    const bodyW = box(view.group.children[0]).getSize(new THREE.Vector3()).x;
    const sidePane = glass
      .map((g) => box(g).getSize(new THREE.Vector3()).x)
      .sort((a, b) => b - a)[2];
    expect(sidePane).toBeLessThan(bodyW * 0.95);
    view.dispose();
  });

  it('the UFO and the Garbage Ride float: no wheels, a gentle bob, lamps that never go dark', () => {
    for (const id of ['ufo', 'garbage'] as const) {
      const view = buildBody(id, hullById('oldChrome'), fire, null);
      const body = view.group.children[0];
      const v = newVehicle('car', 0, 0, 0);
      const heights: number[] = [];
      for (let t = 0; t < 4; t += 0.25) {
        view.update(v, t, 0.25, 1, 0.5, 0);
        heights.push(body.position.y);
      }
      expect(Math.min(...heights)).toBeGreaterThan(0.4);
      const bob = Math.max(...heights) - Math.min(...heights);
      expect(bob).toBeGreaterThan(0.02);
      expect(bob).toBeLessThan(0.2);
      const lamps: THREE.MeshBasicMaterial[] = [];
      view.group.traverse((o) => {
        if (
          o instanceof THREE.Mesh &&
          o.material instanceof THREE.MeshBasicMaterial &&
          o.material.toneMapped === false
        )
          lamps.push(o.material);
      });
      expect(lamps.length).toBeGreaterThan(0);
      for (let t = 0; t < 6; t += 0.1) {
        view.update(v, t, 0.1, 1, 0.5, 0);
        for (const m of lamps)
          expect(Math.max(m.color.r, m.color.g, m.color.b)).toBeGreaterThan(0.5);
      }
      view.dispose();
    }
  });

  it('the Garbage Ride coughs puffs of smoke that rise and fade', () => {
    const view = buildBody('garbage', hullById('red'), fire, null);
    const puffs: THREE.Sprite[] = [];
    view.group.traverse((o) => {
      if (
        o instanceof THREE.Sprite &&
        (o.material as THREE.SpriteMaterial).blending === THREE.NormalBlending
      )
        puffs.push(o);
    });
    expect(puffs.length).toBe(3);
    const v = newVehicle('car', 0, 0, 0);
    const seen = new Set<number>();
    for (let t = 0; t < 2; t += 0.1) {
      view.update(v, t, 0.1, 1, 0.5, 0);
      seen.add(Math.round((puffs[0].material as THREE.SpriteMaterial).opacity * 10));
    }
    expect(seen.size).toBeGreaterThan(2);
    view.dispose();
  });

  it('the bike leans far more than a car for the same roll', () => {
    const roll = { ...newVehicle('car', 0, 0, 0), roll: 0.08 };
    const lean = (id: 'classic' | 'bike') => {
      const view = buildBody(id, hullById('red'), fire, null);
      view.update(roll, 0, 0.016, 1, 0.5, 0);
      return Math.abs(view.group.children[0].rotation.z);
    };
    expect(lean('bike')).toBeGreaterThan(lean('classic') * 4);
  });

  it('the light cycle’s lights take the hull’s own colour, and follow a repaint', () => {
    const view = buildBody('cycle', hullById('chrome'), fire, null);
    const lights = new Set<THREE.MeshBasicMaterial>();
    view.group.traverse((o) => {
      if (
        o instanceof THREE.Mesh &&
        o.material instanceof THREE.MeshBasicMaterial &&
        !o.material.transparent
      )
        lights.add(o.material);
    });
    const glow = [...lights].find((m) => Math.max(m.color.r, m.color.g, m.color.b) > 1);
    expect(glow).toBeTruthy();
    const before = glow?.color.clone();
    view.setHull(hullById('red'), null);
    expect(glow?.color.equals(before as THREE.Color)).toBe(false);
    view.dispose();
  });

  it('both bikes are ridden by a robot: Rusty by default, another when asked', () => {
    const robotsOn = (o: THREE.Object3D) => {
      const names: string[] = [];
      o.traverse((c) => {
        if (c.name.startsWith('robot-')) names.push(c.name);
      });
      return names;
    };
    for (const id of ['bike', 'cycle'] as const) {
      const mine = buildBody(id, hullById('red'), fire, null);
      expect(robotsOn(mine.group)).toEqual([`robot-${PLAYER_RIDER}`]);
      const theirs = buildBody(id, hullById('red'), fire, null, 'cinder');
      expect(robotsOn(theirs.group)).toEqual(['robot-cinder']);
      // Seated on the bike: its head no higher than a person on a motorbike, its feet off the road.
      mine.group.updateMatrixWorld(true);
      const rider = mine.group.getObjectByName(`robot-${PLAYER_RIDER}`) as THREE.Object3D;
      const box = new THREE.Box3().setFromObject(rider);
      expect(box.max.y).toBeLessThan(1.8);
      expect(box.min.y).toBeGreaterThan(0.2);
      mine.dispose();
      theirs.dispose();
    }
    // The cars carry no rider.
    expect(robotsOn(buildBody('classic', hullById('red'), fire, null).group)).toEqual([]);
    expect(
      robotsOn(
        buildVehicle('car', hullById('red'), fire, null, 'bike', undefined, 'off', 'lumen').group,
      ),
    ).toEqual(['robot-lumen']);
  });

  it('the bikes float on two reactors, no wheels, and the rider wears the bike’s paint', () => {
    for (const id of ['bike', 'cycle'] as const) {
      const view = buildBody(id, hullById('red'), fire, null);
      view.update(newVehicle('car', 0, 0, 0), 1, 0.016, 1, 0.5, 0);
      const body = view.group.children[0];
      // Lifted off the road by the hover height, give or take its bob.
      expect(body.position.y).toBeGreaterThan(BIKE_HOVER - 0.05);
      expect(body.position.y).toBeLessThan(BIKE_HOVER + 0.05);
      // No tyres anywhere (the old wheels were tori in near-black rubber).
      let tyres = 0;
      view.group.traverse((o) => {
        if (
          o instanceof THREE.Mesh &&
          o.geometry instanceof THREE.TorusGeometry &&
          o.material instanceof THREE.MeshStandardMaterial &&
          o.material.color.getHex() === 0x0b0b0b
        )
          tyres++;
      });
      expect(tyres).toBe(0);
      // The rider's plates are the bike's own paint: a repaint dresses both.
      const rider = view.group.getObjectByName(`robot-${PLAYER_RIDER}`) as THREE.Object3D;
      let paint: THREE.MeshPhysicalMaterial | null = null;
      body.traverse((o) => {
        if (!paint && o instanceof THREE.Mesh && o.material instanceof THREE.MeshPhysicalMaterial)
          paint = o.material;
      });
      let shared = 0;
      rider.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material === paint) shared++;
      });
      expect(shared).toBeGreaterThan(5);
      view.dispose();
    }
  });

  it('the bikes’ fire jet burns at the back, always, harder with the throttle; Pods has none', () => {
    const jetsOf = (o: THREE.Object3D) => {
      const out: THREE.Mesh[] = [];
      o.traverse((c) => {
        if (c instanceof THREE.Mesh && c.userData.jet) out.push(c);
      });
      return out;
    };
    for (const id of ['bike', 'cycle'] as const) {
      const jet = buildBody(id, hullById('red'), fire, null, undefined, 'jet');
      const flames = jetsOf(jet.group);
      expect(flames.length).toBeGreaterThan(0);
      const still = { ...newVehicle('car', 0, 0, 0), vLong: 0 };
      jet.update(still, 1, 0.016, 0, 0, 0);
      expect(flames.every((f) => f.visible)).toBe(true);
      const len = (f: THREE.Mesh) =>
        (f.material as THREE.ShaderMaterial).uniforms.uLenK.value as number;
      const idle = len(flames[0]);
      jet.update(still, 1.1, 0.016, 1, 1, 0);
      expect(len(flames[0])).toBeGreaterThan(idle);
      // Behind the middle of the bike, and below the rider's seat.
      jet.group.updateMatrixWorld(true);
      const at = new THREE.Box3().setFromObject(flames[0]).getCenter(new THREE.Vector3());
      expect(at.z).toBeLessThan(0.6);
      expect(at.y).toBeLessThan(0.8);
      jet.dispose();
      const pods = buildBody(id, hullById('red'), fire, null, undefined, 'pods');
      expect(jetsOf(pods.group)).toHaveLength(0);
      pods.dispose();
    }
    expect(jetPower(0, 0).len).toBeGreaterThan(0);
    expect(jetPower(1, 0).len).toBeGreaterThan(jetPower(0.2, 0).len);
    expect(jetPower(0, 1).power).toBeGreaterThan(jetPower(0, 0).power);
  });

  it('the motorbike rider is traced with lines of light in the hull’s colour', () => {
    const view = buildBody('bike', hullById('red'), fire, null);
    const rider = view.group.getObjectByName(`robot-${PLAYER_RIDER}`) as THREE.Object3D;
    const lines = new Set<THREE.MeshBasicMaterial>();
    rider.traverse((o) => {
      if (
        o instanceof THREE.Mesh &&
        o.material instanceof THREE.MeshBasicMaterial &&
        o.material.toneMapped === false
      )
        lines.add(o.material);
    });
    expect(lines.size).toBe(1);
    const [line] = [...lines];
    const before = line.color.clone();
    expect(before.r).toBeGreaterThan(before.g);
    view.setHull(hullById('gold'), null);
    expect(line.color.equals(before)).toBe(false);
    view.dispose();
  });

  it('buildVehicle picks the body for the car, and ignores it for the ship', () => {
    const car = buildVehicle('car', hullById('red'), fire, null, 'bike');
    const ship = buildVehicle('ship', hullById('red'), fire, null, 'bike');
    const width = (g: THREE.Object3D) =>
      new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()).x;
    expect(width(car.group)).toBeLessThan(1.2);
    expect(width(ship.group)).toBeGreaterThan(2);
  });
});
