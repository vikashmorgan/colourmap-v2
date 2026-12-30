import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { posed } from '@/components/jazz/folk';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import {
  COLONELS,
  GENERAL,
  GUARDS,
  OFFICERS,
  OPERATORS,
  PLAYERS,
  palmDown,
  SALUTE,
  SCIENTISTS,
  SOLDIERS,
  WORKERS,
} from './crew';

describe('the people of the communist halls', () => {
  it('salutes with the right hand up at the brow and the left one down', () => {
    const [left, right] = SALUTE.hands ?? [];
    expect(right?.[1]).toBeGreaterThan(1.6);
    expect(right?.[0]).toBeLessThan(0);
    expect(left?.[1]).toBeLessThan(1);
  });

  // Asked 2026-12-29: "make sure the hand they bring up is in the right sense. I feel like it's inverted".
  it('salutes with the palm down, the thumb behind, the fingers toward the brow', () => {
    const body = rebelRobot('plain', null, { ...SOLDIERS[0], flat: true }, false);
    posed(body, SALUTE);
    palmDown(body);
    body.root.updateMatrixWorld(true);
    const { tip } = body.arms[1];
    const way = (x: number, y: number, z: number) =>
      new THREE.Vector3(x, y, z).transformDirection(tip.matrixWorld);
    expect(way(1, 0, 0).y).toBeLessThan(-0.6);
    expect(way(0, 0, 1).z).toBeLessThan(-0.6);
    const fingers = way(0, -1, 0);
    expect(fingers.x).toBeGreaterThan(0.6);
    expect(fingers.y).toBeGreaterThan(0);
    // The ends of the fingers: beside his eye, not over it.
    const end = tip.localToWorld(new THREE.Vector3(0, -0.2, 0));
    expect(end.x).toBeLessThan(-0.08);
    expect(end.y).toBeGreaterThan(1.8);
  });

  // Asked 2026-12-30: "all the Russian guys should have a big red star on the back of their jackets".
  it('gives everybody the red star on his back', () => {
    const all = [SOLDIERS, GUARDS, OFFICERS, WORKERS, COLONELS, SCIENTISTS, PLAYERS, OPERATORS];
    for (const c of [...all.flat(), GENERAL]) expect(c.star).toBe('back');
  });

  it('dresses soldiers, guards and officers in the army clothes', () => {
    for (const c of [...SOLDIERS, ...GUARDS, ...OFFICERS]) expect(c.army).toBeTruthy();
    expect(WORKERS.length).toBeGreaterThan(5);
  });
});
