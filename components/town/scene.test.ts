import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing, the real scene and rules underneath.
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    toneMapping = 0;
    toneMappingExposure = 1;
    shadowMap = { enabled: false, type: 0, autoUpdate: true, needsUpdate: false };
    domElement = document.createElement('canvas');
    render = vi.fn();
    dispose = vi.fn();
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

// Every test builds a whole town: 8 to 15 seconds on a busy CI machine.
vi.setConfig({ testTimeout: 60_000 });

import * as THREE from 'three';
import type { Helper } from '@/components/small-robots/helper';
import { AIR } from '@/components/space/mars-air';
import {
  fromTown,
  inTown,
  MARKET,
  PIERS,
  PIRATE_SPOTS,
  REBEL_DEEDS,
  REBEL_SPOTS,
  REBEL_TOWN,
  SHIP_HALL,
  type TownSide,
} from '@/lib/art/faction-towns';
import { CHAIR, TELLER } from '@/lib/art/fortune';
import { inPlace, MONKS, PRAYER_PLACES } from '@/lib/art/monks';
import { HEARTH } from '@/lib/art/outpost';
import { BIKER_BAR, ringAt } from '@/lib/art/rebel-plan';
import { DEFAULT_SMALL } from '@/lib/art/small-robots';
import type { TownMap } from '@/lib/art/town-walk';
import { TownScene, type TownStatus } from './scene';

let scene: TownScene;
const made: TownStatus[] = [];
const run = (secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) scene.frame(1 / 30);
};
const seen = () => scene.camera.position.clone();
/** What was so before the town stood. */
let before = { ready: true, drawn: true };

/** Builds the town once for all of its tests: it is far too much to build for each of them. */
function live(side: TownSide) {
  let start: [number, number];
  beforeAll(() => {
    // As on a phone: the pirates come with few hairs.
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 600;
    made.length = 0;
    scene = new TownScene(canvas, { side, autoplay: false, helper: DEFAULT_SMALL });
    scene.onStatus = (s) => made.push(s);
    scene.frame(1 / 60);
    before = {
      ready: scene.status().ready,
      drawn: vi.mocked(scene.renderer.render).mock.calls.length > 0,
    };
    scene.finish();
    start = [...scene.walker.pos];
  }, 120_000);
  // Every test comes in from the sand, at the first look.
  beforeEach(() => {
    Object.assign(scene.walker, { pos: [...start], yaw: Math.PI / 2, speed: 0 });
    scene.pad = { x: 0, y: 0, run: false };
    (scene as unknown as { opened: number }).opened = 0;
    scene.resize(900, 600);
  });
  afterAll(() => {
    scene.dispose();
    vi.unstubAllGlobals();
  });
}

describe('the Rebel town as a place of its own', () => {
  live('rebel');

  it('is built a little at a time, and drawn once it stands', () => {
    expect(before).toEqual({ ready: false, drawn: false });
    scene.frame(1 / 60);
    expect(made.at(-1)).toEqual({ ready: true, part: 'The gate' });
    expect(scene.renderer.render).toHaveBeenCalled();
  });

  it('opens on a far view through a long lens, then comes in to your shoulder', () => {
    scene.frame(1 / 30);
    const [far, lens] = [seen(), scene.camera.fov];
    run(8);
    const near = seen();
    const you = scene.walker.pos;
    expect(scene.camera.fov).toBeGreaterThan(lens * 1.4);
    expect(far.distanceTo(near)).toBeGreaterThan(12);
    expect(you).toEqual(scene.walker.pos);
  });

  it('opens over the dunes, with all of the ship behind the town', () => {
    scene.frame(1 / 30);
    run(1);
    const high = seen().y;
    run(8);
    expect(high - seen().y).toBeGreaterThan(20);
    (scene as unknown as { opened: number }).opened = 0;
    scene.resize(390, 844);
    scene.frame(1 / 30);
    // A tall screen needs a wider look for the same ship.
    expect(scene.camera.fov).toBeGreaterThan(60);
  });

  it('gives you the camera at once when you walk', () => {
    run(0.2);
    scene.pad = { x: 0, y: 1, run: false };
    run(3.6);
    expect(scene.camera.fov).toBeCloseTo(56, 0);
  });

  it('has your small robot run up and walk beside you, on ground that is free', () => {
    const { helper, map } = scene as unknown as { helper: Helper; map: TownMap };
    scene.pad = { x: 0, y: 1, run: false };
    run(4);
    const [x, z] = inTown(REBEL_TOWN, ...scene.walker.pos);
    const at = helper.group.position;
    expect(Math.hypot(at.x - x, at.z - z)).toBeLessThan(5);
    expect(map.free(...fromTown(REBEL_TOWN, at.x, at.z), 0.3)).toBe(true);
  });

  it('keeps the camera under a low roof', () => {
    run(8);
    const free = seen().y;
    const { roofs } = scene as unknown as { roofs: ((x: number, z: number) => number)[] };
    const base = scene.camera.position.y - 1;
    roofs.push(() => 2);
    run(2);
    expect(seen().y).toBeLessThan(free - 1);
    expect(seen().y).toBeGreaterThan(base - 4);
    roofs.pop();
  });

  it('walks you from the dune through the gate into the street', () => {
    const from = scene.walker.pos[0];
    scene.pad = { x: 0, y: 1, run: true };
    run(4.5);
    expect(scene.walker.pos[0]).toBeGreaterThan(from + 40);
    scene.walker.pos = [-50, 0];
    scene.pad = { x: 0, y: 0, run: false };
    run(0.1);
    expect(made.at(-1)?.part).toBe('The street');
  });

  it('puts your own feet on the sand, wherever the town stands on Mars', () => {
    scene.pad = { x: 0, y: 1, run: false };
    run(4);
    const you = scene.scene.children.find((o) => o.userData.kind === 'robot-plain' && o.visible);
    const [x, z] = inTown(REBEL_TOWN, ...scene.walker.pos);
    expect(you?.position.x).toBeCloseTo(x);
    expect(you?.position.z).toBeCloseTo(z);
    // All of him is there, his boots under him, and not left behind in the town's plan.
    you?.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(you as THREE.Object3D);
    expect(Math.abs(box.min.y - (you?.position.y ?? 0))).toBeLessThan(0.25);
    const size = box.getSize(new THREE.Vector3());
    expect(Math.max(size.x, size.z)).toBeLessThan(4);
    scene.pad = { x: 0, y: 0, run: false };
  });

  it('stands you on the plates of the ship, not in them', () => {
    const high = (x: number) =>
      (scene as unknown as { ground(x: number, z: number): number }).ground(x, 2);
    expect(high(140) - high(120)).toBeCloseTo(0.14);
    expect(high(SHIP_HALL.end - 5) - high(120)).toBeCloseTo(0.5);
    // Everybody else too: they are placed in the world, not in the plan.
    const stand = (x: number) =>
      (scene as unknown as { stand(x: number, z: number): number }).stand(
        ...inTown(REBEL_TOWN, x, 2),
      );
    expect(stand(SHIP_HALL.end - 5) - stand(120)).toBeCloseTo(0.5);
  });

  it('looks where you turn your head, and ahead again once you walk on', () => {
    scene.walker.pos = [MARKET.x, MARKET.z];
    run(7);
    const ahead = seen();
    scene.turnHead(-220, 0);
    run(1.5);
    const aside = seen();
    expect(aside.distanceTo(ahead)).toBeGreaterThan(4);
    scene.pad = { x: 0, y: 0.3, run: false };
    run(4);
    const dir = new THREE.Vector3();
    scene.camera.getWorldDirection(dir);
    scene.pad = { x: 0, y: 0, run: false };
    expect(dir.y).toBeLessThan(0.3);
  });

  it('swaps who you are where you stand', () => {
    const same = scene.scene.getObjectById(0);
    scene.setWho('lantern');
    scene.setWho('lantern');
    run(0.1);
    expect(scene.scene.getObjectById(0)).toBe(same);
    expect(scene.walker.pos[0]).toBeLessThan(-150);
  });

  const robots = (): Record<string, THREE.Object3D> => {
    const all: THREE.Object3D[] = [];
    scene.scene.traverse((o) => o.userData.robot && all.push(o));
    return Object.fromEntries(all.map((o) => [o.userData.robot, o]));
  };

  it('has the robots with a name at their places, on free ground, Uncle Jim clear of the duels', () => {
    const { map } = scene;
    if (!map) throw new Error('not built');
    expect(Object.keys(robots())).toEqual(Object.keys(REBEL_SPOTS));
    for (const [who, { x, z, to }] of Object.entries(REBEL_SPOTS)) {
      const way = to ?? [x, z];
      for (let k = 0; k <= 1; k += 0.05)
        expect(map.free(x + (way[0] - x) * k, z + (way[1] - z) * k), who).toBe(true);
      expect(Math.hypot(x - MARKET.x, z - MARKET.z), who).toBeGreaterThan(MARKET.clear);
    }
  });

  it('draws only the robots near you, with their feet on the sand, and they look at you', () => {
    scene.walker.pos = [-150, 0];
    run(0.1);
    expect(robots().uncleJim.visible).toBe(false);
    const { x, z } = REBEL_SPOTS.uncleJim;
    scene.walker.pos = [x - 9, z + 5];
    run(2);
    const { uncleJim: jim } = robots();
    expect(jim.visible).toBe(true);
    expect(Object.values(robots()).filter((o) => o.visible).length).toBeLessThanOrEqual(2);
    // The ground is the town's own, in the world.
    const box = new THREE.Box3();
    jim.traverse((o) => {
      if (o instanceof THREE.Mesh) box.union(new THREE.Box3().setFromObject(o));
    });
    expect(Math.abs(box.min.y - jim.position.y)).toBeLessThan(0.25);
  });

  it('has the Twins at its gate, who stop you, talk, and let you walk on', () => {
    scene.walker.pos = [-150, 0];
    scene.talk();
    expect(scene.status().twins).toBeUndefined();
    scene.walker.pos = [-122, 3];
    run(0.2);
    expect(robots().dusk.visible && robots().dawn.visible).toBe(true);
    expect(scene.status().twins).toMatchObject({ talks: false, line: null });
    expect(scene.mouth()).toBeNull();
    scene.talk();
    const before = [...scene.walker.pos];
    scene.pad = { x: 0, y: 1, run: false };
    run(1);
    // You listen: nobody walks off or rolls in the middle of it.
    expect(scene.walker.pos).toEqual(before);
    expect(scene.roll()).toBe(false);
    expect(scene.status().twins?.line?.who).toBe('Dusk');
    expect(scene.mouth()).not.toBeNull();
    const ask = () => {
      for (let i = 0; i < 20 && !scene.status().twins?.choices.length; i++) scene.goOn();
    };
    ask();
    run(0.1);
    scene.answer('bye');
    for (let i = 0; i < 9 && scene.status().twins?.talks; i++) scene.goOn();
    expect(scene.status().twins?.talks).toBe(false);
    run(1);
    expect(scene.walker.pos[0]).toBeGreaterThan(before[0]);
    scene.pad = { x: 0, y: 0, run: false };
  });

  it('is full of painted robots of its own, busy where the town has something for them', () => {
    const folk = () => {
      const all: THREE.Object3D[] = [];
      scene.scene.traverse((o) => o.userData.folk && all.push(o));
      return all.filter((o) => o.visible);
    };
    run(0.2);
    // From out on the sand they are all small shapes.
    expect(folk()).toEqual([]);
    const [fire] = REBEL_DEEDS;
    scene.walker.pos = [fire.x - 2, 0];
    run(0.3);
    expect(folk().length).toBeGreaterThan(0);
    expect(folk().length).toBeLessThanOrEqual(2);
    // Whoever leans on a mast stands closer to it than you can walk.
    for (const { x, z } of REBEL_DEEDS)
      expect(scene.map?.nearest(x, z, 0.6), `${x} ${z}`).not.toBeNull();
  });

  it('has a fortune teller, who reads your future once you stand before her', () => {
    scene.walker.pos = [...CHAIR];
    run(0.5);
    expect(scene.status()).toMatchObject({
      part: 'The fortune teller',
      teller: { reads: false, says: '' },
    });
    expect(scene.sit()).toBe(true);
    run(5);
    expect(scene.status().teller?.says).not.toBe('');
    // The camera sits across the table from her, through a long lens.
    const at = scene.camera.position.clone();
    const [x, z] = inTown(REBEL_TOWN, TELLER.x, TELLER.z);
    expect(Math.hypot(at.x - x, at.z - z)).toBeLessThan(3);
    expect(scene.camera.fov).toBeLessThan(35);
    // Walking off, you get up.
    scene.pad = { x: 0, y: -1, run: false };
    run(0.2);
    expect(scene.status().teller?.reads ?? false).toBe(false);
  });

  it('has monks at prayer by their candles, whom you can walk up to but not through', () => {
    const monks = () => {
      const all: THREE.Object3D[] = [];
      scene.scene.traverse((o) => o.userData.monk && all.push(o));
      return all;
    };
    expect(monks()).toHaveLength(MONKS.length);
    run(0.1);
    expect(monks().filter((o) => o.visible)).toEqual([]);
    for (const p of PRAYER_PLACES) {
      expect(scene.map?.free(p.x, p.z)).toBe(false);
      const before = inPlace(p, [0, 4]);
      expect(scene.map?.free(...before), `${before}`).toBe(true);
      scene.walker.pos = before;
      run(0.2);
      const near = monks().filter((o) => o.visible);
      expect(near.length).toBeGreaterThan(0);
      expect(near.length).toBeLessThanOrEqual(2);
    }
  });

  it('fits a tall phone with a wider lens', () => {
    run(8);
    scene.resize(360, 640);
    expect(scene.camera.aspect).toBeCloseTo(0.5625);
    expect(scene.camera.fov).toBeCloseTo(70, 0);
  });
});

describe('the Pirate town as a place of its own', () => {
  live('pirate');

  it('has the six pirates with a name at their places, turning to whoever comes near', () => {
    const who = () => {
      const all: THREE.Object3D[] = [];
      scene.scene.traverse((o) => o.userData.pirate && all.push(o));
      return all;
    };
    expect(who().map((o) => o.userData.pirate)).toEqual(Object.keys(PIRATE_SPOTS));
    run(0.2);
    // From out on the sand none of them is drawn.
    expect(who().some((o) => o.visible)).toBe(false);
    scene.walker.pos = [PIRATE_SPOTS.dray.x, PIRATE_SPOTS.dray.z + 6];
    run(1);
    expect(who()[1].visible).toBe(true);
    expect(who()[2].visible).toBe(false);
  });

  it('lets you out on the pier, but never into the lake', () => {
    const map = scene.map;
    if (!map) throw new Error('not built');
    expect(map.free(110, PIERS[0].z)).toBe(true);
    expect(map.free(110, PIERS[0].z - 10)).toBe(false);
    expect(map.ground(110, PIERS[0].z)).toBeGreaterThan(map.ground(40, 14) + 1);
  });

  it('never draws more people in full than a phone can take', () => {
    scene.walker.pos = [-60, 0];
    run(0.2);
    const full = (scene as unknown as { full: { group: THREE.Group }[] }).full;
    expect(full.length).toBeLessThanOrEqual(8);
    expect(full.filter((v) => v.group.visible).length).toBeLessThanOrEqual(2);
  });

  it('leaves clear air and nothing on the graphics card behind', () => {
    expect(AIR.uGloom.value).toBe(1);
    scene.dispose();
    expect(AIR.uGloom.value).toBe(0);
    expect(scene.renderer.dispose).toHaveBeenCalled();
  });
});

describe('coming in from the trail', () => {
  it('shows only blown sand while the town is built, then lets the wind take it', () => {
    // As on a phone: a town is much to build for one test.
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const canvas = document.createElement('canvas');
    scene = new TownScene(canvas, { side: 'rebel', autoplay: false, fromTrail: true });
    const render = vi.mocked(scene.renderer.render);
    scene.frame(1 / 60);
    expect(scene.status().ready).toBe(false);
    expect(render.mock.calls.every(([drawn]) => drawn !== scene.scene)).toBe(true);
    expect(render).toHaveBeenCalled();
    scene.finish();
    render.mockClear();
    scene.frame(1 / 30);
    expect(render.mock.calls[0][0]).toBe(scene.scene);
    expect(render).toHaveBeenCalledTimes(2);
    run(2.4);
    render.mockClear();
    scene.frame(1 / 30);
    expect(render).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
    // It builds a whole town, like live() does, and gets the same time for it.
  }, 120_000);
});

describe('coming out of the bikers’ bar', () => {
  it('puts you down a few steps before it, and does not show the whole town first', () => {
    const canvas = document.createElement('canvas');
    scene = new TownScene(canvas, { side: 'rebel', autoplay: false, fromBar: true });
    const bar = ringAt(BIKER_BAR.rad, BIKER_BAR.deg);
    const { pos } = scene.walker;
    expect(Math.hypot(pos[0] - bar[0], pos[1] - bar[1])).toBeLessThan(10);
    scene.frame(1 / 30);
    const cam = scene.camera.position;
    const at = inTown(REBEL_TOWN, ...pos);
    expect(Math.hypot(cam.x - at[0], cam.z - at[1])).toBeLessThan(12);
  });
});

describe('the hidden outpost as a place of its own', () => {
  live('outpost');

  it('takes you from the dunes through the crack to the camp', () => {
    expect(scene.status().part).toBe('The dunes');
    scene.walker.pos = [HEARTH.x - 8, HEARTH.z];
    expect(scene.status().part).toBe('The camp');
    scene.walker.pos = [-50, 0];
    expect(scene.status().part).toBe('The crack');
    run(0.2);
    expect(AIR.uDusk.value).toBe(1);
  });

  it('keeps the pirates with a name in their own town', () => {
    scene.scene.traverse((o) => expect(o.userData.pirate).toBeUndefined());
  });
});
