import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { CHEST, HEAD, LIMBS } from '@/components/tower/robots';
import { Bodyguard, dutyAt, GUARDS, type Guard, ROUND, ROUND_LONG } from './bodyguards';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });
const skin = (g: Bodyguard) => g.group.children[0] as THREE.SkinnedMesh;
const LEFT = LIMBS + 2;
const RIGHT = LIMBS + 5;

describe('a bodyguard’s round', () => {
  it('is watching, listening and reporting, always wholly one or on the way to the next', () => {
    const most = { watch: 0, listen: 0, report: 0 };
    for (let t = 0; t < ROUND_LONG; t += 0.05) {
      const d = dutyAt(t);
      expect(d.watch + d.listen + d.report).toBeCloseTo(1, 9);
      for (const k of ['watch', 'listen', 'report'] as const) most[k] = Math.max(most[k], d[k]);
    }
    expect(most).toEqual({ watch: 1, listen: 1, report: 1 });
  });

  it('goes round without a jump, before zero too', () => {
    for (let t = -ROUND_LONG; t < ROUND_LONG * 2; t += 0.02) {
      const [a, b] = [dutyAt(t), dutyAt(t + 0.02)];
      expect(Math.abs(a.watch - b.watch)).toBeLessThan(0.05);
      expect(Math.abs(a.report - b.report)).toBeLessThan(0.05);
    }
    expect(dutyAt(0)).toEqual(dutyAt(ROUND_LONG));
    expect(ROUND[0][0]).toBe('watch');
  });
});

describe('the bodyguards', () => {
  const men = {} as Record<Guard, Bodyguard>;
  beforeAll(() => {
    for (const w of GUARDS) men[w] = new Bodyguard(w, null, 0.4);
  });
  afterAll(() => {
    for (const w of GUARDS) men[w].dispose();
  });

  it.each(GUARDS)('%s is light enough for a crowd, and whole', (w) => {
    expect(men[w].robot.triangles).toBeGreaterThan(20_000);
    expect(men[w].robot.triangles).toBeLessThan(100_000);
    const p = skin(men[w]).geometry.getAttribute('position');
    for (let i = 0; i < p.count; i += 53)
      expect(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))).toBe(true);
  });

  it.each(GUARDS)('%s has two fingers at his right ear when he listens, his head bent', (w) => {
    const { bones } = men[w].robot;
    const up = () => new THREE.Vector3(0, 1, 0).applyQuaternion(bones[HEAD].quaternion);
    men[w].hold('watch');
    expect(bones[RIGHT].position.y).toBeLessThan(1.1);
    expect(bones[LEFT].position.distanceTo(bones[RIGHT].position)).toBeLessThan(0.25);
    const straight = up().y;
    men[w].hold('listen');
    // Down, and to the side of the hand.
    expect(up().z).toBeGreaterThan(0.2);
    expect(up().x).toBeLessThan(-0.1);
    expect(up().y).toBeLessThan(straight);
    const big = w === 'broad' || w === 'crocodile' ? 1.5 : 1.18;
    const tips = new THREE.Vector3(0, 0.024, 0.196)
      .multiplyScalar(big)
      .applyQuaternion(bones[RIGHT].quaternion)
      .add(bones[RIGHT].position)
      .sub(bones[HEAD].position)
      .applyQuaternion(bones[HEAD].quaternion.clone().invert());
    expect(tips.x).toBeLessThan(-0.08);
    expect(tips.x).toBeGreaterThan(-0.32);
    expect(tips.y).toBeGreaterThan(0.1);
    expect(tips.y).toBeLessThan(0.32);
    expect(Math.abs(tips.z)).toBeLessThan(0.12);
  });

  it('brings his left cuff up to speak, the right hand still at the ear', () => {
    const { bones } = men.agent.robot;
    men.agent.hold('listen');
    const low = bones[LEFT].position.y;
    men.agent.hold('report');
    expect(bones[LEFT].position.y).toBeGreaterThan(low + 0.4);
    expect(bones[RIGHT].position.y).toBeGreaterThan(bones[CHEST].position.y + 0.4);
  });

  it('turns his head to you when you are near', () => {
    const g = men.pale;
    const way = () => new THREE.Vector3(0, 0, 1).applyQuaternion(g.robot.bones[HEAD].quaternion).x;
    for (let i = 0; i < 90; i++) g.update(1, 0.8, 1 / 30);
    expect(way()).toBeGreaterThan(0.5);
    for (let i = 0; i < 90; i++) g.update(1, -0.8, 1 / 30);
    expect(way()).toBeLessThan(-0.5);
  });

  it('is lighter still for a phone', () => {
    const g = new Bodyguard('crocodile', null, 0.3);
    expect(g.robot.triangles).toBeLessThan(50_000);
    g.dispose();
  });

  it('shares the shape of two of a kind', () => {
    const two = new Bodyguard('agent', null, 0.4, 5, men.agent);
    expect(skin(two).geometry).toBe(skin(men.agent).geometry);
    expect(two.robot.bones[0]).not.toBe(men.agent.robot.bones[0]);
  });
});
