import { describe, expect, it, vi } from 'vitest';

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
vi.mock('./skins', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./skins')>()),
  roomLight: () => room.light,
}));

import * as THREE from 'three';
import { later } from '@/components/space/slices';
import { type BarPlace, BarScene } from './bar-scene';

/** A bare floor, 10 m each way, drawn twice as big, with one guest by the door. */
const BARE: BarPlace = {
  size: 2,
  reach: 30,
  closedAt: (x, z) => Math.abs(x) > 10 || Math.abs(z) > 10,
  solids: () => [[0, -4, 1]],
  comesIn: { x: 0, z: 6, yaw: Math.PI },
  opening: { at: [0, 3, 4], look: [0, 1, 0] },
  keep: { half: 4.5, from: -4.5, to: 4.5 },
  backFrom: (_x, z, _dx, dz, far) => Math.max(0.8, Math.min(far, dz > 0 ? 9 - z : 9 + z)),
  underRoof: () => 5,
  shotAt: (t) => ({
    shot: { at: [0, 1, 0], to: [1, 1, 0], look: [0, 1, -4], fov: 40, time: 10 },
    k: (t % 10) / 10,
  }),
  eye: [0, 1, 0],
  far: 50,
  exposure: 1,
  dark: '#000000',
};
class Bare extends BarScene<{ sits: boolean }> {
  guest = new THREE.Group();
  told = -1;
  protected build(inside: THREE.Group) {
    later(() => inside.add(this.guest));
  }
  protected people() {
    return [this.guest];
  }
  protected seats() {
    return [this.guest];
  }
  protected loop() {
    return 4;
  }
  protected near() {
    return 0.25;
  }
  protected perform(tune: number) {
    this.told = tune;
  }
  now() {
    return { sits: this.listens !== null };
  }
}

describe('a bar to walk in', () => {
  it('is built, shown, walked in and sat down in by the same rules for all of them', async () => {
    room.light = new THREE.Texture();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const s = new Bare(document.createElement('canvas'), BARE, { autoplay: false });
    const told: { sits: boolean }[] = [];
    const near: number[] = [];
    s.onStatus = (x) => told.push(x);
    s.onNear = (x) => near.push(x);
    const run = (secs: number) => {
      for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
    };
    // Nothing answers before it is there.
    s.listen();
    expect(s.roll()).toBe(false);
    s.finish();
    s.frame(1 / 30);
    await Promise.resolve();
    await Promise.resolve();
    run(0.1);
    expect(told).toEqual([{ sits: false }]);
    expect(near.at(-1)).toBe(0.25);
    expect(s.guest.parent?.scale.x).toBe(2);
    expect(s.camera.far).toBe(50);

    // It walks up to what stands there, and not through it.
    s.pad = { x: 0, y: 1, run: true };
    run(6);
    expect(s.walker.pos[1]).toBeGreaterThan(-3);
    expect(s.walker.pos[1]).toBeLessThan(0);

    // Whoever is in the camera's way is left out for that moment.
    s.guest.position.copy(s.camera.position).divideScalar(2);
    run(0.04);
    expect(s.guest.visible).toBe(false);

    s.listen();
    expect(told.at(-1)).toEqual({ sits: true });
    expect(near.at(-1)).toBe(0.25);
    run(0.1);
    expect(near.at(-1)).toBe(1);
    expect(s.camera.fov).toBe(40);
    run(5);
    expect(s.told).toBeLessThan(4);
    s.dispose();
    vi.unstubAllGlobals();
  });
});
