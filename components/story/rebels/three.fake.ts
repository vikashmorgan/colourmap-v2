/**
 * For the tests of the bikers' places: three.js with a renderer that draws nothing, the real scene and
 * the real rules underneath.
 */

import { vi } from 'vitest';

export async function fakeThree(original: () => Promise<typeof import('three')>) {
  const three = await original();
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
    getPixelRatio() {
      return 1;
    }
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
}

export const phoneCanvas = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 390;
  canvas.height = 844;
  return canvas;
};
