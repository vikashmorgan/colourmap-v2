import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { rebelRobot } from '@/components/mothership/rebel-robot';
import { comrade, MILITIA } from './militia';
import { MINERS } from './miners';

const partsOf = (root: THREE.Object3D) => {
  const parts: string[] = [];
  let whole = true;
  root.traverse((o) => {
    if (o.userData.part) parts.push(o.userData.part);
    if (o instanceof THREE.Mesh)
      whole &&= Array.from(o.geometry.attributes.position.array as Float32Array).every(
        Number.isFinite,
      );
  });
  return { parts, whole };
};

describe('miners who took up arms', () => {
  it.each(Object.entries(MILITIA))('%s wears a soldier coat and carries his pick', (_, choice) => {
    const d = rebelRobot('plain', null, choice, false);
    expect(() => d.sway(1, 1)).not.toThrow();
    const { parts, whole } = partsOf(d.root);
    expect(whole).toBe(true);
    expect(parts).toContain('pickaxe');
    expect(parts.some((p) => p.startsWith('army '))).toBe(true);
  });

  it('ties a red scarf on a miner, who still moves as he did', () => {
    const red = rebelRobot('plain', null, comrade(MINERS.hardhat), false);
    const plain = rebelRobot('plain', null, MINERS.hardhat, false);
    expect(partsOf(red.root).parts.length).toBeGreaterThan(partsOf(plain.root).parts.length);
    red.sway(1, 1);
    plain.sway(1, 1);
    expect(red.arms[1].group.rotation.x).toBeCloseTo(plain.arms[1].group.rotation.x);
  });
});
