import { describe, expect, it, vi } from 'vitest';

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

import { YOUR_SHIP } from '@/lib/art/mothership';
import { corridor, MothershipScene, type MothershipStatus } from './scene';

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
    run(scene, 6);
    expect(statuses.some((s) => s.events.some((e) => e.type === 'launched'))).toBe(true);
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

  it('builds the pirate ball room and lights it up', () => {
    const { scene, statuses } = make('pirates');
    scene.ship.you.pos = [0, -32];
    run(scene, 0.1);
    expect(statuses.at(-1)?.room).toBe('ballroom');
    scene.act();
    run(scene, 1);
    expect(scene.ship.lights).toBe(1);
    scene.dispose();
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
      const you = scene.scene.children.find((c) => c.userData.kind === 'shades');
      let n = 0;
      you?.traverse((o) => {
        if (o.name === 'your guns') n += o.children.length;
      });
      return n;
    };
    expect(people()).toContain('lanternBall');
    scene.setWho('shades');
    expect(people()).toContain('shades');
    expect(people()).not.toContain('lanternBall');
    expect(guns()).toBe(2);
    scene.setWho('shades');
    expect(people().filter((k) => k === 'shades')).toHaveLength(1);
    run(scene, 0.2);
    scene.dispose();
  });

  it('has no gun or crabs on the pirates', () => {
    const { scene } = make('pirates');
    run(scene, 10);
    expect(scene.status().crabs).toBe(0);
    scene.dispose();
  });

  it('builds a corridor between two points', () => {
    const g = corridor(8, 0, -20);
    expect(g.children.length).toBeGreaterThan(4);
  });
});
