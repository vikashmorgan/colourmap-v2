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

import { DEFAULT_SMALL } from '@/lib/art/small-robots';
import { type Benched, BenchScene } from './bench-scene';

const DIBS: Benched = { ...DEFAULT_SMALL, place: 'plain' };
let s: BenchScene;
const run = (secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};
/** How high its hips are, as it is drawn. */
const hips = () => s.robot?.group.children[0].position.y ?? 0;

beforeAll(() => {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('coarse') }));
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [1200, 700];
  s = new BenchScene(canvas, DIBS, false);
}, 60_000);
afterAll(() => {
  s.dispose();
  vi.unstubAllGlobals();
});

describe('the bench', () => {
  it('squats there, gets up to walk on the spot, and squats again', () => {
    run(0.5);
    const low = hips();
    s.setWalk(true);
    run(1);
    const steps = new Set<string>();
    for (let i = 0; i < 20; i++) {
      s.frame(1 / 30);
      steps.add(hips().toFixed(3));
    }
    expect(steps.size).toBeGreaterThan(3);
    s.setWalk(false);
    run(1.5);
    expect(Math.abs(hips() - low)).toBeLessThan(0.05);
  });

  it('puts another one on the plate, all of it in the picture, from every side', () => {
    s.resize(1200, 700);
    s.setRobot({ ...DIBS, walk: 'tiptoe', pack: 'signal' });
    run(1);
    s.camera.updateMatrixWorld();
    for (const y of [0, 1.3]) {
      const p = new THREE.Vector3(0, y, 0);
      s.robot?.group.localToWorld(p).project(s.camera);
      expect(Math.abs(p.y)).toBeLessThan(1);
    }
    for (const f of ['head', 'chest', 'back', 'behind', 'whole'] as const) {
      s.setFocus(f);
      run(0.2);
      expect(Number.isFinite(s.camera.position.z)).toBe(true);
    }
  });
});
