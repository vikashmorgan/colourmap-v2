import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { alienTone } from './worn';

describe('an alien in somebody else’s clothes', () => {
  const v = rebelRobot('plain', null, { alien: 'pine', groovy: 'sheepskin', cut: 'boots' }, false);
  const flesh = (on: THREE.Object3D) =>
    on.children.filter((c) => c.userData.part === 'alien') as THREE.Mesh[];

  it('has flesh where a robot has plates: head, chest and both arms, in one skin', () => {
    const all = [v.head, v.chest, ...v.arms.flatMap((a) => [a.group, a.low, a.tip])].map(flesh);
    for (const l of all) expect(l).toHaveLength(1);
    expect(new Set(all.flat().map((m) => m.material)).size).toBe(1);
  });

  it('has no other head, and no robot’s hands', () => {
    expect(v.head.children).toHaveLength(1);
    for (const { tip } of v.arms)
      expect(tip.children.filter((c) => c instanceof THREE.Mesh)).toHaveLength(1);
  });

  it('can hold something in the right hand', () => {
    expect(v.fist.parent).toBe(v.arms[1].tip);
    expect(() => v.sway(1, 0.5)).not.toThrow();
  });

  it('gives its clothes the colours of its skin', () => {
    expect(alienTone('goblin')).toMatchObject({ plate: '#2f74c4', painted: true });
  });
});
