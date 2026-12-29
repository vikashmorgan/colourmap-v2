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
const room = vi.hoisted(() => ({ light: null as unknown }));
vi.mock('./skins', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./skins')>()),
  roomLight: () => room.light,
}));
// It builds the whole room: many seconds on a busy CI machine.
vi.setConfig({ testTimeout: 60_000 });

import * as THREE from 'three';
import { TUNE } from '@/lib/art/cellar-band';
import { COMES_IN, closedAt, ROOM, SIZE, STAGE, STAIR, vaultAt } from '@/lib/art/jazz-cellar';
import { CellarScene, type CellarStatus } from './scene';

let s: CellarScene;
const told: CellarStatus[] = [];
const near: number[] = [];
let before = { asked: 0, drawn: 0 };
const run = (secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};
const drawn = () => vi.mocked(s.renderer.render).mock.calls.length;
const inside = (p: THREE.Vector3) => {
  const [x, y, z] = [p.x / SIZE, p.y / SIZE, p.z / SIZE];
  return Math.abs(x) < ROOM.half && z > ROOM.from && z < ROOM.to && y > 0 && y < vaultAt(x);
};

describe('the scene in the jazz cellar', () => {
  beforeAll(async () => {
    room.light = new THREE.Texture();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const canvas = document.createElement('canvas');
    canvas.width = 390;
    canvas.height = 844;
    s = new CellarScene(canvas, { autoplay: false });
    s.onStatus = (x) => told.push(x);
    s.onNear = (x) => near.push(x);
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
    expect(told).toEqual([{ listening: false, stair: false }]);
    expect(s.renderer.shadowMap.enabled).toBe(false);
    let n = 0;
    let pieces = 0;
    s.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = o.geometry as THREE.BufferGeometry;
      pieces++;
      n += (g.index?.count ?? g.attributes.position.count) / 3;
    });
    expect(n).toBeLessThan(1_200_000);
    expect(pieces).toBeLessThan(500);
  });

  it('wears the light of its own room', () => {
    let sky = 0;
    s.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      for (const m of [o.material].flat() as THREE.MeshStandardMaterial[])
        if (m.envMap && m.envMap !== room.light) sky++;
    });
    expect(sky).toBe(0);
    expect(s.scene.environment).toBe(room.light);
  });

  it('comes down from the first wide look to your shoulder', () => {
    const high = s.camera.position.y;
    run(6);
    const { x, y, z } = s.camera.position;
    expect(y).toBeLessThan(high - 1);
    expect(Math.hypot(x - COMES_IN.x, z - COMES_IN.z)).toBeLessThan(7);
    expect(inside(s.camera.position)).toBe(true);
  });

  it('keeps you and the camera in the room, whichever way you walk and look', () => {
    for (const [x, y] of [
      [0, 1],
      [0.6, 1],
      [-0.4, 1],
      [0.2, -1],
    ]) {
      s.pad = { x, y, run: true };
      for (let i = 0; i < 90; i++) {
        if (i % 9 === 0) s.turnHead(60, 20);
        s.frame(1 / 30);
        expect(inside(s.camera.position)).toBe(true);
        expect(closedAt(...s.walker.pos)).toBe(false);
      }
    }
    s.pad = { x: 0, y: 0, run: false };
  });

  it('hears the band louder before the stage', () => {
    s.walker.pos = [0, (ROOM.to - 1) * SIZE];
    run(0.1);
    const back = near.at(-1) as number;
    s.walker.pos = [0, (STAGE.z + STAGE.r + 0.6) * SIZE];
    run(0.1);
    expect(near.at(-1)).toBeGreaterThan(back + 0.4);
  });

  it('shows the band while you listen, and holds you there', () => {
    const pos = [...s.walker.pos];
    s.listen();
    expect(told.at(-1)?.listening).toBe(true);
    expect(s.roll()).toBe(false);
    s.pad = { x: 0, y: 1, run: true };
    s.turnHead(100, 0);
    for (let i = 0; i < 60; i++) {
      run(1);
      expect(inside(s.camera.position)).toBe(true);
    }
    expect(s.walker.pos).toEqual(pos);
    s.listen(false);
    expect(told.at(-1)?.listening).toBe(false);
    s.listen(false);
    expect(told.at(-1)?.listening).toBe(false);
  });

  it('plays with the sound, and in its own time without it', () => {
    s.heard = () => 12.5;
    run(0.1);
    expect(s.tuneAt()).toBe(12.5);
    s.heard = () => null;
    s.frame(1 / 30);
    expect(s.tuneAt()).toBeCloseTo(12.5 + 1 / 30);
    expect(s.tuneAt()).toBeLessThan(TUNE.loop);
  });

  it('offers the way up at the foot of the stair, and lets you roll', () => {
    s.pad = { x: 0, y: 0, run: false };
    s.walker.pos = [STAIR.x * SIZE, (STAIR.z - 1.9) * SIZE];
    run(0.1);
    expect(told.at(-1)).toEqual({ listening: false, stair: true });
    s.walker.pos = [0, 4 * SIZE];
    expect(s.roll()).toBe(true);
    run(1);
    expect(told.at(-1)?.stair).toBe(false);
  });

  it('fits the screen again when it turns', () => {
    s.resize(844, 390);
    expect(s.camera.aspect).toBeCloseTo(844 / 390);
    run(0.1);
    expect(s.camera.fov).toBe(56);
  });
});
