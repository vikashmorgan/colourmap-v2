import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { RING, RING_SIDE } from '@/lib/art/space-outposts';
import { copperSkin, Forge } from './copper';
import { bodyOut, DECKS, facing, metalCore } from './metal-core';

const TAU = Math.PI * 2;

describe('the metal heart of the ring mine', () => {
  const f = new Forge();
  metalCore(f, RING_SIDE);
  const built = f.finish(new THREE.Vector3(0, 1, 0), [], f.spills, copperSkin());
  const corners: THREE.Vector3[] = [];
  built.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const p = o.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) corners.push(new THREE.Vector3().fromBufferAttribute(p, i));
  });

  it('is one body: every deck starts where the one below it ends', () => {
    for (let i = 1; i < DECKS.length; i++) expect(DECKS[i].y0).toBe(DECKS[i - 1].y1);
  });

  it('is about the size of the rock it stands in for', () => {
    const far = Math.max(...corners.map((c) => c.length()));
    expect(far).toBeGreaterThan(RING.rock * 0.95);
    expect(far).toBeLessThan(RING.rock * 1.25);
  });

  it('stays behind the flat side the domes stand on', () => {
    const n = new THREE.Vector3(...RING_SIDE.n);
    expect(Math.max(...corners.map((c) => c.dot(n)))).toBeLessThan(RING_SIDE.h);
  });

  it('meets all four arms at the same distance', () => {
    for (let i = 0; i < 4; i++)
      expect(bodyOut(TAU / 8 + (i * TAU) / 4, 0, RING_SIDE)).toBeCloseTo(94, 5);
  });

  it('turns the same way as the Forge does', () => {
    const [x, z] = facing(TAU / 4);
    expect(x).toBeCloseTo(0, 5);
    expect(z).toBeCloseTo(-1, 5);
  });

  it('has warm windows, and lamps too soft to outshine the domes', () => {
    let lit = false;
    built.traverse((o) => {
      if (o.userData.light) lit = true;
    });
    expect(lit).toBe(true);
    expect(f.spills.length).toBeGreaterThan(5);
    for (const s of f.spills) {
      expect(s.power).toBeLessThanOrEqual(1);
      expect(s.halo).toBe(0);
    }
  });
});
