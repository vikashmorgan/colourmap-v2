import * as THREE from 'three';
import { expect, it } from 'vitest';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { MECHANIC } from './overall';

it('the mechanic wears his overall and his tools on his own bones', () => {
  const env = new THREE.Texture();
  const him = rebelRobot('plain', env, MECHANIC, false);
  const { extra: _, ...bare } = MECHANIC;
  const without = rebelRobot('plain', env, bare, false);
  const count = (o: THREE.Object3D) => {
    let n = 0;
    o.traverse((m) => {
      if (m instanceof THREE.Mesh) n += m.geometry.attributes.position.count;
    });
    return n;
  };
  // Sewn on his chest and arms, his tools on his hips: they move with him.
  for (const [a, b] of [
    [him.chest, without.chest],
    [him.arms[0].group, without.arms[0].group],
    [him.hips, without.hips],
  ])
    expect(count(a)).toBeGreaterThan(count(b));
});
