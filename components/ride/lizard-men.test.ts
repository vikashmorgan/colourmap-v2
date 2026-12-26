import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FALL_TIME, type Foe } from '@/lib/art/lizard-ride';
import { buildLizardMan, cloak, lookOf } from './lizard-men';

const foe = (o: Partial<Foe> = {}): Foe => ({
  id: 1,
  kind: 'lizardman',
  pos: [0, 0],
  y: 2,
  hp: 9,
  yaw: 0,
  state: 'run',
  since: 0,
  side: 1,
  turnAt: 9,
  push: [0, 0],
  hurt: 0,
  ...o,
});
const floor = () => 2;

describe('a lizard man of the desert', () => {
  it('is one of four, and the chief is the chief', () => {
    expect(new Set([0, 1, 2, 3].map((i) => lookOf('lizardman', i))).size).toBe(4);
    expect(lookOf('lizardman', 4)).toBe(lookOf('lizardman', 0));
    expect(lookOf('chief', 2)).toBe('chief');
  });

  it('stands where the rules have it, turns, and sinks into the sand once it has fallen', () => {
    const v = buildLizardMan('lizardman', null, 0, false);
    v.update(0, foe({ pos: [3, 4], yaw: 1 }), floor, 0.1);
    expect(v.group.position.toArray()).toEqual([3, 2, 4]);
    expect(v.group.rotation.y).toBe(1);
    v.update(0.1, foe({ state: 'snap', since: 0.2 }), floor, 0.1);
    v.update(1, foe({ state: 'pop', since: FALL_TIME }), floor, 0.1);
    expect(v.group.position.y).toBeLessThan(1.5);
    v.dispose();
  });

  it('points at a place, and lets its arm down', () => {
    const v = buildLizardMan('chief', null, 0, false);
    let t = 0;
    const pose = () => {
      for (let i = 0; i < 40; i++) {
        t += 0.05;
        v.update(t, foe({ kind: 'chief' }), floor, 0.05);
      }
      const out: number[] = [];
      v.group.traverse((o) => out.push(o.rotation.x, o.rotation.y, o.rotation.z));
      return out;
    };
    const rest = pose();
    v.point([50, 50]);
    const way = pose();
    expect(way).not.toEqual(rest);
    v.dispose();
  });
});

it('leaves a torn cloak in the sand', () => {
  const c = cloak(1);
  expect(c.castShadow).toBe(true);
  const box = new THREE.Box3().setFromObject(c);
  expect(box.max.y - box.min.y).toBeGreaterThan(0.7);
});
