import type * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing, the real scene graph and rules underneath.
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    toneMapping = 0;
    toneMappingExposure = 1;
    domElement = document.createElement('canvas');
    setPixelRatio() {}
    setSize() {}
    forceContextLoss() {}
    render() {}
    dispose() {}
  }
  class FakePmrem {
    fromScene() {
      return { texture: new three.Texture() };
    }
    dispose() {}
  }
  return { ...three, WebGLRenderer: FakeRenderer, PMREMGenerator: FakePmrem };
});

import {
  archAt,
  DALI_ARCH,
  HANGAR,
  LAUNCH_TIME,
  LAUNCH_TUNNEL,
  padAt,
  STAIR,
  stairAt,
  TEMPLE,
  YOUR_SHIP,
} from '@/lib/art/mothership';
import { PIRATES } from '@/lib/art/pirates';
import { DEFAULT_SHIP_LOOK } from '@/lib/art/space-paint';
import { corridor, footShadow, MothershipScene, type MothershipStatus } from './scene';

// Under coverage on a slow CI machine a build here takes most of the usual 15 seconds.
vi.setConfig({ testTimeout: 60_000 });

function make(side: 'rebels' | 'pirates' = 'rebels') {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 800;
  const scene = new MothershipScene(canvas, { side, autoplay: false });
  const statuses: MothershipStatus[] = [];
  scene.onStatus = (s) => statuses.push(s);
  return { scene, statuses };
}

const run = (s: MothershipScene, secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};

describe('the mothership scene', () => {
  it('starts you in the Rebel hangar and reports the room', () => {
    const { scene, statuses } = make();
    run(scene, 0.3);
    expect(statuses.at(-1)?.room).toBe('hangar');
    expect(statuses.at(-1)?.launching).toBe(false);
    scene.dispose();
  });

  it('keeps the camera above the steps all the way down to the temple', () => {
    const { scene } = make();
    const { you } = scene.ship;
    scene.ship.sealOpen = true;
    you.pos = [0, STAIR.z0 + 2];
    you.yaw = Math.PI;
    scene.pad = { x: 0, y: 1, run: false };
    run(scene, 2);
    for (let t = 0; t < 7; t += 1 / 30) {
      scene.frame(1 / 30);
      const { y, z } = scene.camera.position;
      expect(y).toBeGreaterThan(stairAt(z) + 1);
    }
    expect(you.y).toBeCloseTo(TEMPLE.y);
    scene.dispose();
  });

  it("hangs Dalí's door open in the temple, and stands still while you are through it", () => {
    const { scene, statuses } = make();
    const { pos } = archAt(DALI_ARCH, 6);
    Object.assign(scene.ship.you, { pos, y: TEMPLE.y });
    scene.ship.sealOpen = true;
    run(scene, 0.2);
    expect(statuses.at(-1)?.action).toBe('Step through the golden door');
    scene.act();
    expect(statuses.at(-1)?.events).toContainEqual({ type: 'door' });
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(7);
    const stop = vi.spyOn(window, 'cancelAnimationFrame');
    scene.start();
    scene.resume();
    expect(raf).toHaveBeenCalledTimes(1);
    scene.pause();
    expect(stop).toHaveBeenCalledWith(7);
    scene.resume();
    expect(raf).toHaveBeenCalledTimes(2);
    raf.mockRestore();
    stop.mockRestore();
    scene.dispose();
  });

  it('changes the ship on the pod, round the whole line', () => {
    const { scene } = make();
    expect(scene.kind).toBe('manta');
    expect(scene.stepShip(1)).toBe('dart');
    expect(scene.stepShip(-1)).toBe('manta');
    expect(scene.stepShip(-1)).toBe('saucer');
    scene.dispose();
  });

  it('offers the pod by your ship and launches it', () => {
    const { scene, statuses } = make();
    scene.ship.you.pos = [YOUR_SHIP[0] - 10, YOUR_SHIP[1]];
    run(scene, 0.2);
    expect(statuses.at(-1)?.atPod).toBe(true);
    expect(statuses.at(-1)?.action).toBe('Board your ship');
    expect(scene.act()).toBe(true);
    run(scene, LAUNCH_TIME + 0.2);
    expect(statuses.some((s) => s.events.some((e) => e.type === 'launched'))).toBe(true);
    scene.dispose();
  });

  it('leaves the seat of your open ship empty until you launch', () => {
    const { scene } = make();
    scene.setLook({ ...DEFAULT_SHIP_LOOK, glass: 'open' });
    run(scene, 0.1);
    const root = (scene as unknown as { scene: THREE.Scene }).scene;
    const driver = root.getObjectByName('driver');
    expect(driver?.visible).toBe(false);
    scene.ship.you.pos = [YOUR_SHIP[0] - 10, YOUR_SHIP[1]];
    expect(scene.act()).toBe(true);
    run(scene, 0.2);
    expect(driver?.visible).toBe(true);
    scene.dispose();
  });

  it('follows your ship out through the gate and stays out there, never back on the pod', () => {
    const { scene, statuses } = make();
    scene.ship.you.pos = [YOUR_SHIP[0] - 10, YOUR_SHIP[1]];
    scene.act();
    const narrow = scene.camera.fov;
    let last = scene.camera.position.z;
    run(scene, 3);
    for (let i = 0; i < (LAUNCH_TIME - 3) * 30; i++) {
      scene.frame(1 / 30);
      expect(scene.camera.position.z).toBeGreaterThan(last - 1);
      last = scene.camera.position.z;
    }
    run(scene, 1);
    expect(scene.camera.position.z).toBeGreaterThan(HANGAR.z1 + LAUNCH_TUNNEL.long / 2);
    expect(Math.abs(scene.camera.position.x)).toBeLessThan(LAUNCH_TUNNEL.half / 2);
    expect(scene.camera.fov).toBeGreaterThan(narrow + 10);
    expect(statuses.at(-1)?.launching).toBe(true);
    scene.dispose();
  });

  it('cuts to your ship when you board at the gate, so the camera never flies back up the hall', () => {
    const { scene } = make();
    scene.ship.you.pos = [0, HANGAR.z1 + 6];
    run(scene, 1.5);
    expect(scene.act()).toBe(true);
    scene.frame(1 / 30);
    expect(scene.camera.position.z).toBeLessThan(YOUR_SHIP[1]);
    scene.dispose();
  });

  it('stands the walkers and the crew on the steps, not in them', () => {
    const { scene } = make();
    run(scene, 0.5);
    type Crew = { a: number; v: { group: import('three').Object3D } };
    const crew = (scene as unknown as { robots: Crew[] }).robots.filter((r) => r.a >= 0);
    expect(crew.length).toBeGreaterThan(1);
    for (const { v } of crew) expect(v.group.position.y).toBeGreaterThan(1);
    const walkers = scene.scene.children.filter((c) => c.userData.kind);
    expect(walkers.length).toBeGreaterThan(2);
    for (const { position: p } of walkers)
      if (p.z > HANGAR.z0 && p.z < HANGAR.z1) expect(p.y).toBeCloseTo(padAt([p.x, p.z]), 1);
    scene.dispose();
  });

  it('walks you with the pad and follows with the camera', () => {
    const { scene } = make();
    const z = scene.ship.you.pos[1];
    const camZ = scene.camera.position.z;
    scene.pad = { x: 0, y: 1, run: false };
    run(scene, 1);
    expect(scene.ship.you.pos[1]).toBeGreaterThan(z);
    expect(scene.camera.position.z).toBeGreaterThan(camZ);
    scene.resize(800, 400);
    expect(scene.camera.fov).toBeLessThan(74);
    scene.dispose();
  });

  // One visit for all three, on a phone: sewing six pirates is most of the work.
  describe('on the pirates’ side', () => {
    let visit: ReturnType<typeof make>;
    beforeAll(() => {
      vi.stubGlobal('matchMedia', () => ({ matches: true }));
      visit = make('pirates');
      vi.unstubAllGlobals();
    });
    afterAll(() => visit.scene.dispose());

    it('brings the pirates in one a frame', () => {
      const { scene } = visit;
      const crew = () => scene.scene.children.filter((c) => c.userData.pirate);
      expect(crew().map((c) => c.userData.pirate)).toEqual(['hask']);
      scene.frame(1 / 30);
      expect(crew()).toHaveLength(2);
      run(scene, 0.5);
      expect(crew()).toHaveLength(PIRATES.length);
    });

    it('has them turn to you when you come near, and talk', () => {
      const { scene, statuses } = visit;
      const hask = PIRATES[0];
      scene.ship.you.pos = [hask.at[0] + 2, hask.at[1] - 2];
      run(scene, 0.4);
      expect(statuses.at(-1)?.action).toBe('Talk to Captain Hask');
      scene.act();
      expect(statuses.at(-1)?.events).toContainEqual({
        type: 'say',
        text: `Captain Hask: ${hask.says}`,
      });
    });

    it('lights the ball room up', () => {
      const { scene, statuses } = visit;
      scene.ship.you.pos = [0, -32];
      run(scene, 0.2);
      expect(statuses.at(-1)?.room).toBe('ballroom');
      scene.act();
      run(scene, 1);
      expect(scene.ship.lights).toBe(1);
    });

    it('has no gun or crabs', () => {
      const { scene } = visit;
      run(scene, 10);
      expect(scene.status().crabs).toBe(0);
    });
  });

  it('drops the first crabs in, shoots them, and reuses their models', () => {
    const { scene, statuses } = make();
    const heard: string[] = [];
    scene.onCrabs = (es) => heard.push(...es.map((e) => e.type));
    run(scene, 7.5);
    expect(statuses.at(-1)?.armed).toBe(true);
    expect(statuses.at(-1)?.crabs).toBe(3);
    scene.fire = true;
    run(scene, 12);
    expect(heard).toEqual(expect.arrayContaining(['wave', 'land', 'shot', 'hit', 'pop', 'clear']));
    expect(statuses.at(-1)?.crabs).toBe(0);
    const said = statuses.flatMap((s) => s.events.map((e) => (e.type === 'say' ? e.text : '')));
    expect(said).toContain('Hangar clear.');
    scene.dispose();
  });

  it('changes gun, and lets go of the trigger outside the hangar', () => {
    const { scene } = make();
    expect(scene.swapGun()).toBe('machine');
    scene.fire = true;
    scene.ship.you.pos = [0, -48];
    run(scene, 0.1);
    expect(scene.fire).toBe(false);
    expect(scene.status().armed).toBe(false);
    scene.dispose();
  });

  it('changes who you are on the spot, the gun still in your hand', () => {
    const { scene } = make();
    run(scene, 0.2);
    const people = () => scene.scene.children.map((c) => c.userData.kind).filter(Boolean);
    const guns = () => {
      const you = scene.scene.children.find((c) => c.userData.kind === 'detective');
      let n = 0;
      you?.traverse((o) => {
        if (o.name === 'your guns') n += o.children.length;
      });
      return n;
    };
    expect(people()).toContain('lanternBall');
    scene.setWho('detective');
    expect(people()).toContain('detective');
    expect(people()).not.toContain('lanternBall');
    expect(guns()).toBe(2);
    scene.setWho('detective');
    expect(people().filter((k) => k === 'detective')).toHaveLength(1);
    run(scene, 0.2);
    scene.dispose();
  });

  it('gives the yellow robot his small ones, and the others the ray guns', () => {
    const { scene } = make();
    run(scene, 0.2);
    const held = () => {
      const all: string[] = [];
      scene.scene.traverse((o) => {
        if (o.name === 'your guns') all.push(...o.children.map((c) => c.name));
      });
      return all;
    };
    expect(held()).toEqual(['gun-ray', 'gun-machine']);
    scene.setWho('yellow');
    expect(held()).toEqual(['pocket-ray', 'pocket-ray-quick']);
    run(scene, 0.2);
    scene.setWho('lantern');
    expect(held()).toEqual(['gun-ray', 'gun-machine']);
    scene.dispose();
  });

  it('puts a cape on him on the spot, and it stays when nothing changes', () => {
    // The lighter robot of a phone: he is built anew for every cape.
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { scene } = make();
    vi.unstubAllGlobals();
    run(scene, 0.1);
    scene.setWho('yellow');
    const cape = () => scene.scene.getObjectByName('cape');
    expect(cape()).toBeUndefined();
    scene.setCape('torncape');
    run(scene, 0.2);
    const worn = cape();
    expect(worn).toBeDefined();
    scene.setCape('torncape');
    expect(cape()).toBe(worn);
    scene.setCape('none');
    expect(cape()).toBeUndefined();
    scene.dispose();
  });

  it('builds a corridor between two points', () => {
    const g = corridor(8, 0, -20);
    expect(g.children.length).toBeGreaterThan(4);
  });
});

it('darkens the floor under somebody, and fades out at the rim', () => {
  const shade = footShadow(2).geometry.attributes.color;
  expect(shade.getW(0)).toBeGreaterThan(0.5);
  for (let i = 1; i < shade.count; i++) expect(shade.getW(i)).toBe(0);
});
