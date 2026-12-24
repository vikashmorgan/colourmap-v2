import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { MARS_GROUND } from '@/lib/art/space';
import { courseAt, rallyFloor } from '@/lib/art/space-rally-land';
import { Dust, flagCloth, flagShape, LongShadow, TRACK_POINTS, Tracks } from './rally-fx';

const c = courseAt(300);
const V = () => new THREE.Vector3();

describe('dust', () => {
  it('hangs for its life and then is gone', () => {
    const d = new Dust(20);
    expect(d.live).toBe(0);
    d.puff(V(), V(), 3, 1);
    d.puff(V(), V(), 3, 2, 'spray');
    expect(d.live).toBe(2);
    d.update(1.5, 800);
    expect(d.live).toBe(1);
    d.clear();
    expect(d.live).toBe(0);
  });

  it('uses its oldest puffs again and never grows', () => {
    const d = new Dust(5);
    for (let i = 0; i < 12; i++) d.puff(V(), V(), 3, 9);
    expect(d.live).toBe(5);
  });
});

describe('tracks', () => {
  const shown = (t: Tracks) =>
    Array.from(t.mesh.geometry.getAttribute('aShow').array).filter((v) => v > 0.05).length;
  const roll = (t: Tracks, n: number, down = true) => {
    for (let i = 0; i < n; i++)
      t.update(c.x + Math.sin(c.yaw) * i * 6, c.z + Math.cos(c.yaw) * i * 6, c.yaw, down, 0.05);
  };

  it('are pressed in the sand behind the wheels, up to a length', () => {
    const t = new Tracks(1.6, 0.24);
    roll(t, 20);
    expect(t.marked).toBe(19);
    expect(shown(t)).toBeGreaterThan(20);
    const p = t.mesh.geometry.getAttribute('position');
    expect(p.getY(0)).toBeCloseTo(MARS_GROUND + rallyFloor(p.getX(0), p.getZ(0)) + 0.14, 1);
    expect(p.count).toBe(TRACK_POINTS * 2);
  });

  it('leave nothing while you fly', () => {
    const t = new Tracks(1.6, 0.24);
    roll(t, 20, false);
    expect(shown(t)).toBe(0);
  });
});

it('throws a long shadow away from the sun, further off the higher you are', () => {
  const s = new LongShadow(4, 6, 2);
  const mid = (y: number) => {
    s.update(c.x, MARS_GROUND + rallyFloor(c.x, c.z) + y, c.z, c.yaw);
    s.mesh.geometry.computeBoundingBox();
    return (s.mesh.geometry.boundingBox as THREE.Box3).getCenter(V()).sub(V().set(c.x, 0, c.z));
  };
  const low = mid(0);
  expect(low.x * MARS_LIGHT[0] + low.z * MARS_LIGHT[2]).toBeLessThan(0);
  const high = mid(8);
  expect(Math.hypot(high.x, high.z)).toBeGreaterThan(Math.hypot(low.x, low.z));
});

it('hangs the flag from its pole, seen from both sides', () => {
  const g = flagShape();
  g.computeBoundingBox();
  expect(g.boundingBox?.min.x).toBeCloseTo(0);
  expect(flagCloth({ value: 0 }).side).toBe(THREE.DoubleSide);
});
