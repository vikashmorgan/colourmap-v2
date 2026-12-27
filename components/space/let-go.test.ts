import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { letGo, onlyOnCard } from './let-go';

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
    letGo(r as unknown as THREE.WebGLRenderer);
    // React takes the canvas away just after it has told the scene to stop.
    r.domElement.remove();
    vi.runAllTimers();
    expect(r.dispose).toHaveBeenCalledOnce();
    expect(r.forceContextLoss).toHaveBeenCalledOnce();
  });

  it('keeps a canvas that is still on the page fit to be drawn on again', () => {
    vi.useFakeTimers();
    const r = fake();
    letGo(r as unknown as THREE.WebGLRenderer);
    vi.runAllTimers();
    expect(r.dispose).toHaveBeenCalledOnce();
    expect(r.forceContextLoss).not.toHaveBeenCalled();
  });
});

describe('shapes only the graphics card keeps', () => {
  it('drops the page’s copy once it is uploaded, and still knows how big they are', () => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 6));
    const g = new THREE.Group().add(box, new THREE.Object3D());
    onlyOnCard(g);
    const { position } = box.geometry.attributes as Record<string, THREE.BufferAttribute>;
    const index = box.geometry.index as THREE.BufferAttribute;
    expect(position.array.length).toBe(72);
    for (const a of [position, index]) a.onUploadCallback();
    expect(position.array.length).toBe(0);
    expect(index.array.length).toBe(0);
    // Still counted, still culled.
    expect(position.count).toBe(24);
    expect(box.geometry.boundingBox?.max.y).toBe(2);
    expect(box.geometry.boundingSphere?.radius).toBeCloseTo(Math.sqrt(14));
  });

  it('keeps what is marked as changing: it is sent again', () => {
    const box = new THREE.Mesh(new THREE.BoxGeometry());
    const { position } = box.geometry.attributes as Record<string, THREE.BufferAttribute>;
    position.setUsage(THREE.DynamicDrawUsage);
    onlyOnCard(box);
    position.onUploadCallback();
    expect(position.array.length).toBe(72);
  });
});
