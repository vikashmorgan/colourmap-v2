import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Recipe } from '@/components/robots/head';
import { COMRADES } from './comrades';
import { COSMONAUTS } from './cosmonauts';
import { type RobotChoice, rebelRobot } from './rebel-robot';

const stand = (choice: RobotChoice, fine = false) => {
  const d = rebelRobot('plain', null, choice, fine);
  d.root.updateMatrixWorld(true);
  return d;
};
const size = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o, true);
const wide = (o: THREE.Object3D) => size(o).getSize(new THREE.Vector3()).x;
function triangles(root: THREE.Object3D) {
  let n = 0;
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  });
  return n;
}
/** Without what is put on by hand: glasses, goggles, headphones, gloves. */
const plain = (choice: RobotChoice): RobotChoice => ({ ...choice, extra: undefined });

describe('the comrades', () => {
  it.each(Object.entries(COMRADES))('%s stands whole, and lighter on a phone', (_, choice) => {
    const d = stand(choice);
    const { min, max } = size(d.root);
    expect([...min.toArray(), ...max.toArray()].every(Number.isFinite)).toBe(true);
    expect(max.y - min.y).toBeGreaterThan(1.7);
    expect(triangles(d.root)).toBeLessThan(triangles(stand(choice, true).root) * 0.7);
  });

  it('has a radio operator whose headphones are wider than the biggest ears there are', () => {
    const operator = wide(stand(COMRADES.operator).head);
    expect(operator).toBeGreaterThan(wide(stand(plain(COMRADES.operator)).head) + 0.1);
    for (const ears of ['dome', 'cushion', 'cups', 'speaker'] as const) {
      const head = { ...(COMRADES.operator.head as Recipe), ears };
      expect(operator, ears).toBeGreaterThan(
        wide(stand({ ...plain(COMRADES.operator), head }).head),
      );
    }
  });

  it.each([
    'professor',
    'chemist',
    'chessWhite',
  ] as const)('%s wears glass before the eyes', (id) => {
    /** The nearest corner of everything clear on the head. */
    const glass = (choice: RobotChoice) => {
      const clear: THREE.Vector3[] = [];
      stand(choice).head.traverse((o) => {
        if (o instanceof THREE.Mesh && (o.material as THREE.Material).transparent)
          clear.push(size(o).max);
      });
      return clear;
    };
    const more = glass(COMRADES[id]).length - glass(plain(COMRADES[id])).length;
    expect(more).toBeGreaterThan(0);
    expect(Math.max(...glass(COMRADES[id]).map((v) => v.z))).toBeGreaterThan(0.1);
  });

  it('gives the chemist gloves up over the sleeves', () => {
    const arm = (choice: RobotChoice) => triangles(stand(choice).arms[0].low);
    expect(arm(COMRADES.chemist)).toBeGreaterThan(arm(plain(COMRADES.chemist)));
  });

  it('has two old cosmonauts who have taken the glass and the bottles off', () => {
    for (const old of [COMRADES.chessWhite, COMRADES.chessBlack]) {
      expect(old.army?.kind).toBe('cosmonaut');
      expect(old.dome).toBe(false);
      expect(old.pack).toBeUndefined();
    }
    expect(COSMONAUTS.first.dome).toBe(true);
  });
});
