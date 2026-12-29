import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing, the real scene underneath.
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    toneMapping = 0;
    toneMappingExposure = 1;
    domElement = document.createElement('canvas');
    render() {}
    dispose() {}
    setPixelRatio() {}
    setSize() {}
    setRenderTarget() {}
    getRenderTarget() {
      return null;
    }
    forceContextLoss() {}
  }
  class FakePmrem {
    fromScene() {
      return { texture: new three.Texture() };
    }
    dispose() {}
  }
  return { ...three, WebGLRenderer: FakeRenderer, PMREMGenerator: FakePmrem };
});

import { OWN_COAT } from '@/lib/art/bikes';
import { GarageScene, type Parked } from './garage-scene';

const NOMAD: Parked = { bike: 'nomad', coat: OWN_COAT, place: 'plain' };
let s: GarageScene;
const run = (secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};
const bike = () => s.robot?.group.children[0] as THREE.Object3D;
const wears = (hex: string) => {
  let found = false;
  bike().traverse((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial)
      found ||= `#${o.material.color.getHexString()}` === hex;
  });
  return found;
};

beforeAll(() => {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('coarse') }));
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [1200, 700];
  s = new GarageScene(canvas, NOMAD, false);
}, 60_000);
afterAll(() => {
  s.dispose();
  vi.unstubAllGlobals();
});

describe('the garage', () => {
  it('lets a new bike down from above, and it comes to rest over the plate', () => {
    s.frame(1 / 30);
    const high = bike().position.y;
    run(4);
    expect(bike().position.y).toBeLessThan(high - 1);
    expect(bike().position.y).toBeGreaterThan(0.2);
    expect(bike().position.y).toBeLessThan(0.5);
  });

  it('seats who you race as, on their own bike in its own paint', () => {
    const bones = () => {
      let n = 0;
      bike().traverse((o) => {
        if (o instanceof THREE.SkinnedMesh) n++;
      });
      return n;
    };
    const was = bones();
    s.setRobot({ ...NOMAD, bike: 'bobber', rider: 'skink' });
    run(3);
    expect(bones()).toBeGreaterThan(was);
    s.setRobot(NOMAD);
    run(3);
    expect(bones()).toBe(was);
  });

  it('turns to the end you work on, and keeps a long bike in the middle', () => {
    s.face(2.05);
    run(3);
    expect(Math.cos(s.turn - 2.05)).toBeGreaterThan(0.98);
    s.setRobot({ ...NOMAD, bike: 'chopper' });
    run(4);
    const all = new THREE.Box3();
    bike().traverse((o) => {
      if (o instanceof THREE.Mesh && o.castShadow) all.expandByObject(o);
    });
    // Across and along the plate, its middle is the plate's.
    expect(Math.hypot(all.min.x + all.max.x, all.min.z + all.max.z) / 2).toBeLessThan(0.5);
    s.setRobot(NOMAD);
    run(4);
  });

  it('paints it where it stands, and brings another one down', () => {
    expect(wears('#2f5a63')).toBe(false);
    s.setRobot({ ...NOMAD, coat: { ...OWN_COAT, main: '#2f5a63' } });
    run(0.2);
    expect(wears('#2f5a63')).toBe(true);
    expect(bike().position.y).toBeLessThan(0.5);
    s.setRobot({ ...NOMAD, bike: 'bobber' });
    run(0.1);
    expect(bike().position.y).toBeGreaterThan(1);
  });

  it('leans into the way you spin it, and stands up again', () => {
    run(3);
    s.hold();
    for (let i = 0; i < 10; i++) {
      s.drag(12, 0, 1 / 30);
      s.frame(1 / 30);
    }
    s.release();
    expect(bike().rotation.z).toBeLessThan(-0.1);
    run(6);
    expect(Math.abs(bike().rotation.z)).toBeLessThan(0.05);
  });

  it('shows the whole of it, longer than a robot', () => {
    s.resize(1200, 700);
    run(1);
    s.camera.updateMatrixWorld();
    for (const z of [-2.4, 2.4]) {
      const p = bike()
        .localToWorld(new THREE.Vector3(0, 0.6, z))
        .project(s.camera);
      expect(Math.abs(p.x)).toBeLessThan(1);
      expect(Math.abs(p.y)).toBeLessThan(1);
    }
  });
});
