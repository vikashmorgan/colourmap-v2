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
import { laneAt } from '@/lib/art/outpost';
import { BEFORE, COMES_IN, GUESTS, goalOf, newTale, OUTSIDE } from '@/lib/art/outpost-tale';
import type { TownMap } from '@/lib/art/town-walk';
import { OutpostScene, type OutpostStatus } from './outpost-scene';

let s: OutpostScene;
const told: OutpostStatus[] = [];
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
const put = ([x, z]: readonly [number, number]) => {
  s.walker.pos = [x, z];
};
/** How far off the middle of the picture somebody's head is (1: at its edge). */
const seen = (who: string) => {
  const g = s.scene.getObjectByName(who) as THREE.Object3D;
  s.scene.updateMatrixWorld(true);
  s.camera.updateMatrixWorld(true);
  const at = g.getWorldPosition(new THREE.Vector3());
  at.y += 2.4;
  const p = at.project(s.camera);
  return Math.max(Math.abs(p.x), Math.abs(p.y));
};

describe('the hidden outpost in the story', () => {
  beforeAll(async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    vi.stubGlobal('fetch', () => new Promise(() => {}));
    const canvas = document.createElement('canvas');
    canvas.width = 390;
    canvas.height = 844;
    s = new OutpostScene(canvas, { told: 'man', autoplay: false });
    s.onStory = (x) => told.push(x);
    s.onStage = (x) => stages.push(x);
    s.finish();
    s.frame(1 / 30);
    before = { asked: vi.mocked(s.renderer.compileAsync).mock.calls.length, drawn: drawn() };
    await Promise.resolve();
    await Promise.resolve();
  }, 120_000);
  afterAll(() => {
    s.dispose();
    vi.unstubAllGlobals();
  });

  it('makes every shader before the first picture, and then sets you down on the sand', () => {
    expect(before).toEqual({ asked: 1, drawn: 0 });
    run(0.1);
    expect(drawn()).toBeGreaterThan(0);
    expect(s.walker.pos).toEqual(COMES_IN.at);
    expect(told.at(-1)).toMatchObject({ stage: 'in', goal: { name: 'Their fire' } });
  });

  it('marks the next bend on the ground, under the eyes of the one on the rock', () => {
    const mark = s.scene.getObjectByName('marker')?.parent as THREE.Object3D;
    expect(mark.visible).toBe(true);
    expect(mark.position.x).toBeGreaterThan(s.walker.pos[0] + 5);
    expect(mark.position.z).toBeCloseTo(laneAt(mark.position.x).mid);
    expect(s.scene.getObjectByName('watcher')?.visible).toBe(true);
  });

  it('has nothing standing in the straight way from each mark to the next', () => {
    const map = (s as unknown as { map: TownMap }).map;
    const you: [number, number] = [...COMES_IN.at];
    const tale = newTale();
    let steps = 0;
    for (; steps < 1000; steps++) {
      const goal = goalOf(tale, you);
      if (!goal) throw new Error('no goal');
      const [dx, dz] = [goal.at[0] - you[0], goal.at[1] - you[1]];
      const far = Math.hypot(dx, dz);
      if (far < 0.5) break;
      you[0] += (dx / far) * 0.25;
      you[1] += (dz / far) * 0.25;
      expect(map.free(...you), `at ${you.map((v) => v.toFixed(1))}`).toBe(true);
    }
    expect(Math.hypot(you[0] - BEFORE.keeper[0], you[1] - BEFORE.keeper[1])).toBeLessThan(1);
  });

  it('can be walked from the sand to the fire by following the arrow', () => {
    for (let t = 0; t < 60 && !stages.length; t += 1 / 30) {
      const side = s.now().goal?.side ?? 0;
      s.pad = { x: Math.max(-1, Math.min(1, side * 3)), y: Math.abs(side) < 1 ? 1 : 0, run: true };
      s.frame(1 / 30);
    }
    expect(stages).toEqual(['keeper']);
    expect(s.walker.pos).toEqual(BEFORE.keeper);
    // He is not up there any more: he is down here, under the lamp.
    expect(s.scene.getObjectByName('watcher')?.visible).toBe(false);
    expect(s.scene.getObjectByName('marker')?.parent?.visible).toBe(false);
  });

  it('turns the two of you to each other, and lets nobody walk off', () => {
    s.pad = { x: 0, y: 1, run: true };
    run(1);
    expect(s.walker.pos).toEqual(BEFORE.keeper);
    const g = s.scene.getObjectByName('keeper') as THREE.Object3D;
    expect(Math.cos(g.rotation.y - s.walker.yaw)).toBeCloseTo(-1);
    expect(seen('keeper')).toBeLessThan(0.9);
    expect(told.at(-1)?.line?.who).toBe('The keeper of the radio');
  });

  it('knows where the face of whoever speaks is', () => {
    const c = s.renderer.domElement;
    Object.defineProperty(c, 'clientWidth', { value: 390, configurable: true });
    Object.defineProperty(c, 'clientHeight', { value: 844, configurable: true });
    s.frame(1 / 30);
    s.camera.updateMatrixWorld();
    const m = s.mouth();
    expect(m?.x).toBeGreaterThan(60);
    expect(m?.x).toBeLessThan(330);
    expect(m?.y).toBeGreaterThan(200);
    expect(m?.y).toBeLessThan(420);
  });

  it('has no rolling in a talk', () => {
    expect(s.roll()).toBe(false);
    expect(s.walker.roll).toBeFalsy();
  });

  it('goes on from him to the detective, with the same lights all the time', () => {
    const n = lights();
    s.goOn();
    s.answer('hat');
    s.goOn();
    s.goOn();
    expect(stages.at(-1)).toBe('lamp');
    run(0.5);
    expect(told.at(-1)?.goal?.name).toBe('The one with the hat');
    put([GUESTS.hat.x - 3, GUESTS.hat.z - 3]);
    run(1.5);
    expect(stages.at(-1)).toBe('hat');
    expect(told.at(-1)?.line?.text).toContain('a man');
    expect(seen('hat')).toBeLessThan(0.9);
    // A light more or less, and every shader would be made again.
    expect(lights()).toBe(n);
  });

  it('ends outside, the two of you before the red light on the mountain', () => {
    s.goOn();
    s.answer('name');
    s.goOn();
    s.goOn();
    s.goOn();
    expect(stages.at(-1)).toBe('light');
    run(1);
    const g = s.scene.getObjectByName('hat') as THREE.Object3D;
    expect([g.position.x, g.position.z]).toEqual(OUTSIDE.hat);
    expect(g.visible).toBe(true);
    expect(seen('hat')).toBeLessThan(0.9);
    expect(seen('red light')).toBeLessThan(0.9);
    s.goOn();
    expect(stages.at(-1)).toBe('over');
    run(0.5);
    expect(told.at(-1)).toMatchObject({ line: null, goal: null });
  });
});
