import { describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing, the real scene graph and rules underneath.
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    toneMapping = 0;
    shadowMap = { enabled: false, type: 0, needsUpdate: false, autoUpdate: true };
    domElement = document.createElement('canvas');
    setPixelRatio() {}
    setSize() {}
    getDrawingBufferSize(v: import('three').Vector2) {
      return v.set(400, 300);
    }
    copyFramebufferToTexture() {}
    forceContextLoss() {}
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

import { type CoverEvent, freeze, partAt } from '@/lib/art/cover-fight';
import { alongAt, wayAt } from '@/lib/art/cover-ground';
import { CoverScene, type CoverStatus } from './scene';

const DT = 1 / 30;
let seed = 9;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

describe('the way up, drawn', () => {
  // It builds all of Mars first, which takes over a minute in the coverage job.
  it('hides, shows who is there, stops time and plays a shot', { timeout: 240_000 }, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 500;
    const scene = new CoverScene(canvas, { stage: 0, autoplay: false, rand, light: true });
    let last: CoverStatus | null = null;
    const events: CoverEvent[] = [];
    scene.onStatus = (s) => {
      last = s;
    };
    scene.onEvents = (e) => events.push(...e);
    const run = (secs: number, until?: () => boolean) => {
      for (let t = 0; t < secs && !until?.(); t += DT) scene.frame(DT);
    };
    const now = () => last as CoverStatus | null;

    scene.pad = { x: 0, y: 1, fire: false };
    run(12, () => {
      const { you } = scene.fight;
      you.aim.yaw = wayAt(alongAt(you.pos) + 2);
      return !!now()?.hidden && scene.fight.on;
    });
    expect(now()?.hidden).toBe(true);
    expect(now()?.behind).toBe(true);

    // One of them stands up; look at it and stop time.
    scene.pad = { x: 0, y: 0, fire: false };
    const [r, other] = scene.fight.robots;
    other.act = 'down';
    for (let i = 0; i < 40; i++) {
      Object.assign(r, { act: 'aim', out: 1, t: -9 });
      scene.frame(DT);
    }
    const p = partAt(r, 'heart').at;
    scene.fight.you.aim.yaw = Math.atan2(
      p[0] - scene.fight.you.pos[0],
      p[2] - scene.fight.you.pos[1],
    );
    expect(freeze(scene.fight)).toBe(true);
    scene.frame(DT);
    expect(now()?.second?.kind).toBe('mask');
    expect(now()?.second?.marks).toHaveLength(4);
    scene.choose('heart');
    expect(now()?.second?.picks).toHaveLength(1);
    scene.go();
    expect(now()?.second?.mode).toBe('play');
    run(6, () => scene.fight.second === null);
    expect(now()?.second).toBeNull();
    expect(events.some((e) => e.type === 'shot')).toBe(true);
    for (const v of [...scene.camera.position]) expect(Number.isFinite(v)).toBe(true);

    scene.resize(390, 780);
    expect(scene.fight.beside).toBeLessThan(1);
    scene.again();
    scene.frame(DT);
    expect(now()?.life).toBe(1);
    scene.dispose();
  });
});
