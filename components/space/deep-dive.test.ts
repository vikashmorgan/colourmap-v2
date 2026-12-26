import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { COIL, DIVE_SWAP, DIVE_TIME, LAP, SHAFT_DEEP } from '@/lib/art/deep-dive';
import { type DiveView, deepDive, shaftWall } from './deep-dive';

const like = new THREE.PerspectiveCamera(74, 0.5);
const uniform = (v: DiveView, name: string) => {
  let found: unknown;
  v.scene.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
    if (m?.uniforms?.[name]) found = m.uniforms[name].value;
  });
  return found;
};

describe('the shaft', () => {
  it('is one lap of wall that meets itself, turned inward, its ledge facing up', () => {
    const g = shaftWall(24);
    const [pos, nor] = [g.attributes.position, g.attributes.normal];
    let ups = 0;
    for (let i = 0; i < pos.count; i++) {
      const inward = nor.getX(i) * pos.getX(i) + nor.getZ(i) * pos.getZ(i);
      if (nor.getY(i) > 0.9) ups++;
      else expect(inward).toBeLessThanOrEqual(1e-6);
    }
    expect(ups).toBeGreaterThan(pos.count / 8);
    // The end of each turn is the start of the turn above it.
    const row = 25;
    const turn = pos.count / (LAP / COIL);
    for (const get of ['getX', 'getY', 'getZ'] as const)
      expect(pos[get](turn + row - 1)).toBeCloseTo(pos[get](0), 3);
  });

  it('keeps the great roots off the way you fall', () => {
    const v = deepDive(true);
    const m = new THREE.Matrix4();
    const [p, x, d] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    v.scene.traverse((o) => {
      if (!(o instanceof THREE.InstancedMesh) || !o.userData.growth || o.count !== 13) return;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m);
        p.setFromMatrixPosition(m).setY(0);
        x.setFromMatrixColumn(m, 0).setY(0).normalize();
        // How near its line comes to the middle.
        expect(d.crossVectors(p, x).length()).toBeGreaterThan(14);
      }
    });
  });
});

describe('the ride', () => {
  it('looks down the whole way, your ship before you with its nose down the shaft', () => {
    const v = deepDive(true);
    v.begin('earth', 'jungle', 'jungle');
    const way = new THREE.Vector3();
    for (let u = 0; u <= DIVE_TIME; u += 0.2) {
      v.update(u, u, 0, like);
      v.camera.getWorldDirection(way);
      expect(way.y).toBeLessThan(-0.8);
      expect(v.ship.pos.z).toBeLessThan(-10);
      // A ship's nose is its +z.
      expect(new THREE.Vector3(0, 0, 1).applyQuaternion(v.ship.turn).z).toBeLessThan(-0.7);
    }
  });

  it('starts and ends as the fight’s own camera sees it', () => {
    const v = deepDive(true);
    v.begin('earth', 'earth', 'mars');
    for (const u of [0, DIVE_TIME]) {
      v.update(1, u, 0, like);
      expect(v.ship.share).toBeCloseTo(0);
      expect(v.camera.fov).toBeCloseTo(like.fov);
      expect(v.worldShows).toBe(true);
    }
    v.update(1, DIVE_TIME / 2, 0, like);
    expect(v.ship.share).toBe(1);
    expect(v.worldShows).toBe(false);
  });

  it('lights the lip of the ground as it opens, and only then', () => {
    const v = deepDive(true);
    v.begin('earth', 'earth', 'mars');
    let lip: THREE.Object3D | undefined;
    v.scene.traverse((o) => {
      if (o.userData.lip) lip = o;
    });
    v.update(1, 0.3, 0, like);
    expect(uniform(v, 'uOpen')).toBeGreaterThan(0);
    expect(uniform(v, 'uOpen')).toBeLessThan(1);
    expect(lip?.visible).toBe(true);
    v.update(1, DIVE_TIME / 2, 0, like);
    expect(uniform(v, 'uOpen')).toBe(1);
    expect(lip?.visible).toBe(false);
  });

  it('turns from one ground to the other, and takes the light of where you come out', () => {
    const v = deepDive(true);
    v.begin('earth', 'jungle', 'jungle');
    expect((uniform(v, 'uGround') as THREE.Vector2).toArray()).toEqual([0, 1]);
    const jungle = (uniform(v, 'uOut') as THREE.Color).getHex();
    v.begin('jungle', 'earth', 'mars');
    expect((uniform(v, 'uGround') as THREE.Vector2).toArray()).toEqual([1, 0]);
    expect((uniform(v, 'uOut') as THREE.Color).getHex()).not.toBe(jungle);
  });

  it('goes on falling while the far side loads: the bottom stays as far below', () => {
    const v = deepDive(true);
    v.begin('earth', 'jungle', 'jungle');
    const left = () => (uniform(v, 'uBottom') as number) - (uniform(v, 'uAt') as number);
    v.update(1, DIVE_SWAP, 0, like);
    const was = left();
    v.update(30, DIVE_SWAP, 5000, like);
    expect(left()).toBeCloseTo(was);
    expect(uniform(v, 'uBottom')).toBeCloseTo(SHAFT_DEEP + 5000);
    expect(v.worldShows).toBe(false);
    // The wall has come along.
    const walls: number[] = [];
    v.scene.traverse((o) => {
      if (o.userData.tunnel) walls.push(-o.position.y);
    });
    const at = uniform(v, 'uAt') as number;
    expect(Math.min(...walls)).toBeLessThanOrEqual(at);
    expect(Math.max(...walls) + LAP).toBeGreaterThan(at + LAP / 2);
  });
});
