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
import { atDoor, PLANS, ROOM_IDS, SIZE } from '@/lib/art/communist-insides';
import { InsideScene, type InsideStatus } from './scene';

describe.each(ROOM_IDS)('walking in the %s', (id) => {
  const plan = PLANS[id];
  const told: InsideStatus[] = [];
  const near: number[] = [];
  let s: InsideScene;
  let before = { asked: 0, drawn: 0 };
  const run = (secs: number) => {
    for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
  };
  const drawn = () => vi.mocked(s.renderer.render).mock.calls.length;
  /** In the room: not behind a wall, over the floor, under the roof. */
  const inside = ({ x, y, z }: THREE.Vector3) =>
    !plan.closed(x, z) && y > plan.ground(x, z) && y <= plan.roof;

  beforeAll(async () => {
    room.light = new THREE.Texture();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    // jsdom has no canvas to paint the mosaics on.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () =>
        new Proxy({} as Record<string, unknown>, {
          get: (o, k: string) => (k in o ? o[k] : () => ({ addColorStop: () => {} })),
          set: (o, k: string, v) => {
            o[k] = v;
            return true;
          },
        }) as never,
    );
    const canvas = document.createElement('canvas');
    canvas.width = 390;
    canvas.height = 844;
    s = new InsideScene(canvas, { room: id, autoplay: false });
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
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('makes every shader before the first picture, and is light enough for a phone', () => {
    expect(before).toEqual({ asked: 1, drawn: 0 });
    run(0.1);
    expect(drawn()).toBeGreaterThan(0);
    expect(told).toEqual([{ looking: false, door: false }]);
    expect(s.renderer.shadowMap.enabled).toBe(false);
    let n = 0;
    let lamps = 0;
    s.scene.traverse((o) => {
      if (o instanceof THREE.Light) lamps++;
      if (!(o instanceof THREE.Mesh)) return;
      const g = o.geometry as THREE.BufferGeometry;
      const many = o instanceof THREE.InstancedMesh ? o.count : 1;
      n += ((g.index?.count ?? g.attributes.position.count) / 3) * many;
    });
    expect(n).toBeLessThan(1_200_000);
    expect(lamps).toBeLessThan(13);
  });

  it('wears the light of its own room', () => {
    expect(s.scene.environment).toBe(room.light);
  });

  it('has a free way from where you come in to its door, and to everybody on the floor', () => {
    const { map } = s;
    const step = 0.4;
    const key = (x: number, z: number) => `${Math.round(x / step)},${Math.round(z / step)}`;
    const seen = new Set<string>();
    const been: [number, number][] = [];
    const next: [number, number][] = [[plan.comesIn.x * SIZE, plan.comesIn.z * SIZE]];
    while (next.length) {
      const [x, z] = next.pop() as [number, number];
      if (seen.has(key(x, z)) || !map.free(x, z)) continue;
      seen.add(key(x, z));
      been.push([x / SIZE, z / SIZE]);
      next.push([x + step, z], [x - step, z], [x, z + step], [x, z - step]);
    }
    expect(been.some(([x, z]) => atDoor(plan, x, z))).toBe(true);
    for (const { position: p } of s.folk?.each ?? [])
      if (p.y < 1.5)
        expect(Math.min(...been.map(([x, z]) => Math.hypot(x - p.x, z - p.z)))).toBeLessThan(2.2);
  });

  it('comes down from the first wide look to your shoulder', () => {
    run(6);
    const { x, z } = s.camera.position;
    expect(Math.hypot(x - plan.comesIn.x, z - plan.comesIn.z)).toBeLessThan(4.5);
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
        const [px, pz] = s.walker.pos;
        expect(plan.closed(px / SIZE, pz / SIZE)).toBe(false);
        expect(inside(s.camera.position)).toBe(true);
      }
    }
    s.pad = { x: 0, y: 0, run: false };
  });

  it('shows its pictures while you look around, and holds you there', () => {
    const pos = [...s.walker.pos];
    s.lookAround();
    expect(told.at(-1)?.looking).toBe(true);
    expect(s.roll()).toBe(false);
    s.pad = { x: 0, y: 1, run: true };
    s.turnHead(100, 0);
    run(3);
    expect(s.walker.pos).toEqual(pos);
    s.lookAround(false);
    s.lookAround(false);
    expect(told.at(-1)?.looking).toBe(false);
  });

  it('offers the way on at its door, and lets you roll', () => {
    s.pad = { x: 0, y: 0, run: false };
    s.walker.pos = [plan.door.x * SIZE, (plan.door.z - 0.5) * SIZE];
    run(0.1);
    expect(told.at(-1)).toEqual({ looking: false, door: true });
    s.walker.pos = [plan.comesIn.x * SIZE, plan.comesIn.z * SIZE];
    expect(s.roll()).toBe(true);
    run(1);
  });

  it('says how near its sound is, and only when that changes', () => {
    expect(near.length).toBeGreaterThan(0);
    for (const [i, x] of near.entries()) expect(x).not.toBe(near[i - 1]);
    if (!plan.radio) expect(near).toEqual([1]);
    else expect(new Set(near).size).toBeGreaterThan(2);
  });

  it('fits the screen again when it turns', () => {
    s.resize(844, 390);
    expect(s.camera.aspect).toBeCloseTo(844 / 390);
    run(0.1);
    expect(s.camera.fov).toBe(56);
  });
});
