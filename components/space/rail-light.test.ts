import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { RAIL_PIERS, RAIL_TRAINS, railAt, TRAIN_HALF, trainAt } from '@/lib/art/mars-rail';
import { NEAR_TRAINS, railLight } from './rail-light';

const view = railLight();
const one = (key: string) => {
  let found: THREE.Object3D | null = null;
  view.group.traverse((o) => {
    if (o.userData[key]) found = o;
  });
  return found as unknown as THREE.Mesh;
};

describe('the light of the railway', () => {
  it('lines both edges of the deck and both legs of every pier', () => {
    expect(one('lines').userData.lines).toBe(2 + RAIL_PIERS.length * 2);
  });

  it('tells the lines where every train is', () => {
    view.update(70);
    const u = (one('lines').material as THREE.ShaderMaterial).uniforms.uTrains.value as number[];
    expect(u).toEqual(RAIL_TRAINS.map((t) => trainAt(t, 70)));
  });

  it('starts each beam at the nose of its train, pointing the way it runs', () => {
    view.update(70);
    const beam = one('beams') as THREE.InstancedMesh;
    const m = new THREE.Matrix4();
    RAIL_TRAINS.forEach((train, k) => {
      beam.getMatrixAt(k, m);
      const from = new THREE.Vector3(0, 0, 0).applyMatrix4(m);
      const to = new THREE.Vector3(40, 0, 0).applyMatrix4(m);
      const nose = trainAt(train, 70) + train.way * TRAIN_HALF;
      const on = new THREE.Vector3(...railAt(nose + train.way * 40));
      expect(from.distanceTo(new THREE.Vector3(...railAt(nose)))).toBeLessThan(14);
      expect(to.distanceTo(on)).toBeLessThan(from.distanceTo(on));
    });
  });

  it('lights the copper from the trains nearest you', () => {
    const at = railAt(trainAt(RAIL_TRAINS[5], 20));
    view.update(20, new THREE.Vector3(...at));
    const tail = NEAR_TRAINS.uniforms.uTail.value[0];
    expect(tail.distanceTo(new THREE.Vector3(...at))).toBeLessThan(TRAIN_HALF + 30);
  });

  it('drops sparks from a running train, below the rails and falling', () => {
    view.update(70);
    const { position, aAge } = one('sparks').geometry.attributes;
    const live = Array.from({ length: aAge.count }, (_, i) => i).filter((i) => aAge.getX(i) < 1);
    expect(live.length).toBeGreaterThan(20);
    const old = live.filter((i) => aAge.getX(i) > 0.8).map((i) => position.getY(i));
    const young = live.filter((i) => aAge.getX(i) < 0.2).map((i) => position.getY(i));
    const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
    if (old.length && young.length) expect(mean(old)).toBeLessThan(mean(young));
  });
});
