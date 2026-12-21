import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildRebel, REBEL_KINDS, REBEL_NAMES } from './rebels';

const height = (g: THREE.Object3D) =>
  new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()).y;

describe('the Rebels', () => {
  it('builds every kind, each with a name, standing a person tall', () => {
    for (const k of REBEL_KINDS) {
      const r = buildRebel(k);
      expect(REBEL_NAMES[k]).toBeTruthy();
      expect(r.kind).toBe(k);
      expect(height(r.group)).toBeGreaterThan(1.4);
      r.update(1, 1);
      r.update(2, 0);
      r.dispose();
    }
  });

  it('gives the Nomad an upright lance taller than he is', () => {
    const nomad = buildRebel('nomad');
    const hunter = buildRebel('hunter');
    expect(height(nomad.group)).toBeGreaterThan(height(hunter.group));
  });

  it('makes the glowing-ball Lantern the biggest, with its own light', () => {
    const ball = buildRebel('lanternBall');
    const visor = buildRebel('lanternVisor');
    expect(height(ball.group)).toBeGreaterThan(height(visor.group));
    let lights = 0;
    ball.group.traverse((o) => {
      if (o instanceof THREE.PointLight) lights++;
    });
    expect(lights).toBeGreaterThan(0);
  });

  it('gives the Lantern a rounded suit: air tanks on the back and no boxes above the boots', () => {
    const ball = buildRebel('lanternBall');
    let tanks = 0;
    let boxes = 0;
    ball.group.traverse((o) => {
      if (o.userData.tank) tanks++;
      if (o instanceof THREE.Mesh && o.geometry instanceof THREE.BoxGeometry) boxes++;
    });
    expect(tanks).toBe(2);
    expect(boxes).toBe(2);
  });
});
