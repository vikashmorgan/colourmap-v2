import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  ARENA_IDS,
  ARENAS,
  type ArenaId,
  CAMERA_ROOM,
  FLOOR_R,
  FORCE,
  HEADROOM,
  KERB,
} from '@/lib/art/duel-arenas';
import type { ArenaView } from './arena-kit';
import { clockTurn } from './arena-throne';
import { aroundArena, BUILD_ARENA } from './duel-arenas';

// Under coverage on a slow CI machine a build here takes most of the usual 15 seconds.
vi.setConfig({ testTimeout: 60_000 });

/** Every corner of what is solid and shown, in the stage's own metres. */
function corners(view: ArenaView, each: (p: THREE.Vector3) => void) {
  view.group.updateMatrixWorld(true);
  const home = view.stage.matrixWorld.clone().invert();
  const p = new THREE.Vector3();
  const m = new THREE.Matrix4();
  view.group.traverseVisible((o) => {
    if (!(o instanceof THREE.Mesh) || o.name === 'floor') return;
    const mat = o.material as THREE.Material;
    if (mat.transparent || o.geometry instanceof THREE.InstancedBufferGeometry) return;
    const at = o.geometry.attributes.position;
    const copies = o instanceof THREE.InstancedMesh ? o.count : 1;
    for (let k = 0; k < copies; k++) {
      m.multiplyMatrices(home, o.matrixWorld);
      if (o instanceof THREE.InstancedMesh) {
        const own = new THREE.Matrix4();
        o.getMatrixAt(k, own);
        m.multiply(own);
      }
      for (let i = 0; i < at.count; i++) each(p.fromBufferAttribute(at, i).applyMatrix4(m));
    }
  });
}

describe.each(ARENA_IDS)('the %s arena', (id: ArenaId) => {
  const view = BUILD_ARENA[id]();

  it('stands at its own place, with nothing in the way of the fight or the camera', () => {
    expect(view.id).toBe(id);
    expect(view.stage.position.toArray()).toEqual([...ARENAS[id].at]);
    view.step(1, [], 1000);
    view.force([0, 0], -1);
    let inFight = 0;
    let inView = 0;
    let broken = 0;
    corners(view, ({ x, y, z }) => {
      const r = Math.hypot(x, z);
      if (!Number.isFinite(r + y)) broken++;
      if (r < FLOOR_R && y > 0.06 && y < HEADROOM) inFight++;
      if (r < CAMERA_ROOM.r && y > KERB && y < CAMERA_ROOM.y) inView++;
    });
    expect({ broken, inFight, inView }).toEqual({ broken: 0, inFight: 0, inView: 0 });
  });

  it('shows the Force only while it works', () => {
    const look = () => {
      const seen: unknown[] = [];
      view.stage.traverse((o) => {
        if (o instanceof THREE.PointLight) seen.push(o.intensity > 0);
        seen.push(o.visible);
      });
      return JSON.stringify(seen);
    };
    view.force([0, 0], -1);
    const still = look();
    view.force([2, -3], FORCE[id].wind + 0.2, [0, 5]);
    expect(look()).not.toBe(still);
    view.force([2, -3], FORCE[id].over + 0.1, [0, 5]);
    expect(look()).toBe(still);
  });

  it('lets go of all it made', () => {
    const gone = vi.fn();
    let n = 0;
    const seen = new Set<THREE.BufferGeometry>();
    view.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Points) || seen.has(o.geometry)) return;
      seen.add(o.geometry);
      n++;
      o.geometry.addEventListener('dispose', () => gone(o.geometry.uuid));
    });
    view.dispose();
    expect(new Set(gone.mock.calls.map(([u]) => u)).size).toBe(n);
  });
});

describe('Dalí’s soft clock', () => {
  it('races while it warns, then slows and stops while time holds your rival', () => {
    const { wind, land, over } = FORCE.throne;
    const speed = (t: number) => (clockTurn(t + 0.01) - clockTurn(t)) / 0.01;
    expect(clockTurn(-1)).toBe(0);
    expect(speed(wind / 2)).toBeGreaterThan(10);
    expect(speed(land)).toBeLessThan(speed(wind / 2) / 5);
    expect(speed(over - 0.1)).toBeLessThan(0.01);
  });
});

describe('what lies round an arena', () => {
  // The dome's sky needs a real renderer to paint its planet, so only the ground is asked here.
  it.each([
    'temple',
    'mesa',
    'mine',
    'ring',
    'throne',
    'halo',
    'fire',
  ] as const)('leaves the %s its room to fight and look', (id) => {
    const around = aroundArena(id, null as unknown as THREE.WebGLRenderer, true);
    const camera = new THREE.PerspectiveCamera();
    around.update(3, camera);
    around.group.updateMatrixWorld(true);
    const from = new THREE.Vector3(...ARENAS[id].at);
    from.y += 5;
    const ray = new THREE.Raycaster();
    const solid: THREE.Object3D[] = [];
    around.group.traverseVisible((o) => {
      if (o instanceof THREE.Mesh && !(o.material as THREE.Material).transparent) solid.push(o);
    });
    let nearest = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ray.set(from, new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
      ray.far = 40;
      const near = ray
        .intersectObjects(solid, false)
        .find((h) => h.object.name !== 'sky' && h.distance > 0.01);
      nearest = Math.min(nearest, near?.distance ?? Number.POSITIVE_INFINITY);
    }
    expect(nearest).toBeGreaterThan(CAMERA_ROOM.r);
  }, 40_000);
});
