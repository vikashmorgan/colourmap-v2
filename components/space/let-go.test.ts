import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dropPictures, letGo, onlyOnCard } from './let-go';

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

describe('pictures that outlive a place', () => {
  it('lets every renderer go of them, so that none is kept with its page', () => {
    const [shared, noise, own] = [new THREE.Texture(), new THREE.Texture(), new THREE.Texture()];
    const [shiny, plain] = [new THREE.MeshStandardMaterial(), new THREE.MeshBasicMaterial()];
    const uniforms = {
      dfgLUT: { value: shared },
      uNoise: { value: [noise, null] },
      uT: { value: 3 },
    };
    const known = new Map<THREE.Material, object>([[shiny, { uniforms }]]);
    const renderer = { properties: { get: (m: THREE.Material) => known.get(m) ?? {} } };
    const scene = new THREE.Scene().add(
      new THREE.Mesh(new THREE.BufferGeometry(), [shiny, plain]),
      new THREE.Object3D(),
    );
    const dropped: THREE.Texture[] = [];
    for (const t of [shared, noise, own])
      t.addEventListener('dispose', () => {
        dropped.push(t);
      });
    dropPictures(renderer as unknown as THREE.WebGLRenderer, scene);
    expect(dropped).toEqual([shared, noise]);
  });
});
