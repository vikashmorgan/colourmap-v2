import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing, the real scene and rules underneath.
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    toneMapping = 0;
    toneMappingExposure = 1;
    shadowMap = { enabled: false, type: 0, autoUpdate: true, needsUpdate: false };
    debug = { checkShaderErrors: true };
    domElement = document.createElement('canvas');
    render = vi.fn();
    dispose = vi.fn();
    compileAsync = vi.fn(async () => {});
    setPixelRatio() {}
    setSize() {}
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
vi.setConfig({ testTimeout: 60_000 });

import * as THREE from 'three';
import { FLOATER, floatLook, PLANKS, WATCH, WOMEN } from '@/lib/art/jack-float';
import { FloatScene } from './float-scene';

let s: FloatScene;
const opened = vi.fn();

describe('the yoga on the water', () => {
  beforeAll(async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const canvas = document.createElement('canvas');
    canvas.width = 390;
    canvas.height = 844;
    s = new FloatScene(canvas, { autoplay: false });
    s.onOpen = opened;
    s.finish();
    s.frame(1 / 30);
    await Promise.resolve();
    await Promise.resolve();
  }, 120_000);
  afterAll(() => {
    s.dispose();
    expect(s.renderer.dispose).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('says once that you see it, and is light enough for a phone', () => {
    for (let i = 0; i < 5; i++) s.frame(1 / 30);
    expect(s.renderer.render).toHaveBeenCalled();
    expect(opened).toHaveBeenCalledOnce();
    let n = 0;
    s.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = o.geometry as THREE.BufferGeometry;
      const many = o instanceof THREE.InstancedMesh ? o.count : 1;
      n += ((g.index?.count ?? g.attributes.position.count) / 3) * many;
    });
    expect(n).toBeLessThan(600_000);
  });

  it('has Jack, five women and three men, all on the planks', () => {
    const at = (p: { x: number; z: number }) =>
      s.scene.children.filter((o) => o.position.x === p.x && o.position.z === p.z);
    for (const p of [FLOATER, ...WOMEN, ...WATCH]) {
      const there = at(p);
      expect(there).toHaveLength(1);
      expect(there[0].position.y).toBeGreaterThanOrEqual(PLANKS);
      expect(there[0].position.y).toBeLessThan(PLANKS + 0.1);
    }
  });

  it('goes round with your finger, and back to the first picture', () => {
    const was = s.camera.position.clone();
    s.turn(-300, 0);
    for (let i = 0; i < 60; i++) s.frame(1 / 30);
    expect(s.camera.position.distanceTo(was)).toBeGreaterThan(4);
    s.reset();
    expect(s.look).toEqual(floatLook(390 / 844));
  });
});
