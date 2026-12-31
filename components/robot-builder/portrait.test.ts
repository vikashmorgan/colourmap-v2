import { existsSync } from 'node:fs';
import type * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing.
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    toneMapping = 0;
    render() {}
    dispose() {}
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

import {
  ALIEN_KINDS,
  ALIEN_SHADES,
  ALIEN_STARTS,
  ARMS,
  BACKS,
  BUBBLES,
  BUILDS,
  CHESTS,
  COATS,
  CUFFS,
  DEFAULT_BUILD,
  EARS,
  EYES,
  FINISHES,
  FOREARMS,
  HAT_TILTS,
  HEADS,
  LIGHTS,
  MOUTHS,
  PADS,
  PLACES,
  type RobotBuild,
  SIGNS,
  SIZES,
  STARS,
  STARTS,
  TOPS,
  TRIMS,
  TROUSER_CLOTHS,
  TROUSER_CUTS,
} from '@/lib/art/robot-build';
import { picture } from './Drawing';
import { frameOf, headOf, PICTURE, photograph, subjectOf } from './portrait';

const LISTS: [keyof RobotBuild | 'start', readonly { id: string }[]][] = [
  ['start', [...STARTS, ...ALIEN_STARTS]],
  ['kind', ALIEN_KINDS],
  ['shades', ALIEN_SHADES],
  ['head', HEADS],
  ['size', SIZES],
  ['eyes', EYES],
  ['ears', EARS],
  ['mouth', MOUTHS],
  ['top', TOPS],
  ['bubble', BUBBLES],
  ['tilt', HAT_TILTS],
  ['chest', CHESTS],
  ['finish', FINISHES],
  ['arms', ARMS],
  ['forearms', FOREARMS],
  ['build', BUILDS],
  ['coat', COATS],
  ['cuffs', CUFFS],
  ['sign', SIGNS],
  ['star', STARS],
  ['cut', TROUSER_CUTS],
  ['cloth', TROUSER_CLOTHS],
  ['pads', PADS],
  ['back', BACKS],
  ['trim', TRIMS],
  ['light', LIGHTS],
  ['place', PLACES],
];

describe('what stands on the shelves', () => {
  it.each(LISTS)('has a picture of every choice: %s', (key, list) => {
    const missing = list
      .map(({ id }) => picture(key, id))
      .filter((path) => path && !existsSync(`public${path}`));
    expect(missing).toEqual([]);
  });

  it.each(
    LISTS.filter(([key]) => key !== 'place').map(([key, list]) => [key, list[0].id] as const),
  )('shows the part itself, all of it, standing on the shelf: %s', (key, id) => {
    const s = subjectOf(key, id, null, false);
    if (key === 'back') return expect(s).toBeNull();
    if (!s) throw new Error(`nothing to see for ${key}`);
    const { base, high, wide, box, x } = frameOf(s);
    expect(high).toBeGreaterThanOrEqual(s.high);
    expect(box.max.y).toBeLessThanOrEqual(base + high);
    expect(box.max.x).toBeLessThanOrEqual(x + wide / 2);
    if (s.base === undefined) expect(base).toBeCloseTo(box.min.y);
    expect(wide / high).toBeCloseTo(PICTURE.w / PICTURE.h);
  });

  it('shows a pack from behind, and nothing for a place or somebody unknown', () => {
    expect(Math.abs(subjectOf('back', 'jets', null, false)?.turn ?? 0)).toBeGreaterThan(2);
    expect(subjectOf('place', 'orbit', null, false)).toBeNull();
    expect(subjectOf('start', 'nobody', null, false)).toBeNull();
  });

  it('photographs your own head, however wide its hat is', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/webp;x');
    const hat = { ...DEFAULT_BUILD, bubble: BUBBLES.at(-1)?.id ?? 'none' };
    expect(photograph([(env: THREE.Texture) => headOf(hat, env, false)])).toEqual([
      'data:image/webp;x',
    ]);
    vi.restoreAllMocks();
  });
});
