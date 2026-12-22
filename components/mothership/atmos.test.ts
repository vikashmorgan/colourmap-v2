import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { HOLO_SHIPS, holoProjection, holoSaturn, lightShaft, motes } from './atmos';

describe('mothership air', () => {
  it('a light shaft is additive, faint and fades to nothing at the floor', () => {
    const s = lightShaft('#ffb070', 1, 8, 20, 0.07);
    const mat = s.material as THREE.MeshBasicMaterial;
    expect(s.userData.shaft).toBe(true);
    expect(mat.blending).toBe(THREE.AdditiveBlending);
    expect(mat.opacity).toBeCloseTo(0.07);
    const pos = s.geometry.attributes.position;
    const col = s.geometry.attributes.color;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) === -10) expect(col.getX(i)).toBe(0);
      if (pos.getY(i) === 10) expect(col.getX(i)).toBe(1);
    }
  });

  it('dust stays inside its box while it drifts and rises', () => {
    const m = motes(200, [10, 6, 10], '#fff', 0.1, 2);
    expect(m.points.userData.motes).toBe(200);
    const pos = m.points.geometry.attributes.position;
    const before = pos.getY(0);
    m.update(2);
    expect(pos.getY(0)).not.toBe(before);
    for (let i = 0; i < 200; i++) {
      expect(Math.abs(pos.getX(i))).toBeLessThanOrEqual(5.8);
      expect(pos.getY(i)).toBeGreaterThanOrEqual(0);
      expect(pos.getY(i)).toBeLessThan(6);
    }
  });

  it('the holo projection rings climb and fade out at the top', () => {
    const h = holoProjection('#ffa860', 5, 9);
    expect(h.group.userData.holoProjection).toBe(true);
    expect(h.rings).toHaveLength(3);
    h.update(0);
    expect(h.rings[0].position.y).toBe(0);
    expect((h.rings[0].material as THREE.MeshBasicMaterial).opacity).toBeCloseTo(0);
    h.update(1);
    expect(h.rings[0].position.y).toBeGreaterThan(0);
    expect((h.rings[0].material as THREE.MeshBasicMaterial).opacity).toBeGreaterThan(0.3);
  });

  it('can leave out the climbing rings', () => {
    const h = holoProjection('#ffa860', 5, 9, 0);
    expect(h.rings).toHaveLength(0);
    h.update(1);
  });

  it('shows a Saturn of light with ships circling it, turning slowly', () => {
    const h = holoSaturn('#ffa860');
    expect(h.group.userData.holoSaturn).toBe(true);
    let planet = false;
    let ring = false;
    h.group.traverse((o) => {
      if (o.userData.planet) planet = true;
      if (o.userData.ring) ring = true;
    });
    expect(planet && ring).toBe(true);
    expect(h.ships).toHaveLength(HOLO_SHIPS);
    h.update(0);
    const at = h.ships[0].position.clone();
    h.update(2);
    expect(h.ships[0].position.distanceTo(at)).toBeGreaterThan(0.5);
    // Each ship keeps to its lane, round the planet.
    expect(h.ships[0].position.length()).toBeGreaterThan(8);
  });
});
