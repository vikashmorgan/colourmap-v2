import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DUNE_KETTLES, eaglesAt } from '@/lib/art/mars-eagles';
import { MARS_GROUND } from '@/lib/art/space';
import { AIR } from './mars-air';
import { eagleBody, marsEagles } from './mars-eagles';

describe('the eagles, drawn', () => {
  it('are two wide, alike on both sides, longer in the wing than in the body', () => {
    const g = eagleBody();
    expect(Array.from(g.attributes.position.array).every(Number.isFinite)).toBe(true);
    expect(Array.from(g.attributes.normal.array).every(Number.isFinite)).toBe(true);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox as THREE.Box3;
    expect(max.x).toBeCloseTo(1, 1);
    expect(min.x).toBeCloseTo(-max.x, 3);
    expect(max.z - min.z).toBeLessThan(1);
    // Its beak is ahead.
    expect(max.z).toBeGreaterThan(0.4);
  });

  it('fly where they should, facing ahead, the inner wing down', () => {
    const view = marsEagles(DUNE_KETTLES);
    view.update(31);
    const es = eaglesAt(DUNE_KETTLES, 31);
    expect(view.mesh.count).toBe(es.length);
    const m = new THREE.Matrix4();
    es.forEach((e, i) => {
      view.mesh.getMatrixAt(i, m);
      const at = new THREE.Vector3().setFromMatrixPosition(m);
      expect(at.y).toBeCloseTo(MARS_GROUND + e.y, 2);
      const tip = (x: number) => new THREE.Vector3(x, 0, 0).applyMatrix4(m);
      const beak = new THREE.Vector3(0, 0, 1).applyMatrix4(m).sub(at).normalize();
      expect(beak.x).toBeCloseTo(Math.sin(e.yaw), 3);
      expect(beak.z).toBeCloseTo(Math.cos(e.yaw), 3);
      expect(tip(1).distanceTo(tip(-1))).toBeCloseTo(e.span, 2);
      // +x is its left. A growing angle is a turn to the left, so that wing is the low one.
      expect(Math.sign(tip(-1).y - tip(1).y)).toBe(Math.sign(e.bank));
    });
  });

  it('are lit and hidden by the one air of Mars', () => {
    const { uniforms } = marsEagles(DUNE_KETTLES).mesh.material as THREE.ShaderMaterial;
    expect(uniforms.uAirT).toBe(AIR.uAirT);
    expect(uniforms.uSun).toBe(AIR.uSun);
  });
});
