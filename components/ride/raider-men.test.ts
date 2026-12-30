import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Foe } from '@/lib/art/lizard-ride';
import { newRaider, PISTOL, type RaiderKind } from '@/lib/art/raiders';
import { buildRaiderMan, lying, raiderLook } from './raider-men';

const foe = (kind: RaiderKind, more: Partial<Foe> = {}): Foe => ({
  id: 1,
  kind,
  pos: [3, 4],
  y: 2,
  hp: 10,
  yaw: 0,
  state: 'run',
  since: 0,
  side: 1,
  turnAt: 1,
  push: [0, 0],
  hurt: 0,
  raider: newRaider(),
  ...more,
});
const show = (kind: RaiderKind, c: Foe) => {
  const v = buildRaiderMan(kind, null, 0, false);
  for (let i = 0; i < 30; i++) v.update(i / 60, c, () => 2, 1 / 60);
  v.group.updateMatrixWorld(true);
  return v;
};

describe('a Scavenger who comes at you', () => {
  it('has something else in his hands than the one beside him', () => {
    expect(new Set([0, 1, 2, 3].map((i) => raiderLook('scavenger', i))).size).toBe(4);
    expect(raiderLook('treads', 5)).toBe('treads');
  });

  it('stands on the ground, and lies on it when he is down', () => {
    const up = show('scavenger', foe('scavenger'));
    const head = up.body.head();
    expect(head.y).toBeGreaterThan(3.4);
    const down = show('scavenger', foe('scavenger', { state: 'pop', since: 1 }));
    expect(down.body.head().y).toBeLessThan(2.9);
    up.dispose();
    down.dispose();
  });

  it('gets up at the end of lying there', () => {
    const floored = { state: 'back' as const, raider: { ...newRaider(), act: 'floored' as const } };
    expect(lying({ ...floored, since: 0.5 })).toBe(1);
    expect(lying({ ...floored, since: 2.6 })).toBeCloseTo(0);
  });

  it('shows the line of his gun before it goes off, along his arm', () => {
    const c = foe('gunner', { state: 'snap', since: PISTOL.aim * 0.9 });
    if (c.raider) c.raider.act = 'aim';
    const v = show('gunner', c);
    const line = v.group.getObjectByName('aim') as THREE.Mesh;
    expect(line.visible).toBe(true);
    const tip = v.body.muzzle() as THREE.Vector3;
    const at = line.getWorldPosition(new THREE.Vector3());
    expect(Math.abs(tip.y - at.y)).toBeLessThan(0.25);
    expect(tip.z).toBeGreaterThan(c.pos[1] + 0.6);
    if (c.raider) c.raider.act = 'come';
    v.update(1, c, () => 2, 1 / 60);
    expect(line.visible).toBe(false);
    v.dispose();
  });
});
