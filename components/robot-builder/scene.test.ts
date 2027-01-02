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
import { DEFAULT_SPACE_DESIGN } from '@/lib/art/space-design';
import { BuilderScene, sandHeight } from './scene';

/** The first robot, out on Mars. */
const MARS = { ...DEFAULT_BUILD, place: 'mars' } as const;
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
  s = new BuilderScene(canvas, MARS, false);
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

  it('walks on the spot: its legs go, it stays where it is', () => {
    const at = () => s.robot?.group.position.toArray();
    const legs = () => {
      const turns: number[] = [];
      s.robot?.group.traverse((o) => turns.push(o.rotation.x));
      return turns;
    };
    s.setWalk(true);
    run(1.5);
    const [first, home] = [legs(), at()];
    run(0.25);
    const far = legs().map((x, i) => Math.abs(x - first[i]));
    expect(Math.max(...far)).toBeGreaterThan(0.15);
    expect(at()).toEqual(home);
    s.setWalk(false);
    run(3);
    const rest = legs();
    run(0.25);
    expect(Math.max(...legs().map((x, i) => Math.abs(x - rest[i])))).toBeLessThan(0.08);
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
    s.setRobot({ ...DEFAULT_BUILD, back: 'rocket', place: 'mars' });
    run(0.2);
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

  it('has a plain place: no planet, no turntable, only a floor for the shadow', () => {
    const shown = () => {
      const seen: THREE.Object3D[] = [];
      s.scene.traverseVisible((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points) seen.push(o);
      });
      return seen;
    };
    const parts = new Set<THREE.Object3D>();
    s.robot?.group.traverse((o) => parts.add(o));
    s.setRobot({ ...DEFAULT_BUILD, back: 'rocket', place: 'plain' });
    run(0.2);
    const rest = shown().filter((o) => !parts.has(o)) as THREE.Mesh[];
    expect(rest).toHaveLength(2);
    expect(rest.some((o) => o.material instanceof THREE.ShadowMaterial && o.receiveShadow)).toBe(
      true,
    );
    s.setRobot({ ...DEFAULT_BUILD, back: 'rocket', place: 'mars' });
    run(0.2);
    expect(shown().filter((o) => !parts.has(o)).length).toBeGreaterThan(rest.length + 5);
  });

  it.each([
    'drawing',
    'mars',
    'evening',
    'orbit',
    'plain',
  ] as const)('has no rings in the sky: %s', (place) => {
    s.setRobot({ ...DEFAULT_BUILD, place });
    run(0.1);
    expect(s.scene.getObjectByName('rings')).toBeUndefined();
    // Nor their shadow on the planet.
    const body = s.scene.getObjectByName('body') as THREE.Mesh;
    expect((body.material as THREE.ShaderMaterial).defines).not.toHaveProperty('RINGED');
  });

  it('leaves the picture clear for the drawing behind it', () => {
    s.setRobot({ ...DEFAULT_BUILD, place: 'drawing' });
    run(0.2);
    expect(s.scene.background).toBeNull();
  });

  it('picks the machine up, and says where it holds it', async () => {
    s.resize(400, 800, { bottom: 300, top: 60 });
    s.setFocus('whole');
    run(2);
    const at = s.pickUp();
    const machine = s.robot?.take?.(false) as THREE.Object3D;
    run(1.2);
    expect(machine.visible).toBe(true);
    run(0.6);
    const { x, y } = await at;
    expect(Math.abs(x - 200)).toBeLessThan(120);
    expect(y).toBeGreaterThan(60);
    expect(y).toBeLessThan(400);
    // From then on it is in your hands.
    expect(machine.visible).toBe(false);
    run(1);
  });

  it('does something when you only look at all of it, and nothing when you look close', () => {
    /** How high the highest arm is lifted in the next seconds. */
    const lifted = (secs: number) => {
      let high = 0;
      const arms: THREE.Object3D[] = [];
      s.robot?.group.traverse((o) => arms.push(o));
      for (let t = 0; t < secs; t += 1 / 15) {
        s.frame(1 / 15);
        high = Math.max(high, ...arms.map((o) => -o.rotation.x));
      }
      return high;
    };
    s.setFocus('head');
    run(2);
    const calm = lifted(8);
    s.setFocus('whole');
    s.nudge(2.6);
    expect(lifted(4.8)).toBeLessThan(calm + 0.1);
    const away = towardYou();
    expect(lifted(2)).toBeGreaterThan(calm + 0.1);
    // He turned to you for it.
    expect(towardYou()).toBeGreaterThan(away + 0.5);
  });

  it('looks from above when you pull down, from below when you push up, never from under the sand', () => {
    const high = () => s.camera.position.y - MARS_GROUND;
    const far = () => s.camera.position.distanceTo(new THREE.Vector3(0, MARS_GROUND + 1, 0));
    const [level, away] = [high(), far()];
    s.hold();
    s.drag(0, 120);
    run(0.02);
    expect(high()).toBeGreaterThan(level + 1.5);
    expect(far()).toBeCloseTo(away, 1);
    s.drag(0, 5000);
    run(0.02);
    // Not quite over its head: from there the picture would turn upside down.
    expect(Math.hypot(s.camera.position.x, s.camera.position.z)).toBeGreaterThan(0.5);
    s.drag(0, -9000);
    run(0.02);
    expect(high()).toBeLessThan(level);
    expect(high()).toBeGreaterThan(0.1);
    // Another part is shown from where it is seen best.
    s.release();
    s.setFocus('head');
    run(3);
    expect(s.camera.position.y).toBeLessThan(MARS_GROUND + 1.66);
    expect(s.camera.position.y).toBeGreaterThan(MARS_GROUND + 1.2);
  });

  it('hangs your ship over the robot, both of them in the picture, and takes it away again', async () => {
    s.resize(400, 800, { bottom: 300, top: 60 });
    s.setFocus('whole');
    await s.setShip({ ...DEFAULT_SPACE_DESIGN, ship: 'talon' });
    run(3);
    const ship = s.scene.getObjectByName('your ship') as THREE.Object3D;
    const at = ship.getWorldPosition(new THREE.Vector3());
    expect(at.y).toBeGreaterThan(MARS_GROUND + 2.2);
    const [x, y] = onPicture(at.x, at.y, at.z, 400, 800);
    expect(x).toBeGreaterThan(120);
    expect(x).toBeLessThan(280);
    expect(y).toBeGreaterThan(60);
    const [, foot] = onPicture(0, MARS_GROUND + 0.05, 0, 400, 800);
    expect(foot).toBeLessThan(500);
    expect(foot).toBeGreaterThan(y);
    // Asked for one after the other, only the last one hangs there.
    void s.setShip({ ...DEFAULT_SPACE_DESIGN, ship: 'dart' });
    await s.setShip(null);
    expect(s.scene.getObjectByName('your ship')).toBeUndefined();
  });
});
