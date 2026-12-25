import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  JUPITER_DIR,
  JUPITER_DISTANCE,
  PLANET_SUN,
  paintPlanet,
  planet,
  RING_REACH,
  turnPlanet,
} from './planet';

type Body = THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
const body = (g: THREE.Group) => g.getObjectByName('body') as Body;

/** A renderer that only remembers what it was asked to draw into. */
function fakeRenderer() {
  let target: THREE.WebGLRenderTarget | null = null;
  const drawn: (THREE.WebGLRenderTarget | null)[] = [];
  return {
    drawn,
    target: () => target,
    getRenderTarget: () => target,
    setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
      target = t;
    },
    render: () => drawn.push(target),
  };
}
const asRenderer = (r: ReturnType<typeof fakeRenderer>) => r as unknown as THREE.WebGLRenderer;

describe('the planet', () => {
  it('hangs Jupiter far off inside the stars, Saturn with its rings, or no planet', () => {
    const j = planet('jupiter');
    expect(j.position.length()).toBeCloseTo(JUPITER_DISTANCE, 0);
    expect(j.position.length()).toBeLessThan(5200);
    expect(j.getObjectByName('rings')).toBeUndefined();
    const s = planet('saturn');
    const rings = s.getObjectByName('rings') as THREE.Mesh;
    rings.geometry.computeBoundingSphere();
    body(s).geometry.computeBoundingSphere();
    const wide =
      (rings.geometry.boundingSphere?.radius ?? 0) / (body(s).geometry.boundingSphere?.radius ?? 1);
    expect(wide).toBeCloseTo(RING_REACH[1], 1);
    expect(RING_REACH[0]).toBeGreaterThan(1);
    expect(planet('none').children).toHaveLength(0);
  });

  it('shows you more day than night', () => {
    expect(PLANET_SUN.dot(JUPITER_DIR.clone().negate())).toBeGreaterThan(0.3);
  });

  it("lays Saturn's bands level with its rings", () => {
    const s = planet('saturn');
    const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(body(s).quaternion);
    const rings = s.getObjectByName('rings') as THREE.Object3D;
    const flat = new THREE.Vector3(0, 0, 1).applyQuaternion(rings.quaternion);
    expect(Math.abs(axis.dot(flat))).toBeCloseTo(1, 5);
  });

  it('paints the clouds once and hands the renderer back as it was', () => {
    const g = planet('jupiter');
    const r = fakeRenderer();
    paintPlanet(g, asRenderer(r));
    expect(r.drawn).toHaveLength(1);
    expect(r.target()).toBeNull();
    expect(body(g).material.uniforms.uClouds.value).toBe(r.drawn[0]?.texture);
  });

  it('lets the cloud picture go with the planet', () => {
    const g = planet('jupiter');
    const r = fakeRenderer();
    paintPlanet(g, asRenderer(r));
    const gone = vi.fn();
    r.drawn[0]?.addEventListener('dispose', gone);
    body(g).material.dispose();
    expect(gone).toHaveBeenCalledOnce();
  });

  it('moves its clouds with time, and leaves an empty sky alone', () => {
    const g = planet('jupiter');
    turnPlanet(g, 12);
    expect(body(g).material.uniforms.uTime.value).toBe(12);
    const none = planet('none');
    const r = fakeRenderer();
    paintPlanet(none, asRenderer(r));
    turnPlanet(none, 12);
    expect(r.drawn).toHaveLength(0);
  });
});
