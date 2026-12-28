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
    getRenderTarget() {
      return null;
    }
    setRenderTarget() {}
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
// The glow only lays light over the finished picture.
vi.mock('@/components/space/glow', () => ({
  Glow: class {
    on = true;
    draw() {}
    dispose() {}
  },
}));

import { aheadOf, type SharkEvent, STILL } from '@/lib/art/megalodon-ride';
import { SharkScene, type SharkStatus } from './shark-scene';

let s: SharkScene;
const statuses: SharkStatus[] = [];
const events: SharkEvent[] = [];
beforeAll(() => {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 400;
  s = new SharkScene(canvas, { autoplay: false, rand: () => 0.42 + 0.3 * Math.random() });
  s.onStatus = (x) => statuses.push(x);
  s.onEvents = (e) => events.push(...e);
}, 60000);
afterAll(() => s.dispose());

const run = (secs: number, pad = {}) => {
  s.pad = { ...STILL, ...pad };
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};

describe('the megalodon ride, drawn', () => {
  it('sits you on its back and follows from behind and above', () => {
    run(1);
    const { pos, yaw, pitch } = s.ride.shark;
    expect(s.shark.group.position.toArray()).toEqual(pos);
    const off = s.camera.position.clone().sub(new THREE.Vector3(...pos));
    expect(off.dot(new THREE.Vector3(...aheadOf(yaw, pitch)))).toBeLessThan(-12);
    expect(off.y).toBeGreaterThan(4);
    const you = s.shark.seat.children.find((c) => c.userData.kind);
    expect(you?.userData.kind).toBe('lanternBall');
  });

  it('lights both rays while you hold Fire, and puts them out', () => {
    const lit = () =>
      s.shark.rays.children.map(
        (m) => ((m as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uAmount.value,
      );
    run(0.5, { fire: true });
    for (const a of lit()) expect(a).toBeGreaterThan(0.9);
    run(0.6);
    expect(lit()).toEqual([0, 0]);
  });

  it('says a wave has come, and counts it down as the eyes burn it', () => {
    run(5);
    expect(statuses.some((x) => x.say?.includes('pirates'))).toBe(true);
    expect(statuses.at(-1)?.pirates).toBe(3);
    run(14, { fire: true });
    expect(s.ride.taken).toBeGreaterThan(0);
    expect(events.map((e) => e.type)).toEqual(expect.arrayContaining(['burn', 'pop']));
  });

  it('lunges, and shows when it is ready again', () => {
    run(4);
    expect(s.lunge()).toBe(true);
    run(0.6);
    expect(s.status().ready).toBe(false);
    expect(s.lunge()).toBe(false);
    run(4);
    expect(s.status().ready).toBe(true);
  });

  it('sees more on an upright phone', () => {
    s.resize(800, 400);
    const wide = s.camera.fov;
    s.resize(400, 800);
    expect(s.camera.fov).toBeGreaterThan(wide);
  });
});
