import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { dropCopies, dropPlace, keepCopy, SPARE_FROM } from './spare';

const BIG = SPARE_FROM / 4 / 3 + 3;
const shape = (points: number) => {
  const at = new Float32Array(Math.ceil(points) * 3).fill(2);
  return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3));
};
/** What three.js does once the graphics card has a shape. */
const upload = (g: THREE.BufferGeometry) => {
  for (const a of Object.values(g.attributes) as THREE.BufferAttribute[]) a.onUploadCallback();
};

describe('the page’s own copy of a shape', () => {
  it('stays until the graphics card has it, then goes, and the shape can still be drawn', () => {
    const g = shape(BIG);
    const { count } = g.attributes.position;
    dropCopies(new THREE.Group().add(new THREE.Mesh(g)));
    expect(g.attributes.position.array.length).toBeGreaterThan(0);
    upload(g);
    expect(g.attributes.position.array).toHaveLength(0);
    expect(g.attributes.position.array).toBeInstanceOf(Float32Array);
    expect(g.attributes.position.count).toBe(count);
    expect(g.boundingSphere?.center.x).toBeCloseTo(2);
  });

  it('stays when it is small, changes while you play, or is kept for the next visit', () => {
    const small = shape(9);
    const moving = shape(BIG);
    (moving.attributes.position as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    const kept = keepCopy(shape(BIG));
    for (const g of [small, moving, kept]) {
      dropCopies(new THREE.Mesh(g));
      upload(g);
      expect(g.attributes.position.array.length).toBeGreaterThan(0);
    }
  });
});

describe('leaving a place for good', () => {
  it('takes its shapes, pictures and crowds off the graphics card, but not its shaders', () => {
    const scene = new THREE.Scene();
    const picture = new THREE.Texture();
    const own = new THREE.Texture();
    const mirror = new THREE.WebGLRenderTarget(4, 4).texture;
    const skin = new THREE.MeshStandardMaterial({ map: picture, envMap: mirror });
    const paint = new THREE.ShaderMaterial({ uniforms: { uSand: { value: own } } });
    const crowd = new THREE.InstancedMesh(shape(9), skin, 2);
    const wall = new THREE.Mesh(shape(9), [paint]);
    wall.userData.letGo = vi.fn();
    const place = new THREE.Group().add(crowd, wall);
    scene.add(place);
    const gone: string[] = [];
    const hear = (name: string, o: { addEventListener(t: 'dispose', f: () => void): void }) =>
      o.addEventListener('dispose', () => gone.push(name));
    hear('crowd', crowd);
    hear('crowd shape', crowd.geometry);
    hear('wall shape', wall.geometry);
    hear('picture', picture);
    hear('sand', own);
    hear('mirror', mirror);
    hear('skin', skin);
    dropPlace(place);
    expect(scene.children).toHaveLength(0);
    expect(gone.sort()).toEqual(['crowd', 'crowd shape', 'picture', 'sand', 'wall shape']);
    expect(wall.userData.letGo).toHaveBeenCalledOnce();
  });
});
