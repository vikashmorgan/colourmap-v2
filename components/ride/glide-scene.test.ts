import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';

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

import { type GlideEvent, type GliderId, STILL } from '@/lib/art/glide';
import { parseSpaceDesign } from '@/lib/art/space-design';
import { GlideScene, type GlideStatus } from './glide-scene';
import type { RideWorld } from './world';

let s: GlideScene;
afterEach(() => s.dispose());

/** Flat sand: the real land has a test of its own (roam-world.test.ts). */
const flat = () =>
  ({
    group: new THREE.Group(),
    land: { floor: () => 0, hold: (p: [number, number]) => p, sand: () => true },
    ground: { around: vi.fn(), dispose: vi.fn() },
    update: vi.fn(),
  }) as unknown as RideWorld;

function open(on: GliderId) {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 400;
  s = new GlideScene(canvas, {
    on,
    begin: { at: [40, 60], yaw: 0.5 },
    world: flat(),
    autoplay: false,
    who: 'yellow',
    design: parseSpaceDesign(null),
  });
}
const run = (secs: number, pad = {}) => {
  s.pad = { ...STILL, ...pad };
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};
/** How far behind it the camera is. */
const behind = () => {
  const d = s.camera.position.clone().sub(s.view.group.position);
  return -(d.x * Math.sin(s.glider.yaw) + d.z * Math.cos(s.glider.yaw));
};

describe.each(['megalodon', 'seahorse', 'ship'] as const)('the %s over Mars, drawn', (on) => {
  it('starts at your spot, flies where it goes, and is followed from behind', () => {
    open(on);
    expect(s.view.group.position.x).toBeCloseTo(40);
    expect(s.view.group.position.z).toBeCloseTo(60);
    expect(behind()).toBeGreaterThan(8);
    run(3, { y: 1, x: 0.4 });
    const [x, z] = s.glider.pos;
    expect(s.view.group.position.x).toBeCloseTo(x);
    expect(s.view.group.position.z).toBeCloseTo(z);
    expect(Math.abs(s.view.group.rotation.z)).toBeGreaterThan(0.05);
    expect(behind()).toBeGreaterThan(8);
    expect(s.camera.position.y).toBeGreaterThan(1);
  });
});

it('tells the page its speed, and that a dash needs a rest', () => {
  open('seahorse');
  const statuses: GlideStatus[] = [];
  const events: GlideEvent[] = [];
  s.onStatus = (x) => statuses.push(x);
  s.onEvents = (e) => events.push(...e);
  run(2, { y: 1 });
  expect(statuses.at(-1)?.speed).toBeGreaterThan(40);
  expect(s.dash()).toBe(true);
  run(0.5, { y: 1 });
  expect(statuses.at(-1)).toMatchObject({ ready: false, dashing: true });
  expect(events).toEqual([{ type: 'dash' }]);
});
