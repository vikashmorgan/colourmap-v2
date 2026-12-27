import { describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing, the real scene graph underneath.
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

import { DELTA_IDS } from '@/lib/art/delta';
import { INTRO_TIME, introStrike, Showcase, stageSpots } from './showcase';

describe('introStrike', () => {
  it('loads up, holds for the show, plays out and rests', () => {
    expect(introStrike(0)).toBe(0);
    expect(introStrike(0.25)).toBeGreaterThan(0);
    expect(introStrike(1)).toBeCloseTo(0.4);
    expect(introStrike(2.2)).toBeGreaterThan(0.4);
    expect(introStrike(INTRO_TIME)).toBe(0);
  });
});

describe('stageSpots', () => {
  it('puts the picked one front and centre and the rest in a half circle behind', () => {
    const spots = stageSpots(DELTA_IDS, 'jim');
    expect(spots.get('jim')).toEqual({ x: 0, z: 1.6 });
    const rest = DELTA_IDS.filter((id) => id !== 'jim').map((id) => spots.get(id));
    expect(rest.every((p) => p && p.z < 0)).toBe(true);
    const xs = rest.map((p) => p?.x ?? 0);
    expect(xs[0]).toBeLessThan(0);
    expect(xs.at(-1)).toBeGreaterThan(0);
  });
});

describe('Showcase', () => {
  it('walks the picked hero forward and plays his introduction', () => {
    const canvas = document.createElement('canvas');
    const show = new Showcase(canvas, 'krabir');
    show.resize(600, 400);
    const peek = show as unknown as {
      actors: { id: string; view: { group: { position: { x: number; z: number } } } }[];
    };
    const at = (id: string) => peek.actors.find((a) => a.id === id)?.view.group.position;
    for (let i = 0; i < 120; i++) show.frame(1 / 30);
    expect(at('krabir')?.z).toBeCloseTo(1.6, 1);
    show.focus('ahmed');
    expect(show.focused).toBe('ahmed');
    for (let i = 0; i < 120; i++) show.frame(1 / 30);
    expect(at('ahmed')?.z).toBeCloseTo(1.6, 1);
    expect(at('krabir')?.z ?? 0).toBeLessThan(0);
    show.dispose();
  });
});
