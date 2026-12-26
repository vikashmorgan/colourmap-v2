import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing, the real room underneath.
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    shadowMap = {};
    toneMappingExposure = 1;
    domElement = document.createElement('canvas');
    forceContextLoss() {}
    setPixelRatio() {}
    setSize() {}
    render() {}
    dispose() {}
  }
  class FakePmrem {
    fromScene() {
      return { texture: new three.Texture() };
    }
    dispose() {}
  }
  return { ...three, WebGLRenderer: FakeRenderer, PMREMGenerator: FakePmrem };
});

import { OldMineScene } from './old-mine-scene';

let s: OldMineScene;
beforeAll(() => {
  // As a phone builds it: the same place, lighter.
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  s = new OldMineScene(document.createElement('canvas'), { autoplay: false });
}, 60_000);
afterAll(() => {
  s.dispose();
  vi.unstubAllGlobals();
});
const run = (secs: number) => {
  for (let t = 0; t < secs; t += 0.05) s.step(0.05);
};

describe('the old mine, walked', () => {
  it('stands you before the mouth, in the sun, looking at it', () => {
    const way = s.camera.getWorldDirection(new THREE.Vector3());
    const mouth = s.frame3.localToWorld(new THREE.Vector3(0, 1.5, 0)).sub(s.camera.position);
    expect(way.angleTo(mouth)).toBeLessThan(0.2);
  });

  it('walks you in, tells how deep you are, and opens your eyes to the dark', () => {
    const deep = vi.fn();
    s.onDeep = deep;
    const day = s.renderer.toneMappingExposure;
    s.pad = { x: 0, y: 1, run: false };
    run(12);
    expect(deep.mock.calls.at(-1)?.[0]).toBeGreaterThan(5);
    expect(s.renderer.toneMappingExposure).toBeGreaterThan(day * 1.3);
  });

  it('looks wider on a tall phone', () => {
    s.resize(390, 844);
    const tall = s.camera.fov;
    s.resize(1280, 720);
    expect(s.camera.fov).toBeLessThan(tall);
  });

  it('looks where you drag', () => {
    const before = s.walker.yaw;
    s.look(0.2, 0);
    expect(s.walker.yaw).toBeGreaterThan(before);
  });
});
