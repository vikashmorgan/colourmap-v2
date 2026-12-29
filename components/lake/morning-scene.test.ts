import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
vi.setConfig({ testTimeout: 60_000 });

import * as THREE from 'three';
import { later } from '@/components/space/slices';
import type { Look } from '@/lib/art/jack-yoga';
import { MorningScene } from './morning-scene';

const look = (aspect: number): Look => ({
  at: [0, 2, 0],
  far: aspect < 1 ? 20 : 12,
  round: 0,
  up: 0.2,
  fov: 50,
});
const post = new THREE.Group();
class Lake extends MorningScene {
  told = 0;
  dropped = 0;
  constructor(canvas: HTMLCanvasElement) {
    super(canvas, look, { y: 1, wide: 9, high: 9 });
  }
  protected build() {
    later(() => this.stand(post, { x: 3, z: -2, yaw: 1 }, 1.5));
  }
  protected move() {}
  protected tell() {
    this.told++;
  }
  protected drop() {
    this.dropped++;
  }
}
let s: Lake;

describe('a morning on the lake', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 400;
    s = new Lake(canvas);
  });
  afterEach(() => {
    s.dispose();
    vi.unstubAllGlobals();
  });

  it('shows and tells nothing before all is built and every shader is made', async () => {
    s.finish();
    expect(post.position.toArray()).toEqual([3, 1.5, -2]);
    s.frame(1 / 30);
    expect(s.renderer.compileAsync).toHaveBeenCalledOnce();
    expect(s.renderer.render).not.toHaveBeenCalled();
    expect(s.told).toBe(0);
    await Promise.resolve();
    await Promise.resolve();
    s.frame(1 / 30);
    expect(s.renderer.render).toHaveBeenCalled();
    expect(s.told).toBeGreaterThan(0);
  });

  it('tells nothing any more when you left while the shaders were made', async () => {
    s.finish();
    s.frame(1 / 30);
    s.dispose();
    await Promise.resolve();
    await Promise.resolve();
    expect(s.told).toBe(0);
    expect(s.dropped).toBe(1);
  });

  it('takes the first view of the screen it is on, until you turn it', () => {
    s.resize(400, 800);
    expect(s.look.far).toBe(20);
    s.turn(-100, 0);
    s.resize(800, 400);
    expect(s.look.far).toBe(20);
    s.reset();
    expect(s.look).toEqual(look(2));
  });
});
