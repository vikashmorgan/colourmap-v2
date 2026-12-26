import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing, the real room underneath.
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    shadowMap = {};
    domElement = document.createElement('canvas');
    forceContextLoss() {}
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

import { GLIDE, HOVER, ThroneScene } from './throne-scene';

let s: ThroneScene;
beforeAll(() => {
  // As a phone builds it: the same room, lighter.
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  s = new ThroneScene(document.createElement('canvas'), { autoplay: false });
}, 30000);
afterAll(() => {
  s.dispose();
  vi.unstubAllGlobals();
});
const run = (secs: number) => {
  for (let t = 0; t < secs; t += 0.1) s.step(0.1);
};
const away = () => Math.hypot(s.camera.position.x, s.camera.position.z);

describe('the throne room, drawn', () => {
  it('glides you up to him from the door', () => {
    const far = away();
    expect(far).toBeGreaterThan(15);
    run(GLIDE + 1);
    expect(away()).toBeLessThan(12);
    expect(Math.abs(s.seat.position.y - HOVER)).toBeLessThan(0.07);
  });

  it('stands further back on a tall screen', () => {
    s.resize(1200, 700);
    run(0.1);
    const wide = away();
    s.resize(400, 800);
    run(0.1);
    expect(away()).toBeGreaterThan(wide);
  });

  it('lets you look from the side, but never from behind or under the water', () => {
    s.look(-5, -5);
    run(3);
    expect(s.camera.position.x).toBeGreaterThan(5);
    expect(s.camera.position.z).toBeGreaterThan(0);
    expect(s.camera.position.y).toBeGreaterThan(0.4);
    s.look(5, 5);
    run(3);
    expect(s.camera.position.x).toBeLessThan(-5);
  });

  it('only he and his throne throw shadows', () => {
    const throwers: THREE.Object3D[] = [];
    s.scene.traverse((o) => {
      if (o instanceof THREE.Mesh && o.castShadow) throwers.push(o);
    });
    expect(throwers.length).toBeGreaterThan(5);
    for (let o of throwers) {
      while (o.parent && o !== s.seat) o = o.parent;
      expect(o).toBe(s.seat);
    }
  });

  it('runs by itself until it is stopped', () => {
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(7);
    s.start();
    const loop = raf.mock.calls[0][0];
    loop(100);
    loop(116);
    expect(raf).toHaveBeenCalledTimes(3);
    raf.mockRestore();
  });
});
