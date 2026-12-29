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
import { FALL, firstLook, LESSON, ROOF } from '@/lib/art/jack-yoga';
import { YogaScene, type YogaStatus } from './yoga-scene';

let s: YogaScene;
const told: YogaStatus[] = [];
let before = { asked: 0, drawn: 0 };
const drawn = () => vi.mocked(s.renderer.render).mock.calls.length;
const run = (secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};
const money = () => {
  const all: THREE.InstancedMesh[] = [];
  s.scene.traverse((o) => {
    if (o instanceof THREE.InstancedMesh && o.geometry instanceof THREE.PlaneGeometry) all.push(o);
  });
  return all[0];
};

describe('the lesson on the roof', () => {
  beforeAll(async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const canvas = document.createElement('canvas');
    canvas.width = 390;
    canvas.height = 844;
    s = new YogaScene(canvas, { autoplay: false });
    s.onStatus = (x) => told.push(x);
    s.finish();
    s.frame(1 / 30);
    before = { asked: vi.mocked(s.renderer.compileAsync).mock.calls.length, drawn: drawn() };
    await Promise.resolve();
    await Promise.resolve();
  }, 120_000);
  afterAll(() => {
    s.dispose();
    expect(s.renderer.dispose).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('makes every shader before the first picture, and is light enough for a phone', () => {
    expect(before).toEqual({ asked: 1, drawn: 0 });
    run(0.1);
    expect(drawn()).toBeGreaterThan(0);
    expect(told[0]).toEqual({ said: null });
    let n = 0;
    s.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = o.geometry as THREE.BufferGeometry;
      const many = o instanceof THREE.InstancedMesh ? o.count : 1;
      n += ((g.index?.count ?? g.attributes.position.count) / 3) * many;
    });
    expect(n).toBeLessThan(400_000);
  });

  it('tells what is said, once for each line', () => {
    s.time = LESSON[0].at - 0.2;
    told.length = 0;
    run(1);
    expect(told).toEqual([{ said: LESSON[0] }]);
  });

  it('throws his money in the air when he lands in it', () => {
    s.time = FALL.at - 0.5;
    run(0.2);
    expect(money().visible).toBe(false);
    s.time = FALL.at + FALL.down + 0.5;
    run(0.1);
    expect(money().visible).toBe(true);
  });

  it('goes round him with your finger, and back to the first picture', () => {
    const at = s.camera.position.clone();
    s.turn(-300, 0);
    run(2);
    expect(s.camera.position.distanceTo(at)).toBeGreaterThan(4);
    // A phone that is turned over does not take your own view from you.
    const { round } = s.look;
    s.resize(844, 390);
    expect(s.look.round).toBe(round);
    s.reset();
    run(3);
    expect(s.look).toEqual(firstLook(844 / 390));
    expect(s.camera.position.y).toBeGreaterThan(ROOF.y);
  });
});
