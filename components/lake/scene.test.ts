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
// It builds a whole town: many seconds on a busy CI machine.
vi.setConfig({ testTimeout: 60_000 });

import * as THREE from 'three';
import { BEFORE_JACK, COMES_IN, DECK, GUESTS, JACK } from '@/lib/art/jack-lake';
import { LakeScene, type LakeStatus } from './scene';

let s: LakeScene;
const told: LakeStatus[] = [];
const stages: string[] = [];
let before = { asked: 0, drawn: 0 };
const run = (secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};
const lights = () => {
  let n = 0;
  s.scene.traverseVisible((o) => {
    if (o instanceof THREE.Light) n++;
  });
  return n;
};
const drawn = () => vi.mocked(s.renderer.render).mock.calls.length;

describe('the scene at the lake', () => {
  beforeAll(async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    vi.stubGlobal('fetch', () => new Promise(() => {}));
    const canvas = document.createElement('canvas');
    canvas.width = 390;
    canvas.height = 844;
    s = new LakeScene(canvas, { told: 'man', autoplay: false });
    s.onStatus = (x) => told.push(x);
    s.onStage = (x) => stages.push(x);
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
    expect(s.walker.pos).toEqual([COMES_IN.x, COMES_IN.z]);
    let n = 0;
    s.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = o.geometry as THREE.BufferGeometry;
      const many = o instanceof THREE.InstancedMesh ? o.count : 1;
      n += ((g.index?.count ?? g.attributes.position.count) / 3) * many;
    });
    expect(n).toBeLessThan(750_000);
  });

  it('comes in from the first wide look to your shoulder', () => {
    const far = () => s.camera.position.distanceTo(new THREE.Vector3(...[0, 0, COMES_IN.z]));
    const wide = far();
    run(6);
    expect(far()).toBeLessThan(wide - 4);
    s.turnHead(400, 0);
    run(1);
    const turned = s.camera.position.clone();
    s.turnHead(-400, 0);
    run(1);
    expect(s.camera.position.distanceTo(turned)).toBeGreaterThan(3);
  });

  it('can be walked to Jack by following the arrow, with the same lights all the time', () => {
    const n = lights();
    for (let t = 0; t < 60 && !stages.length; t += 1 / 30) {
      const side = s.now().goal?.side ?? 0;
      s.pad = { x: Math.max(-1, Math.min(1, side * 3)), y: Math.abs(side) < 1 ? 1 : 0, run: true };
      s.frame(1 / 30);
    }
    expect(stages).toEqual(['jack']);
    expect(s.walker.pos).toEqual(BEFORE_JACK);
    expect(lights()).toBe(n);
  });

  it('shows his face while he talks, and holds you there', () => {
    expect(s.roll()).toBe(false);
    s.pad = { x: 0, y: 1, run: true };
    run(1.5);
    expect(s.walker.pos).toEqual(BEFORE_JACK);
    s.camera.updateMatrixWorld(true);
    const face = new THREE.Vector3(JACK.x, DECK.y + 3.4, JACK.z).project(s.camera);
    expect(Math.max(Math.abs(face.x), Math.abs(face.y))).toBeLessThan(0.95);
    expect(told.at(-1)?.line?.who).toBe('Crocodile Jack');
  });

  it('knows where his face is on the screen', () => {
    const c = s.renderer.domElement;
    Object.defineProperty(c, 'clientWidth', { value: 390, configurable: true });
    Object.defineProperty(c, 'clientHeight', { value: 844, configurable: true });
    s.frame(1 / 30);
    s.camera.updateMatrixWorld();
    const m = s.mouth();
    // In the upper half, with room for a plate over it.
    expect(m?.x).toBeGreaterThan(60);
    expect(m?.x).toBeLessThan(330);
    expect(m?.y).toBeGreaterThan(200);
    expect(m?.y).toBeLessThan(420);
  });

  it('lets you look round after his talk', () => {
    s.goOn();
    s.goOn();
    expect(told.at(-1)?.choices).toHaveLength(3);
    s.answer('juice');
    // His answer, and then the tape he wants.
    s.goOn();
    expect(stages.at(-1)).toBe('jack');
    for (let i = 0; i < 3; i++) s.goOn();
    expect(stages.at(-1)).toBe('free');
    expect(told.at(-1)).toMatchObject({ stage: 'free', goal: null, choices: [] });
    s.pad = { x: 0, y: -1, run: false };
    run(1);
    expect(s.walker.pos).not.toEqual(BEFORE_JACK);
  });

  it('lets you roll, back the way you came', () => {
    run(1);
    const from = [...s.walker.pos];
    s.pad = { x: 0, y: -1, run: false };
    expect(s.roll()).toBe(true);
    s.pad = { x: 0, y: 0, run: false };
    run(1);
    expect(s.walker.roll).toBeNull();
    expect(Math.hypot(s.walker.pos[0] - from[0], s.walker.pos[1] - from[1])).toBeGreaterThan(2);
  });

  it('hides a guest who would stand between you and the camera', () => {
    const g = GUESTS[0];
    s.camera.position.set(0, 0, 0);
    s.walker.pos = [g.x, g.z + 7];
    s.walker.yaw = 0;
    s.pad = { x: 0, y: 0, run: false };
    run(3);
    const hidden = (s as unknown as { guests: { group: THREE.Group }[] }).guests.some(
      (x) => !x.group.visible,
    );
    const near = GUESTS.some(
      (p) => Math.hypot(p.x - s.camera.position.x, p.z - s.camera.position.z) < 1.5,
    );
    expect(hidden).toBe(near);
  });
});
