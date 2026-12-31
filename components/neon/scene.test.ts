import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing, the real scene and rules underneath.
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    toneMapping = 0;
    toneMappingExposure = 1;
    domElement = document.createElement('canvas');
    render = vi.fn();
    dispose = vi.fn();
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

// The whole street and the city are built once: many seconds on a busy CI machine.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 120_000 });

import * as THREE from 'three';
import type { Helper } from '@/components/small-robots/helper';
import { AIR } from '@/components/space/mars-air';
import { NEON_START, OUT_OF } from '@/lib/art/neon-people';
import { NEON_STREET } from '@/lib/art/neon-street';
import { DEFAULT_SMALL } from '@/lib/art/small-robots';
import { soulAt } from '@/lib/art/town-people';
import { DINERS_FILE } from './diners';
import { NeonScene, type StreetStatus } from './scene';

let scene: NeonScene;
const told: StreetStatus[] = [];
const run = (secs: number) => {
  for (let t = 0; t < secs; t += 1 / 30) scene.frame(1 / 30);
};
/** A canvas that takes every stroke: jsdom has none. */
const pen = () =>
  new Proxy({} as Record<string, unknown>, {
    get: (o, k) =>
      k in o
        ? o[k as string]
        : k === 'createRadialGradient' || k === 'createLinearGradient'
          ? () => ({ addColorStop() {} })
          : () => {},
  });

/** The diners' file, off the disk. */
const served = () => {
  const raw = readFileSync(`public${DINERS_FILE}`);
  return Promise.resolve(new Response(new Uint8Array(raw)));
};

let drawnEarly = true;
beforeAll(() => {
  vi.stubGlobal('fetch', served);
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.stubGlobal(
    'Path2D',
    class {
      lineTo() {}
      moveTo() {}
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(pen as never);
  scene = new NeonScene(document.createElement('canvas'), {
    who: 'yellow',
    cape: 'none',
    helper: DEFAULT_SMALL,
    autoplay: false,
  });
  scene.onStatus = (s) => told.push(s);
  scene.frame(1 / 30);
  drawnEarly = vi.mocked(scene.renderer.render).mock.calls.length > 0;
  scene.finish();
  run(0.2);
});
afterAll(() => {
  scene.dispose();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('the neon street', () => {
  it('has its cooks and guests in once their file is there', async () => {
    const cooks = () => {
      let n = 0;
      scene.scene.traverse((o) => {
        if (o.visible && o instanceof THREE.Mesh && o.geometry.attributes.aHow) n++;
      });
      return n;
    };
    await vi.waitFor(() => expect(cooks()).toBeGreaterThan(10));
  });

  it('shows nothing until it is built, then says where you stand', () => {
    expect(drawnEarly).toBe(false);
    expect(told[0]).toEqual({ ready: true, part: 'The pipe bridge' });
  });

  it('is night there, whatever the hour on Mars', () => {
    expect(AIR.uNight.value).toBeGreaterThan(0.5);
    expect(AIR.uStorm.value).toBe(0);
  });

  it('is solid where its walls and lamps stand', () => {
    const map = scene.map as NonNullable<typeof scene.map>;
    expect(map.free(...NEON_START.pos)).toBe(true);
    // An old street lamp on the pavement (neon-street.ts, "between").
    expect(map.free(-6.3, -58)).toBe(false);
    expect(map.free(-3, -58)).toBe(true);
    // The way into the court.
    expect(map.free(20, 0)).toBe(true);
  });

  it('stands nobody in a wall', () => {
    const map = scene.map as NonNullable<typeof scene.map>;
    for (const s of scene.souls)
      for (let t = 0; t < 120; t += 11) expect(map.free(...soulAt(s, t).at, 0.4)).toBe(true);
  });

  it('puts every part of the city in the light of the street, so nothing of it stands in the road', () => {
    let seen = 0;
    scene.scene.traverse((o) => {
      if (!o.userData.marsCity) return;
      o.traverse((p) => {
        if (!(p instanceof THREE.Mesh)) return;
        for (const m of [p.material].flat() as THREE.Material[]) {
          if (!m.userData.air) continue;
          seen++;
          expect(m.userData.neon).toBe(true);
        }
      });
    });
    expect(seen).toBeGreaterThan(20);
  });

  it('walks you up the street, the camera behind you', () => {
    const from = scene.walker.pos[1];
    scene.pad = { x: 0, y: 1, run: false };
    run(3);
    scene.pad = { x: 0, y: 0, run: false };
    expect(scene.walker.pos[1]).toBeGreaterThan(from + 5);
    run(5);
    expect(scene.camera.position.z).toBeLessThan(scene.walker.pos[1] + NEON_STREET.z);
  });

  it('has your small robot come with you, on ground where somebody can stand', () => {
    const { helper, map } = scene as unknown as {
      helper: Helper;
      map: NonNullable<typeof scene.map>;
    };
    scene.pad = { x: 0, y: 1, run: false };
    run(4);
    scene.pad = { x: 0, y: 0, run: false };
    run(3);
    const { x, z } = helper.group.position;
    const at = [x - NEON_STREET.x, z - NEON_STREET.z] as const;
    expect(map.free(at[0], at[1], 0.35)).toBe(true);
    expect(Math.hypot(at[0] - scene.walker.pos[0], at[1] - scene.walker.pos[1])).toBeLessThan(8);
  });

  it('turns your head and rolls', () => {
    const way = () => scene.camera.getWorldDirection(new THREE.Vector3()).x;
    const was = way();
    scene.turnHead(-150, 0);
    run(1);
    expect(way()).toBeGreaterThan(was + 0.3);
    scene.pad = { x: 0, y: 1, run: false };
    expect(scene.roll()).toBe(true);
    scene.pad = { x: 0, y: 0, run: false };
    run(2);
  });

  it('lets you change who you are, and your cape', () => {
    const bodies = () => scene.scene.children.length;
    const n = bodies();
    scene.setWho('detective');
    scene.setWho('yellow');
    scene.setCape('none');
    run(0.1);
    expect(bodies()).toBe(n);
  });

  it('says so when you come to the arch, though the court is the same part of the street', () => {
    const was = scene.walker.pos;
    scene.walker.pos = [20, 0];
    run(0.1);
    expect(told.at(-1)?.part).toBe('The jazz court');
    expect(told.at(-1)?.door).toBeUndefined();
    scene.walker.pos = [30, 0];
    run(0.1);
    expect(told.at(-1)).toMatchObject({ part: 'The jazz court', door: 'cellar' });
    scene.walker.pos = was;
    run(0.1);
  });

  it('says so when you come to the restaurant, and when you leave its door', () => {
    const was = scene.walker.pos;
    const map = scene.map as NonNullable<typeof scene.map>;
    expect(map.free(6, 94)).toBe(true);
    scene.walker.pos = [6, 94];
    run(0.1);
    expect(told.at(-1)).toMatchObject({ part: 'The hotel', door: 'restaurant' });
    scene.walker.pos = [...OUT_OF.restaurant.pos];
    run(0.1);
    expect(told.at(-1)?.door).toBeUndefined();
    scene.walker.pos = was;
    run(0.1);
  });

  it('has you before the arch, facing the street, when you come up from the cellar', () => {
    const up = new NeonScene(document.createElement('canvas'), {
      who: 'yellow',
      cape: 'none',
      outOf: 'cellar',
      autoplay: false,
    });
    expect(up.status()).toMatchObject({ part: 'The jazz court', door: 'cellar' });
    // The camera is at your shoulder from the start, between you and the arch.
    expect(up.camera.position.x).toBeGreaterThan(up.walker.pos[0] + NEON_STREET.x);
    expect(up.camera.position.x).toBeLessThan(up.walker.pos[0] + NEON_STREET.x + 9);
    up.dispose();
  });
});
