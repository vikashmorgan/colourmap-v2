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
    domElement = document.createElement('canvas');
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

import { STILL, type VeloEvent } from '@/lib/art/velo-ride';
import { VeloScene, type VeloStatus } from './velo-scene';

let s: VeloScene;
const statuses: VeloStatus[] = [];
const events: VeloEvent[] = [];
// The whole north of Mars takes a while to build: once is enough.
beforeAll(() => {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 400;
  s = new VeloScene(canvas, { autoplay: false, rand: () => 0.5 });
  s.onStatus = (x) => statuses.push(x);
  s.onEvents = (e) => events.push(...e);
}, 60000);
afterAll(() => s.dispose());

const run = (secs: number, pad = {}) => {
  s.pad = { ...STILL, ...pad };
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};
const him = () => new THREE.Vector3(s.velo.pos[0], s.velo.y, s.velo.pos[1]);
/** How far in front of him the camera is, + ahead and - behind. */
const ahead = () => {
  const d = s.camera.position.clone().sub(him());
  return d.x * Math.sin(s.velo.yaw) + d.z * Math.cos(s.velo.yaw);
};

describe('the petit vélo, drawn', () => {
  it('starts behind him, and comes round to his face when he is left alone', () => {
    s.velo.wait = 99;
    run(0.1);
    expect(ahead()).toBeLessThan(-3);
    run(8);
    expect(ahead()).toBeGreaterThan(3);
    run(2, { y: 1 });
    expect(ahead()).toBeLessThan(-3);
  });

  it('keeps the bicycle on the sand and the camera close, even with the rockets on', () => {
    expect(s.rockets()).toBe(true);
    expect(statuses.at(-1)).toMatchObject({ burning: true, ready: false });
    run(2, { y: 1, x: 0.3 });
    expect(s.velo.speed).toBeGreaterThan(35);
    expect(s.camera.position.distanceTo(him())).toBeLessThan(9);
    expect(Math.abs(s.bike.group.position.y - s.velo.y)).toBeLessThan(0.5);
    // Leaning into the turn, to the right.
    expect(s.bike.group.rotation.z).toBeGreaterThan(0.05);
  });

  it('hops, and says so in dust', () => {
    run(3, { y: -0.1 });
    expect(s.hop()).toBe(true);
    run(1.2);
    expect(events.map((e) => e.type)).toEqual(expect.arrayContaining(['hop', 'touch']));
  });

  it('draws the crabs, sends them flying at the bell, and counts them', () => {
    s.velo.wait = 0;
    run(6);
    expect(statuses.some((x) => x.say === 'Space crabs! Ring your bell.')).toBe(true);
    expect(statuses.at(-1)?.crabs).toBe(3);
    for (let i = 0; i < 12 && s.velo.flown < 3; i++) {
      s.bell();
      run(1);
    }
    run(4);
    expect(statuses.some((x) => x.say === 'All clear.')).toBe(true);
    expect(statuses.at(-1)).toMatchObject({ crabs: 0, flown: 3 });
  });

  it('fits a phone held upright', () => {
    s.resize(390, 844);
    expect(s.camera.aspect).toBeCloseTo(390 / 844);
    expect(s.camera.fov).toBeGreaterThan(60);
  });
});
