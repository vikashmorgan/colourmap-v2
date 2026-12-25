import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DOOR_R, DOOR_UP } from '@/lib/art/jungle-land';
import { doorMouth, doorStone, hyperPassage } from './jungle-door';
import { Yard } from './jungle-stone';

describe('the door', () => {
  it('stands round its way through, which is open from front to back', () => {
    const y = new Yard();
    doorStone(y);
    const { group } = y.finish();
    group.updateMatrixWorld(true);
    group.traverse((o) => {
      if (o instanceof THREE.Mesh) (o.material as THREE.Material).side = THREE.DoubleSide;
    });
    const solid = (x: number, up: number) =>
      new THREE.Raycaster(
        new THREE.Vector3(x, DOOR_UP + up, 200),
        new THREE.Vector3(0, 0, -1),
      ).intersectObject(group).length > 0;
    for (const [x, up] of [
      [0, 0],
      [DOOR_R * 0.7, 0],
      [-DOOR_R * 0.6, DOOR_R * 0.4],
      [0, DOOR_R * 0.7],
    ])
      expect(solid(x, up)).toBe(false);
    expect(solid(84, 0)).toBe(true);
    expect(solid(0, 88)).toBe(true);
  });

  it('glows with the colours of the side it leads to', () => {
    const colour = (to: 'jungle' | 'desert') => {
      let c = '';
      doorMouth(to).group.traverse((o) => {
        if (o.userData.mouth)
          c = (
            (o as THREE.Mesh).material as THREE.ShaderMaterial
          ).uniforms.uBody.value.getHexString();
      });
      return c;
    };
    expect(colour('jungle')).not.toBe(colour('desert'));
  });
});

describe('the hyperspeed passage', () => {
  it('shows only while you ride, and turns into the colours of where you are going', () => {
    const p = hyperPassage();
    p.toward = 'jungle';
    p.update(10, 0);
    expect(p.group.visible).toBe(false);
    p.update(10.1, 1);
    expect(p.group.visible).toBe(true);
    const body = () => {
      let c = new THREE.Color();
      p.group.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
        if (m?.uniforms?.uBody) c = (m.uniforms.uBody.value as THREE.Color).clone();
      });
      return c;
    };
    const start = body();
    for (let t = 10.1; t < 13; t += 0.1) p.update(t, 1);
    const end = body();
    // Out of the desert's orange, into the jungle's green gold.
    expect(end.g / end.r).toBeGreaterThan((start.g / start.r) * 1.2);
    expect(p.group.userData.tunnel).toBe(true);
  });
});
