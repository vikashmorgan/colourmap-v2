import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FORCE } from '@/lib/art/duel-arenas';
import { BOWLS, BOX, inBox, MARKET, SHAFT, TUNNEL } from '@/lib/art/miners-pit';
import { mineArena } from './arena-mine';

const triangles = (o: THREE.Object3D) => {
  let n = 0;
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    const { index, attributes } = m.geometry;
    const own = (index ? index.count : attributes.position.count) / 3;
    n += own * (m instanceof THREE.InstancedMesh ? m.count : 1);
  });
  return n;
};

describe('the Miners’ Market', () => {
  const view = mineArena();
  view.group.updateMatrixWorld(true);
  const pit = view.stage.getObjectByName('pit') as THREE.Mesh;
  const meet = (from: THREE.Vector3, way: [number, number, number], far = 60) =>
    new THREE.Raycaster(from, new THREE.Vector3(...way), 0, far).intersectObject(pit)[0];

  it('keeps the sun off the guests of honour with cloth over their heads', () => {
    for (const x of [-2.5, 0, 2.5]) {
      const [px, pz] = inBox(x, 2.1);
      const over = meet(new THREE.Vector3(px, BOX.y + 2, pz), [0, 1, 0], 4);
      expect(over).toBeDefined();
    }
  });

  it('seats people all round, facing a ring they stay out of', () => {
    const crowd = view.stage.getObjectByName('crowd') as THREE.InstancedMesh;
    expect(crowd.count).toBeGreaterThan(200);
    const m = new THREE.Matrix4();
    const at = new THREE.Vector3();
    for (let i = 0; i < crowd.count; i++) {
      crowd.getMatrixAt(i, m);
      at.setFromMatrixPosition(m);
      expect(Math.hypot(at.x, at.z)).toBeGreaterThan(22);
      const face = new THREE.Vector3(0, 0, 1).transformDirection(m);
      expect(face.dot(at.clone().setY(0).normalize())).toBeLessThan(-0.95);
    }
  });

  it('leaves the way behind you open to the tunnel, inside its timbers', () => {
    for (const x of [-TUNNEL.wide / 2 + 0.1, 0, TUNNEL.wide / 2 - 0.1])
      expect(meet(new THREE.Vector3(x, 1.6, TUNNEL.railsStop), [0, 0, 1], SHAFT.r - 15)).toBe(
        undefined,
      );
  });

  it('has a market higher than the seats, lit by lamps', () => {
    pit.geometry.computeBoundingBox();
    expect(pit.geometry.boundingBox?.max.y).toBeGreaterThan(MARKET.y + MARKET.storey * 2);
    const lamp = pit.geometry.getAttribute('aLamp').array as Float32Array;
    expect(lamp.filter((v) => v > 0.3).length).toBeGreaterThan(200);
    expect(lamp.every((v) => Number.isFinite(v) && v >= 0)).toBe(true);
  });

  it('has fires that light whoever comes near them, and nobody in the middle', () => {
    const lights: THREE.PointLight[] = [];
    view.stage.traverse((o) => {
      if (o instanceof THREE.PointLight) lights.push(o);
    });
    const at = (p: [number, number]) => {
      view.feel?.([{ at: p, vel: [0, 0] }], [], 1 / 60);
      return lights.map((l) => l.intensity);
    };
    const middle = at([0, 0]);
    const [x, z] = BOWLS[0];
    const beside = at([x * 0.84, z * 0.84]);
    expect(beside.some((v, i) => v > middle[i] + 5)).toBe(true);
    expect(at([0, 0])).toEqual(middle);
  });

  it('shoots the red up where it is told', () => {
    view.force([3, -4], FORCE.mine.wind + 0.3);
    const there: THREE.Object3D[] = [];
    view.stage.traverseVisible((o) => {
      if (o.position.x === 3 && o.position.z === -4) there.push(o);
    });
    expect(there.length).toBeGreaterThan(0);
    view.force([3, -4], FORCE.mine.over + 1);
    for (const o of there) expect(o.visible).toBe(false);
  });

  it('has a lighter copy for phones', () => {
    const small = mineArena(true);
    expect(triangles(small.group)).toBeLessThan(triangles(view.group) * 0.65);
    small.dispose();
  });
});
