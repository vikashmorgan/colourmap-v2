import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing, the real scene and rules underneath.
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    toneMapping = 0;
    toneMappingExposure = 1;
    shadowMap = { enabled: false, type: 0 };
    domElement = document.createElement('canvas');
    render = vi.fn();
    dispose = vi.fn();
    setPixelRatio() {}
    setSize = vi.fn();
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

// The first test lays out all of Mars.
vi.setConfig({ testTimeout: 60_000 });

import * as THREE from 'three';
import { DEFAULT_BUILD } from '@/lib/art/robot-build';
import { MARS_GROUND } from '@/lib/art/space';
import { BuilderScene, sandHeight } from './scene';

let s: BuilderScene;
const run = (secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};
/** Where a place in the world falls on the picture (px). */
const onPicture = (x: number, y: number, z: number, w: number, h: number) => {
  s.camera.updateMatrixWorld();
  const v = new THREE.Vector3(x, y, z).project(s.camera);
  return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h];
};

/** 1 when the robot faces the camera, -1 when it shows its back. */
const towardYou = () => {
  const robot = s.robot?.group as THREE.Object3D;
  robot.updateWorldMatrix(true, false);
  const you = s.camera.position.clone().setY(0).normalize();
  return new THREE.Vector3(0, 0, 1).transformDirection(robot.matrixWorld).dot(you);
};

beforeAll(() => {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('coarse') }));
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [400, 800];
  s = new BuilderScene(canvas, DEFAULT_BUILD, false);
}, 60_000);
afterAll(() => {
  s.dispose();
  vi.unstubAllGlobals();
});

describe('the builder', () => {
  it('lies level where the robot stands, with dunes farther out', () => {
    expect(Math.abs(sandHeight(1, 1))).toBeLessThan(0.03);
    let high = 0;
    for (let a = 0; a < 6; a += 0.3)
      high = Math.max(high, sandHeight(Math.cos(a) * 150, Math.sin(a) * 150));
    expect(high).toBeGreaterThan(1);
  });

  it('opens with a robot in it, facing you', () => {
    expect(s.robot).not.toBeNull();
    s.frame(1 / 30);
    expect(s.renderer.render).toHaveBeenCalled();
  });

  it('keeps all of the robot in the free part of the picture, on a phone and beside the panel', () => {
    for (const [w, h, under] of [
      [400, 800, { bottom: 300, top: 60 }],
      [1280, 800, { right: 384, top: 60 }],
    ] as const) {
      s.resize(w, h, under);
      const [x, top] = onPicture(0, MARS_GROUND + 2.05, 0, w, h);
      const [, foot] = onPicture(0, MARS_GROUND + 0.05, 0, w, h);
      expect(x).toBeCloseTo((w - ('right' in under ? under.right : 0)) / 2, 0);
      expect(top).toBeGreaterThan(under.top);
      expect(foot).toBeLessThan(h - ('bottom' in under ? under.bottom : 0));
      expect(foot - top).toBeGreaterThan(300);
    }
  });

  it('spins with your finger, runs on when you let go, and comes to rest', () => {
    const from = s.turn;
    s.hold();
    for (let i = 0; i < 5; i++) s.drag(20);
    const held = s.turn;
    expect(held).toBeGreaterThan(from + 0.5);
    s.release();
    run(1);
    expect(s.turn).toBeGreaterThan(held + 0.1);
    run(2.5);
    const slow = s.turn;
    run(0.5);
    expect(s.turn - slow).toBeLessThan(0.02);
    s.nudge(-0.2);
    expect(s.turn).toBeCloseTo(slow - 0.2, 1);
  });

  it('stops where you hold it still', () => {
    s.hold();
    s.drag(40);
    run(0.3);
    const at = s.turn;
    s.release();
    run(1);
    expect(s.turn).toBeCloseTo(at, 3);
  });

  it('turns slowly by itself once it is left alone', () => {
    run(6);
    const at = s.turn;
    run(3);
    expect(s.turn).toBeGreaterThan(at + 0.2);
  });

  it('comes close to the head, and shows its back', () => {
    const far = () => s.camera.position.distanceTo(new THREE.Vector3(0, MARS_GROUND + 1.6, 0));
    const whole = far();
    s.setFocus('head');
    run(3);
    expect(far()).toBeLessThan(whole * 0.6);
    s.setFocus('back');
    run(3);
    expect(towardYou()).toBeLessThan(-0.7);
    s.setFocus('whole');
    run(3);
    expect(towardYou()).toBeGreaterThan(0.5);
  });

  it('comes closer by a pinch, within limits', () => {
    const at = s.camera.position.z;
    s.zoomBy(1.5);
    s.frame(1 / 30);
    expect(Math.abs(s.camera.position.z)).toBeLessThan(Math.abs(at));
    s.zoomBy(1000);
    s.frame(1 / 30);
    expect(Math.abs(s.camera.position.z)).toBeGreaterThan(1);
    s.zoomBy(0.0001);
    s.frame(1 / 30);
    expect(Math.abs(s.camera.position.z)).toBeLessThan(20);
  });

  it('builds only the last of quick taps, and says when it is busy', () => {
    const busy: boolean[] = [];
    s.onBusy = (b) => busy.push(b);
    const old = s.robot;
    s.setRobot({ ...DEFAULT_BUILD, back: 'jets' });
    s.setRobot({ ...DEFAULT_BUILD, back: 'rocket' });
    expect(s.robot).toBe(old);
    run(0.2);
    expect(s.robot).not.toBe(old);
    expect(busy).toEqual([true, true, false]);
    // The same robot again is not built again.
    const now = s.robot;
    s.setRobot({ ...DEFAULT_BUILD, back: 'rocket' });
    run(0.2);
    expect(s.robot).toBe(now);
    s.onBusy = () => {};
  });

  it('goes to another place without building the robot again', () => {
    const now = s.robot;
    const day = s.scene.background;
    s.setRobot({ ...DEFAULT_BUILD, back: 'rocket', place: 'orbit' });
    run(0.2);
    expect(s.place).toBe('orbit');
    expect(s.scene.background).not.toBe(day);
    s.setRobot({ ...DEFAULT_BUILD, back: 'rocket', place: 'evening' });
    run(0.2);
    expect(s.scene.background).toBe(day);
    expect(s.robot).toBe(now);
  });

  it('draws the see-through rings of the planet before the robot, not over it', () => {
    const rings = s.scene.getObjectByName('rings') as THREE.Mesh;
    expect(rings.renderOrder).toBeLessThan(0);
    // three.js draws what is transparent after everything solid, whatever its order.
    expect((rings.material as THREE.Material).transparent).toBe(false);
  });
});
