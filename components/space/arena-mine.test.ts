import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FLOOR_R, FORCE } from '@/lib/art/duel-arenas';
import { BRIDGE_END, mineArena } from './arena-mine';
import { aroundArena } from './duel-arenas';

describe('the Red Lake', () => {
  const view = mineArena();

  it('has a bridge whose far end lies in the rock of the pit', () => {
    const { group } = aroundArena('mine', null as unknown as THREE.WebGLRenderer);
    group.updateMatrixWorld(true);
    view.group.updateMatrixWorld(true);
    expect(BRIDGE_END).toBeGreaterThan(FLOOR_R + 20);
    // From over the bridge's end, the ground is met at the deck or above it.
    const end = view.stage.localToWorld(new THREE.Vector3(0, 0, BRIDGE_END + 3));
    const from = end.clone().setY(end.y + 400);
    const down = new THREE.Raycaster(from, new THREE.Vector3(0, -1, 0), 0, 402);
    const rock: THREE.Object3D[] = [];
    group.traverseVisible((o) => {
      if (o instanceof THREE.Mesh && !(o.material as THREE.Material).transparent) rock.push(o);
    });
    expect(down.intersectObjects(rock, false).length).toBeGreaterThan(0);
  }, 40_000);

  it('keeps its works moving and shoots the lake up where it is told', () => {
    const pose = () => {
      const out: number[] = [];
      view.group.traverse((o) => {
        out.push(o.position.y, o.scale.y, o.rotation.y, o.rotation.z);
      });
      return out;
    };
    view.step(1);
    const before = pose();
    view.step(3);
    expect(pose().filter((v, i) => Math.abs(v - before[i]) > 1e-3).length).toBeGreaterThan(3);
    view.force([3, -4], FORCE.mine.wind + 0.3);
    const there: THREE.Object3D[] = [];
    view.stage.traverseVisible((o) => {
      if (o.position.x === 3 && o.position.z === -4) there.push(o);
    });
    expect(there.length).toBeGreaterThan(0);
  });
});
