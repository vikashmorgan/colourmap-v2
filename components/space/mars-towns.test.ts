import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_CRATER, MARS_MESAS } from '@/lib/art/mars-towns';
import { GATE_NEON } from './mars-gates';
import { marsTowns } from './mars-towns';

describe('drawing the new towns', () => {
  const { group } = marsTowns(-320);
  const meshes: THREE.Mesh[] = [];
  group.traverse((o) => {
    if (o instanceof THREE.Mesh) meshes.push(o);
  });
  const mats = meshes.map((m) => m.material as THREE.Material);

  it('stands on the floor, merged into a few pieces, with blinking lamps', () => {
    expect(group.position.y).toBe(-320);
    expect(group.userData.marsTowns).toBe(true);
    expect(meshes.length).toBeLessThan(80);
    // Every pane of tinted glass, in the crater city and the mesa towns, is one piece.
    const glass = meshes.filter((m) => m.userData.glass);
    expect(glass).toHaveLength(1);
    expect(glass[0].userData.glass).toBeGreaterThan(20);
    expect(meshes.some((m) => m.userData.lamps || m.geometry.getAttribute('blink'))).toBe(true);
  });

  it('uses rock, lit walls, amber glass and warm neon', () => {
    const neon = mats.find(
      (m) => m instanceof THREE.MeshBasicMaterial && m.color.r > 1 && !m.transparent,
    ) as THREE.MeshBasicMaterial;
    expect(neon).toBeDefined();
    const warm = new THREE.Color(GATE_NEON);
    expect(warm.r).toBeGreaterThan(warm.g);
    expect(warm.g).toBeGreaterThan(warm.b);
    expect(neon.color.r).toBeGreaterThan(neon.color.b * 2);
    expect(mats.some((m) => m.transparent && (m as THREE.MeshStandardMaterial).opacity < 0.5)).toBe(
      true,
    );
    expect(mats.filter((m) => m instanceof THREE.MeshLambertMaterial).length).toBeGreaterThan(2);
  });

  it('reaches out to every town', () => {
    const box = new THREE.Box3().setFromObject(group);
    expect(box.min.x).toBeLessThan(-2600);
    expect(box.max.z).toBeGreaterThan(MARS_CRATER.z + MARS_CRATER.rim);
    expect(box.max.x).toBeGreaterThan(Math.max(...MARS_MESAS.map((m) => m.x)));
  });
});
