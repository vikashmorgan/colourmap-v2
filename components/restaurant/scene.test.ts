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
import {
  BITE,
  BITES,
  COMES_IN,
  closedAt,
  DOOR,
  FORKED,
  HALL,
  HIS,
  NICHE,
  SEAT,
  SIZE,
} from '@/lib/art/mafia-restaurant';
import { RestaurantScene, type RestaurantStatus } from './scene';

let s: RestaurantScene;
const told: RestaurantStatus[] = [];
const near: number[] = [];
let before = { asked: 0, drawn: 0 };
const run = (secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};
const drawn = () => vi.mocked(s.renderer.render).mock.calls.length;
const inside = (p: THREE.Vector3) => {
  const [x, y, z] = [p.x / SIZE, p.y / SIZE, p.z / SIZE];
  return (
    Math.abs(x) < HALL.half && z > HALL.from - NICHE.deep && z < HALL.to && y > 0 && y < HALL.high
  );
};

describe('the scene in the restaurant', () => {
  beforeAll(async () => {
    room.light = new THREE.Texture();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const canvas = document.createElement('canvas');
    canvas.width = 390;
    canvas.height = 844;
    s = new RestaurantScene(canvas, { autoplay: false });
    s.print.draw = vi.fn();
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

  it('comes in with the colours of the street, which then go', () => {
    expect(before).toEqual({ asked: 1, drawn: 0 });
    expect(s.print.strength).toBe(0);
    run(0.1);
    expect(drawn()).toBeGreaterThan(0);
    expect(told).toEqual([{ sitting: false, door: false, left: BITES }]);
    expect(s.print.strength).toBeLessThan(0.2);
    run(3);
    expect(s.print.strength).toBe(1);
  });

  it('is light enough for a phone', () => {
    let n = 0;
    let pieces = 0;
    s.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = o.geometry as THREE.BufferGeometry;
      pieces++;
      n += (g.index?.count ?? g.attributes.position.count) / 3;
    });
    expect(n).toBeLessThan(1_400_000);
    expect(pieces).toBeLessThan(200);
    expect(s.renderer.shadowMap.autoUpdate).toBe(false);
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

  it('comes from the first wide look to your shoulder', () => {
    run(6);
    const { x, z } = s.camera.position;
    expect(Math.hypot(x - COMES_IN.x, z - COMES_IN.z)).toBeLessThan(6);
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

  it('hears the kitchen better the nearer you are', () => {
    s.walker.pos = [COMES_IN.x, COMES_IN.z];
    run(0.1);
    const door = near.at(-1) as number;
    s.walker.pos = [2.6 * SIZE, -5 * SIZE];
    run(0.1);
    expect(near.at(-1)).toBeGreaterThan(door + 0.4);
    s.walker.pos = [COMES_IN.x, COMES_IN.z];
    run(0.1);
  });

  it('seats you across from the Boss, and holds you there', () => {
    const pos = [...s.walker.pos];
    s.eat();
    expect(told.at(-1)?.left).toBe(BITES);
    s.sit();
    expect(told.at(-1)?.sitting).toBe(true);
    expect(s.roll()).toBe(false);
    s.pad = { x: 0, y: 1, run: true };
    run(0.5);
    expect(s.walker.pos).toEqual(pos);
    expect(s.camera.position.z / SIZE).toBeCloseTo(SEAT.at[2]);
    const way = new THREE.Vector3();
    s.camera.getWorldDirection(way);
    expect(way.z).toBeLessThan(-0.7);
    s.pad = { x: 0, y: 0, run: false };
  });

  it('eats: the plate gets emptier, and between two mouthfuls you look round', () => {
    const seat = s.camera.position.clone();
    s.eat();
    run(FORKED - 0.2);
    expect(told.at(-1)?.left).toBe(BITES - 1);
    expect(s.camera.position.distanceTo(seat)).toBeLessThan(0.01);
    s.eat();
    run(0.5);
    expect(told.at(-1)?.left).toBe(BITES - 1);
    expect(s.camera.position.distanceTo(seat)).toBeGreaterThan(0.5);
    run(BITE.look);
    expect(s.camera.position.distanceTo(seat)).toBeLessThan(0.01);
    for (let i = 1; i < BITES; i++) {
      s.eat();
      run(FORKED + 0.2);
      expect(inside(s.camera.position)).toBe(true);
    }
    expect(told.at(-1)?.left).toBe(0);
    s.eat();
    expect(told.at(-1)?.left).toBe(BITES);
  });

  it('lets you get up where you stood, with your own plate for the next time', () => {
    s.sit(false);
    expect(told.at(-1)).toMatchObject({ sitting: false, left: BITES });
    s.sit(false);
    run(0.1);
    expect(inside(s.camera.position)).toBe(true);
    expect(s.camera.position.z / SIZE).toBeGreaterThan(HIS.z);
  });

  it('offers the street at the door, and lets you roll', () => {
    s.walker.pos = [DOOR.x * SIZE, (HALL.to - 0.8) * SIZE];
    run(0.1);
    expect(told.at(-1)?.door).toBe(true);
    s.walker.pos = [0, 1 * SIZE];
    expect(s.roll()).toBe(true);
    run(1);
    expect(told.at(-1)?.door).toBe(false);
  });

  it('fits the screen again when it turns', () => {
    s.resize(844, 390);
    expect(s.camera.aspect).toBeCloseTo(844 / 390);
    run(0.1);
    expect(s.camera.fov).toBe(54);
  });
});
