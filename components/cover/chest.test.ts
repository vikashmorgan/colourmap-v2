import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Chest } from '@/lib/art/cover-fight';
import { CHEST } from '@/lib/art/cover-fight';
import { BIG, ChestView, laserGun, OPENS } from './chest';

describe('the iron chest', () => {
  it('lifts the gun out of itself and gives it into his hand', () => {
    const v = new ChestView(null, false);
    const hand = { at: v.over(1).add(new THREE.Vector3(1, 0, 1)), turn: new THREE.Quaternion() };
    const at = (state: Chest['state'], t: number) => {
      v.update(t, 1 / 30, { state, t }, hand);
      return v.gun.group;
    };
    expect(at('hums', 1).visible).toBe(false);
    const low = at('opens', 0.6).position.y;
    const high = at('opens', OPENS.goes).position.y;
    expect(high).toBeGreaterThan(low + 0.8);
    const last = at('opens', OPENS.held - 0.01);
    expect(last.visible).toBe(true);
    expect(last.position.distanceTo(hand.at)).toBeLessThan(0.05);
    expect(at('empty', 0).visible).toBe(false);
    // It is in his hand before the rules say so.
    expect(OPENS.held).toBeLessThan(CHEST.shows);
  });

  it('holds a bigger gun than the pistol, with its end ahead of the grip', () => {
    const g = laserGun(null, false);
    g.update(1, 0, 0);
    g.group.updateMatrixWorld(true);
    expect(g.tip.getWorldPosition(new THREE.Vector3()).length()).toBeGreaterThan(0.3);
    expect(BIG).toBeGreaterThan(1);
  });
});
