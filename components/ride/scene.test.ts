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
  }
  class FakePmrem {
    fromScene() {
      return { texture: new three.Texture() };
    }
    dispose() {}
  }
  return { ...three, WebGLRenderer: FakeRenderer, PMREMGenerator: FakePmrem };
});

import { type RideEvent, STILL } from '@/lib/art/lizard-ride';
import { RideScene, type RideStatus } from './scene';

let s: RideScene;
const statuses: RideStatus[] = [];
const events: RideEvent[] = [];
// The whole north of Mars takes a while to build: once is enough.
beforeAll(() => {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 400;
  s = new RideScene(canvas, { autoplay: false, rand: () => 0.5 });
  s.onStatus = (x) => statuses.push(x);
  s.onEvents = (e) => events.push(...e);
}, 60000);
afterAll(() => s.dispose());

const run = (secs: number, pad = {}) => {
  s.pad = { ...STILL, ...pad };
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};

describe('the lizard ride, drawn', () => {
  it('sits you on the lizard and follows it from behind', () => {
    run(0.3);
    expect(statuses.at(-1)).toMatchObject({ riding: true, action: 'off', gun: 'ray', crabs: 0 });
    run(2, { y: 1 });
    const { pos, y, yaw } = s.ride.lizard;
    expect(s.lizard.group.position.toArray()).toEqual([pos[0], y, pos[1]]);
    const back =
      (s.camera.position.x - pos[0]) * Math.sin(yaw) +
      (s.camera.position.z - pos[1]) * Math.cos(yaw);
    expect(back).toBeLessThan(-6);
    expect(s.camera.position.y).toBeGreaterThan(y + 2);
    expect(statuses.at(-1)?.action).toBeNull();
  });

  it('leaps, tells it, and lands', () => {
    events.length = 0;
    expect(s.leap()).toBe(true);
    run(1.6, { y: 1 });
    expect(events.map((e) => e.type)).toEqual(expect.arrayContaining(['leap', 'touch']));
  });

  it('counts the crabs once they dig up, and one is gone when it is shot', () => {
    run(5);
    expect(statuses.some((x) => x.say?.includes('crabs'))).toBe(true);
    expect(statuses.at(-1)?.crabs).toBeGreaterThan(0);
    run(12, { fire: true });
    expect(s.ride.popped).toBeGreaterThan(0);
  });

  it('changes gun, and lets you off, off to walk, and on again', () => {
    expect(s.swapGun()).toBe('machine');
    expect(statuses.at(-1)?.gun).toBe('machine');
    run(2);
    expect(s.act()).toBe(true);
    run(0.5, { fire: true });
    expect(s.status().riding).toBe(false);
    expect(s.act()).toBe(true);
    run(0.2);
    expect(s.status().riding).toBe(true);
  });

  it('sees more on an upright phone', () => {
    s.resize(800, 400);
    const wide = s.camera.fov;
    s.resize(400, 800);
    expect(s.camera.fov).toBeGreaterThan(wide);
  });
});
