import type { WebGLRenderer } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { letGo } from './let-go';

const fake = () => {
  const domElement = document.createElement('canvas');
  document.body.append(domElement);
  return { domElement, dispose: vi.fn(), forceContextLoss: vi.fn() };
};

describe('leaving a part of the game', () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.useRealTimers();
  });

  it('gives its place on the graphics card back once its canvas has left the page', () => {
    vi.useFakeTimers();
    const r = fake();
    letGo(r as unknown as WebGLRenderer);
    // React takes the canvas away just after it has told the scene to stop.
    r.domElement.remove();
    vi.runAllTimers();
    expect(r.dispose).toHaveBeenCalledOnce();
    expect(r.forceContextLoss).toHaveBeenCalledOnce();
  });

  it('keeps a canvas that is still on the page fit to be drawn on again', () => {
    vi.useFakeTimers();
    const r = fake();
    letGo(r as unknown as WebGLRenderer);
    vi.runAllTimers();
    expect(r.dispose).toHaveBeenCalledOnce();
    expect(r.forceContextLoss).not.toHaveBeenCalled();
  });
});
