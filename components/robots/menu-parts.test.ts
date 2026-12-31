import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';

// No WebGL in tests: a renderer that draws nothing.
vi.mock('three', async (importOriginal) => {
  const three = await importOriginal<typeof import('three')>();
  class FakeRenderer {
    toneMapping = 0;
    shadowMap = { enabled: false };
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

import { shop } from './kit';
import { buildPiece, drawMenu, MENU_PIECES, menuPieces } from './menu-parts';

const tone = {
  plate: '#a5772c',
  second: '#4a3a2c',
  dark: '#33271f',
  trim: '#a9743f',
  pad: '#5a3a26',
  light: '#ff5a12',
  painted: true,
};

describe('the pieces of the menu', () => {
  it.each(MENU_PIECES)('%s is made of metal and paint, as big as on the page', (kind) => {
    const box = new THREE.Box3().setFromObject(buildPiece(kind, shop(null, false), tone), true);
    const size = box.getSize(new THREE.Vector3());
    expect(size.x).toBeGreaterThan(0.02);
    // A shelf is a thin ledge.
    expect(size.y).toBeGreaterThan(kind === 'shelf' ? 0.004 : 0.02);
    expect(Number.isFinite(size.z)).toBe(true);
  });

  it('has a shelf that is only a thin ledge, so that one even wall shows behind all of them', () => {
    const box = new THREE.Box3().setFromObject(buildPiece('shelf', shop(null, false), tone), true);
    expect(box.max.y - box.min.y).toBeLessThan(0.014);
  });

  it('are pictures: all of them, or only the ones you ask for', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/webp;x');
    expect(Object.keys(menuPieces(tone, 1, ['title', 'button']))).toEqual(['title', 'button']);
    const canvas = document.createElement('canvas');
    const all = drawMenu(canvas, { w: 412, h: 473, head: 104, foot: 34 }, tone);
    expect(Object.keys(all)).toEqual(MENU_PIECES);
    vi.restoreAllMocks();
  });
});
