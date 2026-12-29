import type * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Photograph } from './photograph';

const fake = () => {
  const size = { w: 400, h: 200 };
  const r = {
    autoClear: true,
    getDrawingBufferSize: (v: THREE.Vector2) => v.set(size.w, size.h),
    copyFramebufferToTexture: vi.fn(),
    render: vi.fn(),
  };
  return { r: r as unknown as THREE.WebGLRenderer & typeof r, size };
};

describe('the photograph', () => {
  it('leaves the colours alone until it begins', () => {
    const { r } = fake();
    const p = new Photograph();
    p.strength = 0;
    p.draw(r, 1);
    expect(r.render).not.toHaveBeenCalled();
    p.strength = 0.5;
    p.draw(r, 1);
    expect(r.render).toHaveBeenCalledOnce();
    expect(r.autoClear).toBe(true);
  });

  it('takes a new sheet only when the screen changes, and gives it back', () => {
    const { r, size } = fake();
    const p = new Photograph();
    p.draw(r, 0);
    p.draw(r, 1);
    const [one, two] = r.copyFramebufferToTexture.mock.calls.map((c) => c[0] as THREE.Texture);
    expect(two).toBe(one);
    const gone = vi.spyOn(one, 'dispose');
    size.w = 800;
    p.draw(r, 2);
    expect(gone).toHaveBeenCalledOnce();
    expect(r.copyFramebufferToTexture.mock.calls[2][0]).not.toBe(one);
    p.dispose();
  });
});
