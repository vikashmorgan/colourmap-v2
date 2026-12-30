import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing, the real scene and rules underneath.
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    toneMapping = 0;
    toneMappingExposure = 1;
    setPixelRatio() {}
    setSize() {}
    render() {}
    dispose() {}
    forceContextLoss() {}
    domElement = document.createElement('canvas');
  }
  class FakePmrem {
    fromScene() {
      return { texture: new three.Texture() };
    }
    dispose() {}
  }
  return { ...three, WebGLRenderer: FakeRenderer, PMREMGenerator: FakePmrem };
});

import { AIR } from '@/components/space/mars-air';
import { type BikeEvent, FLOAT, feel, STILL, STOPS } from '@/lib/art/bike-ride';
import { bikeOf } from '@/lib/art/bikes';
import { MARS_DAY } from '@/lib/art/mars-night';
import { BikeScene, type BikeStatus } from './bike-scene';

let s: BikeScene;
const statuses: BikeStatus[] = [];
const events: BikeEvent[] = [];
// The whole north of Mars takes a while to build: once is enough.
beforeAll(() => {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 400;
  s = new BikeScene(canvas, { autoplay: false, bike: 'nomad' });
  s.onStatus = (x) => statuses.push(x);
  s.onEvents = (e) => events.push(...e);
}, 60000);
afterAll(() => s.dispose());

const run = (secs: number, pad = {}) => {
  s.pad = { ...STILL, ...pad };
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};
const it3 = () => new THREE.Vector3(s.bike.pos[0], s.bike.y, s.bike.pos[1]);

describe('the hover bike, drawn', () => {
  it('rides the one you chose, the camera behind it', () => {
    expect(s.bike.feel).toBe(bikeOf('nomad').feel);
    run(2, { y: 1 });
    expect(s.bike.speed).toBeGreaterThan(20);
    const d = s.camera.position.clone().sub(it3());
    expect(d.x * Math.sin(s.bike.yaw) + d.z * Math.cos(s.bike.yaw)).toBeLessThan(-3);
    expect(d.length()).toBeLessThan(14);
    expect(statuses.at(-1)?.speed).toBeGreaterThan(60);
  });

  it('leans right into a right turn', () => {
    run(0.6, { y: 1, x: 1 });
    expect(s.view.group.rotation.z).toBeGreaterThan(0.05);
  });

  it('has your robot lean before the bike does', () => {
    run(2, { y: 1 });
    const pose = vi.spyOn(s.view, 'update');
    // The Nomad is the quickest of them: its rider's lead is a short one.
    run(0.06, { y: 1, x: -1 });
    const now = pose.mock.lastCall?.[0];
    expect(now?.bank).toBeGreaterThan(0.15);
    expect(now?.bank).toBeGreaterThan(now?.roll ?? 1);
    run(1.5, { y: 1, x: -1 });
    expect(pose.mock.lastCall?.[0].roll).toBeGreaterThan(0.4);
    pose.mockRestore();
    run(1, { y: 1 });
  });

  it('boosts and leaps, and tells the page', () => {
    expect(s.fire()).toBe(true);
    expect(statuses.at(-1)).toMatchObject({ burning: true, ready: false });
    run(0.3);
    expect(s.leap()).toBe(true);
    run(3);
    expect(events.map((e) => e.type)).toEqual(expect.arrayContaining(['boost', 'leap', 'touch']));
  });

  it('turns over in the air when you leap again, and comes round upright', () => {
    const { land } = s.world;
    const real = land.floor;
    const at = real(...s.bike.pos);
    land.floor = () => at;
    run(2);
    s.leap();
    run(0.1);
    expect(s.leap()).toBe(true);
    run(0.33);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(s.view.group.quaternion);
    expect(up.y).toBeLessThan(0);
    run(3);
    up.set(0, 1, 0).applyQuaternion(s.view.group.quaternion);
    expect(up.y).toBeGreaterThan(0.95);
    land.floor = real;
  });

  it('lies along a hillside, and the camera drops with you down a slope', () => {
    const { land } = s.world;
    const { pos, y, yaw } = s.bike;
    const real = land.floor;
    const at = real(...pos);
    const tilted = (gx: number, gz: number) => {
      land.floor = (x, z) => at + (x - pos[0]) * gx + (z - pos[1]) * gz;
      Object.assign(s.bike, { pos: [...pos], yaw: 0, heading: 0, speed: 0, air: false });
      s.bike.y = feel(land, pos, 0) + FLOAT;
    };
    // Higher on its left, which is +x when it looks along +z.
    tilted(0.4, 0);
    run(1.5);
    expect(s.view.group.rotation.z).toBeGreaterThan(0.25);
    const looks = () => s.camera.getWorldDirection(new THREE.Vector3()).y;
    tilted(0, 0);
    run(2, { y: 1 });
    const flat = looks();
    tilted(0, -0.35);
    run(2, { y: 1 });
    expect(looks()).toBeLessThan(flat - 0.1);
    land.floor = real;
    Object.assign(s.bike, { pos, y, yaw, heading: yaw, speed: 0 });
    run(1);
  });

  it('puts you on another bike where you are', () => {
    const [old, at] = [s.view, it3()];
    s.mount('speeder');
    run(1 / 30);
    expect(s.bike.feel).toBe(bikeOf('speeder').feel);
    expect(old.group.parent).toBeNull();
    expect(s.view.group.parent).toBe(s.scene);
    expect(it3().distanceTo(at)).toBeLessThan(3);
  });

  it('shows the way to a town, and its door when you are there', () => {
    run(0.5);
    expect(statuses.at(-1)?.way.name).not.toBe('');
    expect(statuses.at(-1)?.door).toBeNull();
    const [town] = STOPS;
    s.bike.pos = [town.at[0] - 20, town.at[1]];
    s.bike.speed = 0;
    run(0.5);
    expect(statuses.at(-1)?.door?.href).toBe(town.href);
  });

  it('rides through the night with its lamp on', () => {
    const lamp = () => {
      let power = 0;
      s.view.group.traverse((o) => {
        if (o instanceof THREE.SpotLight) power = o.intensity;
      });
      return power;
    };
    const { day, sunset } = MARS_DAY;
    const clock = vi.spyOn(Date, 'now').mockReturnValue((day / 2) * 1000);
    run(0.1);
    expect(AIR.uNight.value).toBe(0);
    const noon = lamp();
    clock.mockReturnValue((day + sunset + 60) * 1000);
    run(0.1);
    expect(AIR.uNight.value).toBeGreaterThan(0.9);
    expect(lamp()).toBeGreaterThan(noon * 10);
    clock.mockRestore();
  });

  it('fits a phone held upright', () => {
    s.resize(390, 844);
    expect(s.camera.aspect).toBeCloseTo(390 / 844);
    expect(s.camera.fov).toBeGreaterThan(60);
  });
});
