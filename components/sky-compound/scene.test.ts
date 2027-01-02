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
import { ROOMS, STARTERS } from '@/lib/art/sky-company';
import { closedAt, DOMES, MUSIC, SIZE } from '@/lib/art/sky-compound';
import { MISSION } from '@/lib/art/sky-models';
import { apart } from './garden';
import { CompoundScene, type CompoundStatus, STAFF } from './scene';

let s: CompoundScene;
const told: CompoundStatus[] = [];
const last = () => told[told.length - 1];
const run = (secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};
/** The plates with letters that you could touch right now, and where each is in the picture. */
const plates = () => {
  const { wall, table } = s as unknown as Record<
    'wall' | 'table',
    { mesh: THREE.Object3D; now: { text: string; at: number[]; seen: number }[] }
  >;
  return [wall, table].flatMap((p) =>
    p.mesh.visible
      ? p.now
          .filter((n) => n.seen > 0.5)
          .map((n) => ({
            text: n.text,
            at: new THREE.Vector3(...n.at).multiplyScalar(SIZE).project(s.camera),
          }))
      : [],
  );
};
const plate = (text: string) => {
  const p = plates().find((n) => n.text === text);
  if (!p) throw new Error(`no plate ${text}`);
  return p.at;
};

describe('the scene in the compound', () => {
  beforeAll(async () => {
    room.light = new THREE.Texture();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const canvas = document.createElement('canvas');
    canvas.width = 390;
    canvas.height = 844;
    s = new CompoundScene(canvas, { autoplay: false });
    s.onStatus = (x) => told.push(x);
    s.resize(390, 844);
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
    s.scene.traverseVisible((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = o.geometry as THREE.BufferGeometry;
      n +=
        ((g.index?.count ?? g.attributes.position.count) / 3) *
        (o instanceof THREE.InstancedMesh ? o.count : 1);
    });
    expect(n).toBeLessThan(1_200_000);
    expect(STAFF).toHaveLength(ROOMS.length * 2);
  });

  it('opens above the whole plan, with every name in the picture', () => {
    expect(last().at).toBe('above');
    const plan = vi.fn();
    s.onPlan = plan;
    run(0.1);
    const at: [number, number][] = plan.mock.lastCall?.[0];
    // The music room is the last.
    expect(at).toHaveLength(ROOMS.length + 1);
    for (const [x, y] of at) {
      expect(Math.abs(x - 0.5)).toBeLessThan(0.5);
      expect(Math.abs(y - 0.5)).toBeLessThan(0.45);
    }
    s.onPlan = () => {};
  });

  it('tells you that you touched the music room, and stays above', () => {
    const music = vi.fn();
    s.onMusic = music;
    s.tap(new THREE.Vector3(MUSIC.x * SIZE, 0, MUSIC.z * SIZE).project(s.camera));
    expect(music).toHaveBeenCalledOnce();
    expect(last().at).toBe('above');
  });

  it('goes down into the room you touch', () => {
    const d = DOMES[2];
    const p = new THREE.Vector3(d.x * SIZE, 0, d.z * SIZE).project(s.camera);
    s.tap(p);
    run(2);
    expect(last()).toMatchObject({ at: 2, view: 'table', way: 0, picked: null });
    expect(plates().some((n) => n.text === 'Timeleft')).toBe(true);
  });

  it('lets you take a part of the model', () => {
    s.tap(plate('Pie'));
    expect(last().picked).toBe('Pie');
    run(0.1);
    expect(s.says).toContain('groups of six');
    s.turnTo(2);
    expect(last()).toMatchObject({ way: 2, picked: null });
    s.step(1, 3);
    expect(last().way).toBe(0);
  });

  it('has the wall one part at a time, and brings you the card you touch', () => {
    s.show('wall');
    run(1.5);
    const title = 'Timeleft: dinner with strangers';
    s.tap(plate(title));
    expect(last().picked).toBe('competition-0');
    run(1.5);
    expect(Math.abs(plate(title).x)).toBeLessThan(0.1);
    s.tap({ x: 0.9, y: 0.9 });
    expect(last().picked).toBeNull();
    s.face(1);
    run(1.5);
    expect(last().zone).toBe(1);
    expect(Math.abs(plate('Stay after the first evening').x)).toBeLessThan(0.1);
  });

  it('scrolls a long part, and comes to rest on a whole one', () => {
    s.face(0);
    run(1.5);
    expect(plates().some((n) => n.text.startsWith('Pie'))).toBe(false);
    for (let i = 0; i < 20; i++) s.push(0, -60);
    run(1.5);
    expect(plates().some((n) => n.text.startsWith('Pie'))).toBe(true);
    s.push(-500, 0);
    s.rest();
    expect(Number.isInteger(last().zone)).toBe(true);
  });

  it('brings a step of the evening forward by touch', () => {
    s.go(4);
    run(2);
    s.tap(plate('Wish'));
    expect(last()).toMatchObject({ at: 4, way: 1 });
  });

  it('has the mission in the clean middle of the overview', () => {
    s.go(0);
    run(2);
    expect(Math.abs(plate(MISSION).x)).toBeLessThan(0.05);
    s.show('team');
    run(1);
    expect(plates()).toEqual([]);
  });

  it('turns you round the big dome, by touch and by hand', () => {
    s.go(3);
    run(2);
    const around = () => (s as unknown as { around: number }).around;
    s.turnTo(7);
    run(3);
    expect(apart(around(), 7)).toBeLessThan(0.05);
    s.turnTo(0);
    run(4);
    // In tests the picture is one pixel wide.
    s.push(-1, 0);
    s.rest();
    expect(last()).toMatchObject({ at: 3, way: 1 });
    run(3);
    s.tap({ x: 0, y: 0.25 });
    expect(s.garden.group.visible).toBe(true);
    s.show('wall');
    run(0.1);
    expect(s.garden.group.visible).toBe(false);
  });

  it('hangs what you add', () => {
    s.go(3);
    s.show('wall');
    const mine = {
      ...STARTERS[0],
      id: 'mine',
      room: 'design',
      title: 'My own',
      own: true,
    } as const;
    s.hang([mine, ...STARTERS]);
    run(1.5);
    expect(plates().some((n) => n.text === 'My own')).toBe(true);
  });

  it('follows your finger over what floats', () => {
    s.go(1);
    run(2);
    const body = (s as unknown as { things: Record<number, { update: () => void }> }).things[1];
    const update = vi.spyOn(body, 'update');
    s.touch({ x: 0.1, y: 0 });
    run(0.05);
    expect(update.mock.lastCall?.[3 as never]).toHaveLength(3);
    s.touch(null);
    run(0.05);
    expect(update.mock.lastCall?.[3 as never]).toBeNull();
    update.mockRestore();
  });

  it('lets you walk, and not through the walls', () => {
    s.go(null);
    run(1);
    expect(last()).toMatchObject({ at: null, near: 1 });
    for (const [x, y] of [
      [0, 1],
      [0.7, 1],
      [-0.3, -1],
    ]) {
      s.pad = { x, y, run: true };
      for (let i = 0; i < 90; i++) {
        s.frame(1 / 30);
        const { pos } = (s as unknown as { walker: { pos: [number, number] } }).walker;
        expect(closedAt(...pos)).toBe(false);
      }
    }
    s.pad = { x: 0, y: 0, run: false };
  });
});
