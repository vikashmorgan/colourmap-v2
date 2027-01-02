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
import { Jam, ORB } from '@/lib/art/alien-jam';
import { BAND, COMES_IN, chordAt, closedAt, SIZE, STANDS, TOUCH } from '@/lib/art/music-room';
import { BAND as PLAYERS, posePlaying } from './players';
import { MusicScene, type RoomStatus } from './scene';

let s: MusicScene;
const told: RoomStatus[] = [];
const run = (secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};
/** Where a place of the room is in the picture. */
const seen = (x: number, y: number, z: number) => {
  s.camera.updateMatrixWorld();
  const p = new THREE.Vector3(x, y, z).multiplyScalar(SIZE).project(s.camera);
  return { x: p.x, y: p.y };
};
const inner = () =>
  s as unknown as {
    pool: {
      uPull: { value: THREE.Vector4[] };
      uYou: { value: THREE.Vector4 };
      uStep: { value: THREE.Vector3[] };
    };
    players: { group: THREE.Group }[];
  };

describe('the scene in the music room', () => {
  beforeAll(async () => {
    room.light = new THREE.Texture();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    s = new MusicScene(canvas, { autoplay: false, seed: 3 });
    s.onStatus = (x) => told.push(x);
    s.resize(1280, 720);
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
    // Everything is drawn twice, once in the mirror of the pool; on foot the mirror leaves out the seven.
    const drawn = () => {
      let n = 0;
      s.scene.traverseVisible((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const g = o.geometry as THREE.BufferGeometry;
        const all = (g.index?.count ?? g.attributes.position.count) / 3;
        n += o.layers.isEnabled(0) ? all * 2 : all;
      });
      return n;
    };
    expect(s.now().where).toBe('sand');
    expect(drawn()).toBeLessThan(600_000);
    s.go('seat');
    run(0.1);
    expect(drawn()).toBeLessThan(900_000);
    s.go('walk');
    run(0.1);
    expect(drawn()).toBeLessThan(800_000);
    Object.assign(s.walker, { pos: [COMES_IN.x, COMES_IN.z] });
    run(0.1);
  });

  it('begins on the sand, and lets you walk through the door into the middle', () => {
    expect(s.now()).toEqual({ mode: 'walk', played: false, where: 'sand' });
    run(2);
    s.pad = { x: 0, y: 1, run: false };
    const way = new Set<string>();
    for (let i = 0; i < 300 && s.now().where !== 'middle'; i++) {
      run(0.06);
      way.add(s.now().where);
    }
    s.pad = { x: 0, y: 0, run: false };
    expect([...way]).toEqual(['sand', 'hall', 'pool', 'middle']);
    const { uYou, uStep } = inner().pool;
    expect(uYou.value.w).toBeGreaterThan(0.9);
    expect(uStep.value.some((p) => p.z > 0.1)).toBe(true);
    // Standing on a tile you hear its chord.
    const r = (BAND.from + BAND.to) / 2;
    Object.assign(s.walker, { pos: [r * SIZE, 0.4 * SIZE], speed: 0 });
    run(0.8);
    expect(s.jam.nr).toBe(chordAt(r, 0.4));
  });

  it('seats you before all seven, and plays by itself', () => {
    s.go('seat');
    expect(s.now()).toMatchObject({ mode: 'seat', played: false });
    expect(inner().players).toHaveLength(ORB);
    const news: string[] = [];
    s.onPlay = (n) => news.push(...n.map((x) => x.kind));
    run(12);
    expect(news).toContain('on');
    expect(news).toContain('heart');
    s.onPlay = () => {};
  });

  it('lets a finger play each of them, higher further up', () => {
    for (const who of [1, 2, 3, 4, ORB]) {
      const at = seen(...TOUCH[who].at);
      expect(s.who(at)).toBe(who);
      expect(s.press(1, at)).toBe(true);
      const low = s.jam.playing[who].midi;
      s.drag(1, { x: at.x + 0.3, y: at.y + 0.3 });
      expect(s.jam.playing[who].midi).toBeGreaterThan(low);
      s.release(1);
      expect(s.jam.playing[who].on).toBe(false);
    }
    expect(s.now().played).toBe(true);
    s.drag(9, { x: 0, y: 0 });
    s.release(9);
  });

  it('draws the liquid up under a finger on the floor, and stays on the chord it rests on', () => {
    const r = (BAND.from + BAND.to) / 2;
    const at = seen(r, 0, 0.6);
    expect(s.press(2, at)).toBe(true);
    run(0.6);
    const pull = inner().pool.uPull.value[0];
    expect(pull.x).toBeCloseTo(r, 0);
    expect(pull.z).toBeGreaterThan(0.5);
    expect(s.jam.nr).toBe(chordAt(r, 0.6));
    s.release(2);
    run(4);
    expect(pull.z).toBeLessThan(0.05);
    expect(s.press(3, { x: 0, y: 0.98 })).toBe(false);
  });

  it('plays by key too', () => {
    const nr = s.jam.nr;
    s.step(1);
    expect(s.jam.nr).toBe((nr + 1) % 8);
    s.key(5, true);
    expect(s.jam.playing[5].on).toBe(true);
    s.key(5, false);
    expect(s.jam.playing[5].on).toBe(false);
  });

  it('shows the film, where nobody is touched', () => {
    s.go('film');
    run(0.2);
    expect(s.now().mode).toBe('film');
    expect(s.press(1, { x: 0, y: 0 })).toBe(false);
    const from = s.camera.position.clone();
    run(13);
    expect(s.camera.position.distanceTo(from)).toBeGreaterThan(3);
  });

  it('gets you up inside the hall, and sits you down again', () => {
    s.go('walk');
    expect(s.now()).toMatchObject({ mode: 'walk', where: 'hall' });
    s.pad = { x: 0, y: 1, run: false };
    run(2);
    s.pad = { x: 0, y: 0, run: false };
    expect(closedAt(...s.walker.pos)).toBe(false);
    expect(s.now().where).toBe('pool');
    s.go('seat');
    expect(s.now().mode).toBe('seat');
    s.go('seat');
    expect(told.map((t) => t.mode)).toEqual(expect.arrayContaining(['seat', 'film', 'walk']));
  });

  it('sits higher on a phone held upright, with the wheel in the picture', () => {
    const wide = s.camera.position.y;
    s.resize(390, 844);
    run(0.1);
    expect(s.camera.position.y).toBeGreaterThan(wide);
    for (const [x, z] of [
      [0, 5.5],
      [0, -5.5],
      [-3, -4],
      [3, -4],
    ]) {
      const p = seen(x, 0, z);
      expect(Math.max(Math.abs(p.x), Math.abs(p.y))).toBeLessThan(1);
    }
  });
});

describe('the seven', () => {
  it('are pairs in the same clothes, and nobody twice', () => {
    expect(PLAYERS).toHaveLength(STANDS.length);
    expect(new Set(PLAYERS.map((p) => p.who)).size).toBe(PLAYERS.length);
    for (const [a, b] of [
      [1, 2],
      [3, 4],
      [5, 6],
    ])
      expect(PLAYERS[a].coat).toBe(PLAYERS[b].coat);
  });
  it('move their hands with what they play', () => {
    const at = (kind: Parameters<typeof posePlaying>[0], level: number, hit: number) =>
      posePlaying(kind, 0, { level, hit, high: 0.8, hand: 1 }, 1).hands.map((h) => h.at.y);
    // The singers' arms rise, the drummers strike down.
    expect(at('voice', 1, 0)[0]).toBeGreaterThan(at('voice', 0, 0)[0] + 0.3);
    expect(at('water', 1, 1)[0]).toBeLessThan(at('water', 0, 0)[0] - 0.2);
    expect(at('giant', 1, 1)).toHaveLength(2);
    expect(at('melt', 1, 1)).toHaveLength(2);
    expect(new Jam(1).playing).toHaveLength(STANDS.length + 1);
  });
});
