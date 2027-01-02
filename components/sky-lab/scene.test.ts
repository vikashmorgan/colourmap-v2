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
import { BENCHES, ROOM, SIZE, STANDS, THEMES } from '@/lib/art/sky-lab';
import { LabScene, type LabStatus } from './scene';

let s: LabScene;
const told: LabStatus[] = [];
const last = () => told[told.length - 1];
const run = (secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};
const ofBench = (i: number) =>
  new THREE.Vector3(STANDS[i].x, 1.95, STANDS[i].z).multiplyScalar(SIZE);

describe('the scene in the Sky Maps lab', () => {
  beforeAll(async () => {
    room.light = new THREE.Texture();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const canvas = document.createElement('canvas');
    canvas.width = 390;
    canvas.height = 844;
    s = new LabScene(canvas, { autoplay: false });
    s.onStatus = (x) => told.push(x);
    s.finish();
    s.frame(1 / 30);
    await Promise.resolve();
    await Promise.resolve();
    run(0.1);
  }, 120_000);
  afterAll(() => {
    s.dispose();
    expect(s.renderer.dispose).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('is light enough for a phone', () => {
    let n = 0;
    let pieces = 0;
    s.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = o.geometry as THREE.BufferGeometry;
      pieces++;
      n +=
        ((g.index?.count ?? g.attributes.position.count) / 3) *
        (o instanceof THREE.InstancedMesh ? o.count : 1);
    });
    expect(n).toBeLessThan(1_200_000);
    expect(pieces).toBeLessThan(200);
  });

  it('starts with every bench at work on the same theme', () => {
    expect(told[0]).toEqual({ at: null, near: null, theme: 1, ways: BENCHES.map((b) => b.first) });
    const before = s.benches.map((b) => b.turn);
    run(3);
    for (const [i, b] of s.benches.entries()) expect(b.turn).toBeGreaterThan(before[i]);
  });

  it('glides to a bench and looks straight at it', () => {
    s.stop(3);
    run(0.1);
    const far = s.camera.position.distanceTo(ofBench(3));
    run(3);
    expect(last().at).toBe(3);
    expect(s.camera.position.distanceTo(ofBench(3))).toBeLessThan(far);
    const { x } = ofBench(3).project(s.camera);
    expect(Math.abs(x)).toBeLessThan(0.05);
  });

  it('warms what you touch, where you touch it', () => {
    const bench = s.benches[3];
    const update = vi.spyOn(bench, 'update');
    s.touch({ x: 0.2, y: 0.1 });
    run(0.05);
    const [x, y, z] = update.mock.lastCall?.[3] ?? [0, 0, 0];
    const at = bench.group.localToWorld(new THREE.Vector3(x, y, z)).project(s.camera);
    expect(at.x).toBeCloseTo(0.2, 1);
    expect(at.y).toBeCloseTo(0.1, 1);
    s.touch(null);
    run(0.05);
    expect(update.mock.lastCall?.[3]).toBeNull();
    update.mockRestore();
  });

  it('turns by your hand alone while you are there', () => {
    const { turn } = s.benches[3];
    run(5);
    expect(s.benches[3].turn).toBe(turn);
    s.push(-90);
    expect(s.benches[3].turn).toBeCloseTo(turn + 1);
    s.step(-1);
    expect(s.benches[3].turn).toBeCloseTo(turn);
  });

  it('shows another idea, and a new theme on all six at once', () => {
    s.setWay(2);
    expect(last().ways[3]).toBe(2);
    s.choose(6);
    expect(last().theme).toBe(6);
    const seen = s.benches.map((b) => vi.spyOn(b, 'update'));
    run(0.05);
    for (const u of seen) {
      expect(u.mock.lastCall?.[2]).toBe(THEMES.findIndex((t) => t.id === 'body'));
      u.mockRestore();
    }
  });

  it('steps back to the floor, and lets you walk on inside the ribs', () => {
    s.leave();
    run(1);
    expect(last().at).toBeNull();
    expect(last().near).toBe(3);
    const was = s.benches[3].turn;
    s.setWay(0);
    s.push(200);
    expect(s.benches[3].turn).toBe(was);
    for (const [x, y] of [
      [0, 1],
      [0.7, 1],
      [-0.3, -1],
    ]) {
      s.pad = { x, y, run: true };
      for (let i = 0; i < 120; i++) {
        s.frame(1 / 30);
        const c = s.camera.position;
        expect(Math.hypot(c.x, c.z)).toBeLessThan(ROOM.r * SIZE);
      }
    }
    s.pad = { x: 0, y: 0, run: false };
  });
});
