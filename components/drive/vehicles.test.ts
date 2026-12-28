import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

import {
  BODIES,
  BUBBLES,
  CORES,
  DEFAULT_DESIGN,
  FRAMES,
  type FrameId,
  fireById,
  hullById,
  REACTORS,
  type TAILS,
} from '@/lib/art/drive-design';
import { newVehicle } from '@/lib/art/vehicle';

import { buildShip, buildVehicle, hullMaterial, reactorLayout } from './vehicles';

// Under coverage on a slow CI machine a build here takes most of the usual 15 seconds.
vi.setConfig({ testTimeout: 60_000 });

const fire = fireById(DEFAULT_DESIGN.fire);

describe('the spaceship creator', () => {
  it('places one, two or four reactors, the top one above the hull', () => {
    expect(reactorLayout('side')).toHaveLength(2);
    expect(reactorLayout('quad')).toHaveLength(4);
    const top = reactorLayout('top');
    expect(top).toHaveLength(1);
    expect(top[0].x).toBe(0);
    expect(top[0].y).toBeGreaterThan(1);
  });

  it('builds every mix of frame, reactors, cockpit and core, always with two trails', () => {
    const v = newVehicle('ship', 0, 0, 0);
    for (const f of FRAMES)
      for (const r of REACTORS)
        for (const b of BUBBLES)
          for (const c of CORES) {
            const ship = buildShip(hullById('gold'), fire, null, {
              frame: f.id,
              tail: 'lean',
              glass: 'clear',
              reactors: r.id,
              bubble: b.id,
              core: c.id,
            });
            expect(ship.nozzles).toHaveLength(2);
            expect(() => ship.update(v, 1, 0.016, 1, 0.5, 0.5)).not.toThrow();
            ship.dispose();
          }
    // Hundreds of ships: about 7 s with coverage on, and twice that on a slow machine.
  }, 45_000);

  it('lights its core in the fire’s colour, and follows a change of fire', () => {
    const ship = buildShip(hullById('gold'), fire, null, {
      frame: 'classic',
      tail: 'lean',
      glass: 'clear',
      reactors: 'side',
      bubble: 'dome',
      core: 'orb',
    });
    const lit: THREE.MeshBasicMaterial[] = [];
    ship.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial)
        lit.push(o.material);
    });
    expect(lit.length).toBeGreaterThan(0);
    const plasma = fireById('plasma');
    ship.setFire(plasma);
    const want = new THREE.Color(...plasma.stops[1]).multiplyScalar(2.2);
    expect(lit.some((m) => m.color.equals(want))).toBe(true);
  });

  it('edges the new frames with light that follows a change of fire (2026-12-17)', () => {
    const parts = {
      tail: 'lean',
      glass: 'clear',
      reactors: 'side',
      bubble: 'dome',
      core: 'none',
    } as const;
    const blaze = fireById('blaze');
    const want = new THREE.Color(...blaze.stops[1]).multiplyScalar(1.6);
    const litMeshes = (frame: FrameId) => {
      const ship = buildShip(hullById('red'), fire, null, { ...parts, frame });
      const count = () => {
        let n = 0;
        ship.group.traverse((o) => {
          if (
            o instanceof THREE.Mesh &&
            o.material instanceof THREE.MeshBasicMaterial &&
            o.material.color.equals(want)
          )
            n++;
        });
        return n;
      };
      expect(count()).toBe(0);
      ship.setFire(blaze);
      return count();
    };
    // The Classic's only line of light is on the pilot's helmet; the new frames are edged in it.
    const classic = litMeshes('classic');
    expect(classic).toBe(1);
    for (const frame of ['manta', 'dart', 'catamaran', 'wedge'] as const)
      expect(litMeshes(frame)).toBeGreaterThan(classic + 2);
  });

  it('fits the pilot inside every cockpit on every frame (2026-12-17)', () => {
    for (const f of FRAMES)
      for (const b of BUBBLES) {
        const ship = buildShip(hullById('red'), fire, null, {
          frame: f.id,
          tail: 'lean',
          glass: 'clear',
          reactors: 'side',
          bubble: b.id,
          core: 'none',
        });
        ship.group.updateMatrixWorld(true);
        const glass: THREE.Box3[] = [];
        const helmets: THREE.Box3[] = [];
        ship.group.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          const m = o.material as THREE.Material & { opacity?: number; color?: THREE.Color };
          if (m.transparent && m.opacity === 0.32) glass.push(new THREE.Box3().setFromObject(o));
          if (m instanceof THREE.MeshPhysicalMaterial && m.color.getHex() === 0xe6d8bc)
            helmets.push(new THREE.Box3().setFromObject(o));
        });
        expect(helmets.length).toBe(
          b.id === 'twin' ? 2 : b.id === 'clean' || b.id === 'pearl' ? 0 : 1,
        );
        if (!helmets.length) continue;
        const top = Math.max(...glass.map((g) => g.max.y));
        for (const h of helmets) expect(h.max.y).toBeLessThan(top);
      }
  });

  it('turns the canopy chrome or into the hull’s paint, with no pilot behind it (2026-12-17)', () => {
    const build = (glass: 'clear' | 'chrome' | 'body') =>
      buildShip(hullById('red'), fire, null, {
        frame: 'dart',
        tail: 'twin',
        glass,
        reactors: 'side',
        bubble: 'racer',
        core: 'none',
      }).group;
    const helmets = (g: THREE.Object3D) => {
      let n = 0;
      g.traverse((o) => {
        if (
          o instanceof THREE.Mesh &&
          o.material instanceof THREE.MeshPhysicalMaterial &&
          o.material.color.getHex() === 0xe6d8bc
        )
          n++;
      });
      return n;
    };
    const transparent = (g: THREE.Object3D) => {
      let n = 0;
      g.traverse((o) => {
        if (o instanceof THREE.Mesh && (o.material as THREE.Material).transparent) n++;
      });
      return n;
    };
    expect(helmets(build('clear'))).toBe(1);
    for (const glass of ['chrome', 'body'] as const) {
      const g = build(glass);
      expect(helmets(g)).toBe(0);
      expect(transparent(g)).toBeLessThan(transparent(build('clear')));
    }
  });

  it('builds every tail on both new frames, and none on the Classic', () => {
    const meshes = (frame: FrameId, tail: (typeof TAILS)[number]['id']) => {
      let n = 0;
      buildShip(hullById('red'), fire, null, {
        frame,
        tail,
        glass: 'clear',
        reactors: 'side',
        bubble: 'dome',
        core: 'none',
      }).group.traverse((o) => {
        if (o instanceof THREE.Mesh) n++;
      });
      return n;
    };
    for (const frame of ['manta', 'dart', 'catamaran', 'wedge'] as const) {
      const lean = meshes(frame, 'lean');
      // Bridge (Spoiler): four fins and a floating wing with its light; Arch: two fins, the arch and a light;
      // Spine: one fin and a floating wing with its light.
      expect(meshes(frame, 'bridge')).toBe(lean + 4);
      // Twin: the same four fins without the spoiler wing and its light.
      expect(meshes(frame, 'twin')).toBe(lean + 2);
      expect(meshes(frame, 'arch')).toBe(lean + 2);
      expect(meshes(frame, 'spine')).toBe(lean + 1);
    }
    expect(meshes('classic', 'bridge')).toBe(meshes('classic', 'lean'));
  });

  it('gives each frame its own shape, keeping the Classic as it was', () => {
    const size = (frame: (typeof FRAMES)[number]['id']) => {
      const ship = buildShip(hullById('red'), fire, null, {
        frame,
        tail: 'lean',
        glass: 'clear',
        reactors: 'side',
        bubble: 'dome',
        core: 'none',
      });
      return new THREE.Box3().setFromObject(ship.group).getSize(new THREE.Vector3());
    };
    const classic = size('classic');
    const manta = size('manta');
    const dart = size('dart');
    // The manta's wings reach wider than the Classic's pods; the dart is longest.
    expect(manta.x).toBeGreaterThan(classic.x);
    expect(dart.z).toBeGreaterThan(manta.z);
  });
});

describe('the leopard and the Space Racer (2026-11-21)', () => {
  const metals = (g: THREE.Object3D) => {
    const out: THREE.MeshStandardMaterial[] = [];
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material])
        if (m instanceof THREE.MeshStandardMaterial && !(m instanceof THREE.MeshPhysicalMaterial))
          out.push(m);
    });
    return out;
  };
  const gold = new THREE.Color(hullById('leopard').rim);

  it('gives the leopard gold rims on every car body and gold trim on the ship', () => {
    const v = newVehicle('car', 0, 0, 0);
    // The Future GT and the Space Racer have rims of light: those glow gold.
    const goldLight = gold.clone().multiplyScalar(2.4);
    for (const b of BODIES) {
      const car = buildVehicle('car', hullById('leopard'), fire, null, b.id);
      expect(() => car.update(v, 1, 0.016, 1, 0.5, 0.5)).not.toThrow();
      let lightGold = false;
      car.group.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial)
          lightGold ||= o.material.color.equals(goldLight);
      });
      const metalGold = metals(car.group).some((m) => m.color.equals(gold) && m.metalness === 1);
      expect(metalGold || lightGold).toBe(true);
      car.dispose();
    }
    const ship = buildVehicle('ship', hullById('leopard'), fire, null);
    expect(metals(ship.group).some((m) => m.color.equals(gold))).toBe(true);
    ship.dispose();
  });

  it('puts the rims back to their own colour on another hull', () => {
    const car = buildVehicle('car', hullById('leopard'), fire, null, 'classic');
    car.setHull(hullById('red'), null);
    expect(metals(car.group).some((m) => m.color.equals(gold))).toBe(false);
    car.dispose();
  });

  it('lights the Space Racer in its hull’s colour, and follows a new paint', () => {
    const lit = (g: THREE.Object3D) => {
      const out: THREE.MeshBasicMaterial[] = [];
      g.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial)
          out.push(o.material);
      });
      return out;
    };
    const paint = { ...hullById('paint'), colour: '#ff2a8a' };
    const racer = buildVehicle('car', paint, fire, null, 'racer');
    const want = new THREE.Color('#ff2a8a').multiplyScalar(2.4);
    expect(lit(racer.group).filter((m) => m.color.equals(want)).length).toBeGreaterThan(0);
    const lime = { ...paint, colour: '#7ad62a' };
    racer.setHull(lime, null);
    const want2 = new THREE.Color('#7ad62a').multiplyScalar(2.4);
    expect(lit(racer.group).some((m) => m.color.equals(want2))).toBe(true);
    racer.dispose();
  });
});

describe('old chrome', () => {
  it('is a reflecting metal, hazier and warmer than new chrome, with a rubbed sheen', () => {
    const env = new THREE.Texture();
    const old = hullMaterial(hullById('oldChrome'), env);
    const chrome = hullMaterial(hullById('chrome'), env);
    expect(old.metalness).toBe(1);
    expect(old.envMap).toBe(env);
    expect(old.roughness).toBeGreaterThan(chrome.roughness);
    expect(old.envMapIntensity).toBeLessThan(chrome.envMapIntensity);
    expect(old.envMapIntensity).toBeGreaterThan(1);
    expect(old.sheen).toBeGreaterThan(0);
    expect(old.color.r).toBeGreaterThan(old.color.b);
    old.dispose();
    chrome.dispose();
  });
});
