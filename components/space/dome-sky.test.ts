import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ARENAS } from '@/lib/art/duel-arenas';
import { DOME } from './arena-dome';
import { domeSky, SATURN_DIR, STARS_FAR } from './dome-sky';
import { RING_REACH } from './planet';

const renderer = {
  getRenderTarget: () => null,
  setRenderTarget: () => {},
  render: () => {},
} as unknown as THREE.WebGLRenderer;

describe('the sky in the Golden Dome’s window', () => {
  const sky = domeSky(renderer);
  const saturn = sky.group.getObjectByName('saturn') as THREE.Group;
  const body = saturn.getObjectByName('body') as THREE.Mesh<THREE.SphereGeometry>;
  const reach = body.geometry.parameters.radius * RING_REACH[1];

  it('has Saturn with its rings whole inside the window, over the rail', () => {
    expect(saturn.getObjectByName('rings')).toBeDefined();
    const seen = SATURN_DIR.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -ARENAS.dome.yaw);
    const wide = Math.asin(reach / saturn.position.length());
    expect(Math.abs(Math.atan2(seen.x, -seen.z)) + wide).toBeLessThan(DOME.open / 2);
    const tall = Math.asin(body.geometry.parameters.radius / saturn.position.length());
    expect(Math.asin(seen.y) - tall).toBeGreaterThan(0);
  });

  it('has thousands of stars, all behind the planet and its rings', () => {
    const stars = sky.group.getObjectByName('stars') as THREE.Points;
    expect(stars.geometry.attributes.position.count).toBeGreaterThan(4000);
    expect(STARS_FAR).toBeGreaterThan(saturn.position.length() + reach);
  });

  it('rides with the eye, so it never comes nearer', () => {
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(5, 6, 7);
    camera.updateMatrixWorld();
    sky.update(2, camera);
    expect(sky.group.position.toArray()).toEqual([5, 6, 7]);
  });
});
