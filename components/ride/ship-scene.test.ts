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

import { HANDS_OFF, type ShipEvent } from '@/lib/art/roam-ship';
import { parseSpaceDesign } from '@/lib/art/space-design';
import { ShipScene, type ShipStatus } from './ship-scene';
import type { RideWorld } from './world';

let s: ShipScene;
afterEach(() => s.dispose());

function open() {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 400;
  s = new ShipScene(canvas, {
    on: 'ship',
    begin: { at: [40, 60], yaw: 0.5 },
    world: {
      group: new THREE.Group(),
      land: { floor: () => 0, hold: (p: [number, number]) => p, sand: () => true },
      ground: { around: vi.fn(), dispose: vi.fn() },
      update: vi.fn(),
    } as unknown as RideWorld,
    autoplay: false,
    design: parseSpaceDesign(null),
  });
}
const run = (secs: number, pad = {}) => {
  s.pad = { ...HANDS_OFF, ...pad };
  for (let t = 0; t < secs; t += 1 / 30) s.frame(1 / 30);
};
/** How far behind the ship the camera is. */
const behind = () => {
  const d = s.camera.position.clone().sub(s.view.group.position);
  return -(d.x * Math.sin(s.ship.yaw) + d.z * Math.cos(s.ship.yaw));
};

describe('your ship over Mars, drawn', () => {
  it('starts at your spot and flies off by itself, followed from behind', () => {
    open();
    expect(s.view.group.position.x).toBeCloseTo(40);
    expect(s.view.group.position.z).toBeCloseTo(60);
    run(3);
    expect(s.view.group.position.z).toBeGreaterThan(200);
    expect(behind()).toBeGreaterThan(8);
    run(1, { x: 1 });
    expect(Math.abs(s.view.group.rotation.z)).toBeGreaterThan(0.2);
  });

  it('sees wider and from further back on a boost, and tells the page', () => {
    open();
    const statuses: ShipStatus[] = [];
    s.onStatus = (x) => statuses.push(x);
    run(2);
    const [fov, back] = [s.camera.fov, behind()];
    run(5, { boost: true });
    expect(s.camera.fov).toBeGreaterThan(fov + 8);
    expect(behind()).toBeGreaterThan(back + 2);
    expect(statuses.at(-1)).toMatchObject({ boosting: true });
    expect(statuses.at(-1)?.speed).toBeGreaterThan(1500);
  });

  it('thins the haze high up, so that the map lies open', () => {
    open();
    const haze = () => (s.scene.fog as THREE.FogExp2).density;
    const low = haze();
    run(14, { y: 1, x: 1 });
    expect(haze()).toBeLessThan(low * 0.6);
    expect(s.status().height).toBeGreaterThan(900);
  });

  it('draws its shots, and a burst where they land', () => {
    open();
    const events: ShipEvent[] = [];
    s.onEvents = (e) => events.push(...e);
    run(2.5, { fire: true });
    expect(s.bolts.count).toBeGreaterThan(3);
    expect(events.some((e) => e.type === 'hit')).toBe(true);
    expect(s.blasts.counts.glow).toBeGreaterThan(0);
  });
});
