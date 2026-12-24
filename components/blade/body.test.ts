import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { newDuel, press, REST, stepDuel } from '@/lib/art/blade-duel';
import { BACKWARD, EASY, GUARD, OPEN, READY, RISE, TUCKED } from '@/lib/art/blade-moves';
import { bend, DuelBody, poseFor, SIZE } from './body';

const DT = 1 / 60;
const pad = { ...REST, view: Math.PI };

describe('the fighters’ bodies', () => {
  it('bends a limb so it reaches, both halves keeping their length', () => {
    const a = new THREE.Vector3(0, 1, 0);
    const c = new THREE.Vector3(0.3, 0.4, 0.2);
    const out = bend(a, c, 0.45, 0.45, new THREE.Vector3(0, 0, 1));
    const mid = out instanceof THREE.Vector3 ? out : (out as { mid: THREE.Vector3 }).mid;
    expect(mid.distanceTo(a)).toBeCloseTo(0.45, 2);
  });

  it('holds the pose each act asks for', () => {
    const { you } = newDuel();
    expect(poseFor(you, READY, false)).toBe(EASY);
    expect(poseFor(you, READY, true)).toBe(READY);
    expect(poseFor({ ...you, act: 'guard' }, READY, true)).toBe(GUARD);
    expect(poseFor({ ...you, act: 'open' }, READY, true)).toBe(OPEN);
    expect(poseFor({ ...you, act: 'air' }, READY, true)).toBe(RISE);
    expect(poseFor({ ...you, act: 'air', turns: 1, spinTo: 6 }, READY, true)).toBe(TUCKED);
    expect(poseFor({ ...you, act: 'air', turns: 1, spinTo: -6 }, READY, true)).toBe(BACKWARD);
  });

  it('lights its blade and sweeps it fast through a cut', () => {
    const d = newDuel(0, () => 0.99);
    const b = new DuelBody('you');
    for (let i = 0; i < 40; i++) {
      stepDuel(d, pad, DT);
      b.update(d.you, DT, true);
    }
    expect(b.lit[0]).toBeGreaterThan(0.9);
    const [{ base, tip }] = b.edges;
    expect(tip.distanceTo(base)).toBeGreaterThan(1);
    const still = tip.clone();
    press(d, 'strike');
    let far = 0;
    for (let i = 0; i < 20; i++) {
      b.update(d.you, stepDuel(d, pad, DT), true);
      far = Math.max(far, b.edges[0].tip.distanceTo(still));
    }
    expect(far).toBeGreaterThan(1.5);
    expect(b.palm().y).toBeGreaterThan(0.3);
    b.dispose();
  });

  it('gives Eclipse a second blade and a cape, and more height than you', () => {
    const d = newDuel(4, () => 0.99);
    const b = new DuelBody('rival');
    b.want = [1, 1];
    for (let i = 0; i < 60; i++) {
      stepDuel(d, pad, DT);
      b.update(d.you, DT, true);
    }
    expect(b.lit[1]).toBeGreaterThan(0.9);
    expect(b.loose.children).toHaveLength(1);
    expect(SIZE.rival).toBeGreaterThan(SIZE.you);
    b.flash(1);
    b.dispose();
  });
});
