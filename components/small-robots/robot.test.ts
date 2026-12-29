import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GAITS, gaitOf } from '@/lib/art/small-gaits';
import {
  DEFAULT_SMALL,
  SMALL_ARMS,
  SMALL_BODIES,
  SMALL_FEET,
  SMALL_HATS,
  SMALL_HEADS,
  SMALL_LEGS,
  SMALL_LIGHTS,
  SMALL_PACKS,
  SMALL_ROBOTS,
  SMALL_WEAR,
  type SmallBuild,
} from '@/lib/art/small-robots';
import { type SmallView, smallRobot } from './robot';

const build = (b: Partial<SmallBuild> = {}) => smallRobot({ ...DEFAULT_SMALL, ...b }, null, false);
const box = (v: SmallView) => {
  v.group.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(v.group, true);
};
const triangles = (v: SmallView) => {
  let n = 0;
  v.group.traverse((o) => {
    if (o instanceof THREE.Mesh)
      n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  });
  return n;
};

describe('a small robot', () => {
  it.each(
    SMALL_ROBOTS.map((r) => [r.name, r.build] as const),
  )('puts %s on its feet, knee to chest high to you', (_, b) => {
    const v = smallRobot(b, null, false);
    v.show({ phase: 0, speed: 0, go: 0, t: 0 });
    const { min, max } = box(v);
    expect(min.y).toBeGreaterThan(-0.05);
    expect(min.y).toBeLessThan(0.05);
    expect(max.y).toBeGreaterThan(0.5);
    expect(max.y).toBeLessThan(1.75);
    expect(triangles(v)).toBeLessThan(60_000);
    v.dispose();
  });

  const lists = {
    head: SMALL_HEADS,
    hat: SMALL_HATS,
    body: SMALL_BODIES,
    arms: SMALL_ARMS,
    legs: SMALL_LEGS,
    feet: SMALL_FEET,
    pack: SMALL_PACKS,
    wear: SMALL_WEAR,
    light: SMALL_LIGHTS,
  };
  it.each(Object.entries(lists))('can be made with every %s', (key, list) => {
    for (const { id } of list) {
      const v = build({ [key]: id });
      expect(triangles(v), id).toBeGreaterThan(5000);
      const { min, max } = box(v);
      for (const n of [...min.toArray(), ...max.toArray()]) expect(Number.isFinite(n)).toBe(true);
      v.dispose();
    }
  });

  it('is finer on a computer than on a phone', () => {
    const [few, many] = [build(), smallRobot(DEFAULT_SMALL, null, true)];
    expect(triangles(many)).toBeGreaterThan(triangles(few) * 1.5);
  });

  it('has a lamp when it wears one', () => {
    expect(build({ hat: 'helmet' }).lamp).not.toBeNull();
    expect(build().lamp).toBeNull();
  });
});

describe('its walk', () => {
  it.each(GAITS.map((g) => g.id))('never comes apart in the %s', (walk) => {
    const v = build({ walk, pack: 'lantern', hat: 'candles' });
    const { pace } = gaitOf(walk);
    for (let i = 0; i < 12; i++) {
      v.show({ phase: i / 12, speed: pace * (1 + (i % 3)), go: 1, t: i * 0.2 });
      for (const [upper, lower, tip] of [...v.pieces.arms, ...v.pieces.legs]) {
        const [a, b] = [upper, lower].map((o) => o.position.distanceTo(lower.position));
        expect(a).toBeLessThan(0.3);
        expect(b).toBe(0);
        expect(lower.position.distanceTo(tip.position)).toBeLessThan(0.3);
      }
    }
    v.dispose();
  });

  it('puts its feet on the ground there is', () => {
    const v = build({ walk: 'march' });
    const at = { phase: 0, speed: 0, go: 0, t: 0 };
    v.show(at);
    const flat = v.pieces.legs[0][2].position.y;
    v.show(at, () => 0.1);
    expect(v.pieces.legs[0][2].position.y).toBeCloseTo(flat + 0.1, 2);
    expect(v.pieces.body.position.y).toBeGreaterThan(0.4);
  });
});
