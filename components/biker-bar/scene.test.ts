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
vi.mock('@/components/jazz/skins', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/components/jazz/skins')>()),
  roomLight: () => room.light,
}));
// It builds the whole room: many seconds on a busy CI machine.
vi.setConfig({ testTimeout: 60_000 });

import * as THREE from 'three';
import { closedAt, HULL, hullAt, SIZE, SPOTS } from '@/lib/art/biker-bar';
import { RECORDS } from '@/lib/art/juke-box';
import { BikerBarScene, type BikerBarStatus } from './scene';

let s: BikerBarScene;
const told: BikerBarStatus[] = [];
const near: number[] = [];
const run = (secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};
const inside = (p: THREE.Vector3) => {
  const [x, y, z] = [p.x / SIZE, p.y / SIZE, p.z / SIZE];
  return z > HULL.from && z < HULL.to && y > 0 && y < hullAt(x);
};

describe('the scene in the bikers’ bar', () => {
  beforeAll(async () => {
    room.light = new THREE.Texture();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const canvas = document.createElement('canvas');
    canvas.width = 390;
    canvas.height = 844;
    s = new BikerBarScene(canvas, { autoplay: false });
    s.onStatus = (x) => told.push(x);
    s.onNear = (x) => near.push(x);
    s.finish();
    s.frame(1 / 30);
    await Promise.resolve();
    await Promise.resolve();
    run(0.1);
  }, 120_000);
  afterAll(() => {
    s.dispose();
    vi.unstubAllGlobals();
  });

  it('is light enough for a phone, and wears the light of its own room', () => {
    expect(told).toEqual([{ sitting: false, hole: false, juke: false }]);
    let n = 0;
    let pieces = 0;
    let sky = 0;
    s.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = o.geometry as THREE.BufferGeometry;
      pieces++;
      n += (g.index?.count ?? g.attributes.position.count) / 3;
      for (const m of [o.material].flat() as THREE.MeshStandardMaterial[])
        if (m.envMap && m.envMap !== room.light) sky++;
    });
    expect(n).toBeLessThan(1_200_000);
    expect(pieces).toBeLessThan(400);
    expect(sky).toBe(0);
  });

  it('keeps you and the camera in the hull, whichever way you walk and look', () => {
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

  it('tells when you stand before the jukebox, and hears it louder there', () => {
    s.walker.pos = [2 * SIZE, 7 * SIZE];
    run(0.1);
    const far = near.at(-1) as number;
    s.walker.pos = [(SPOTS.juke[0] + 1.3) * SIZE, (SPOTS.juke[2] + 0.8) * SIZE];
    run(0.1);
    expect(told.at(-1)).toEqual({ sitting: false, hole: false, juke: true });
    expect(near.at(-1)).toBeGreaterThan(far + 0.4);
  });

  it('puts on the next record from its beginning, and goes round in its own time', () => {
    s.heard = () => 30;
    run(0.1);
    expect(s.tuneAt()).toBe(30);
    s.heard = () => null;
    s.play(2);
    expect(s.tuneAt()).toBe(0);
    run(RECORDS[2].loop + 1);
    expect(s.tuneAt()).toBeLessThan(3);
    s.play();
    expect(s.tuneAt()).toBe(0);
  });

  it('shows the room while you sit, and lets you out at the hole', () => {
    s.listen();
    expect(told.at(-1)).toEqual({ sitting: true, hole: false, juke: false });
    for (let i = 0; i < 60; i++) {
      run(1);
      expect(inside(s.camera.position)).toBe(true);
    }
    s.listen(false);
    s.walker.pos = [-4.4 * SIZE, 4.5 * SIZE];
    run(0.1);
    expect(told.at(-1)).toEqual({ sitting: false, hole: true, juke: false });
  });
});
