import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { GUN_IDS } from '@/lib/art/space-crabs';
import {
  BEAMS,
  buildGun,
  faceRibbon,
  IMPACT_LIFE,
  kickOf,
  RayFx,
  SHARD_LIFE,
  SHARDS,
  SPARKS,
} from './ray-guns';

const tip = new THREE.Vector3(0, 2, 62);
const eye = new THREE.Vector3(0, 5, 50);

describe('the ray guns', () => {
  it('builds both, their light leaving well ahead of the hand', () => {
    for (const id of GUN_IDS) {
      const g = buildGun(id);
      g.update(1, 2);
      expect(g.tip.position.z).toBeGreaterThan(1);
    }
  });

  it('kicks on a shot and settles, the ray gun harder', () => {
    expect(kickOf('ray', 0)).toBeGreaterThan(kickOf('machine', 0));
    expect(kickOf('ray', 1)).toBe(0);
  });

  it('shows a beam and its impact, then lets them go', () => {
    const fx = new RayFx();
    fx.on({ type: 'shot', gun: 'ray', from: [0, 2, 62], to: [0, 0, 90] }, tip);
    fx.on({ type: 'hit', pos: [0, 1, 80], gun: 'ray', id: 1 }, tip);
    fx.update(1 / 60, [], eye);
    expect(fx.counts).toMatchObject({ beams: 1, impacts: 1 });
    expect(fx.counts.sparks).toBeGreaterThan(5);
    for (let t = 0; t < IMPACT_LIFE + 0.6; t += 1 / 60) fx.update(1 / 60, [], eye);
    expect(fx.counts).toMatchObject({ beams: 0, impacts: 0, sparks: 0 });
    fx.dispose();
  });

  it('draws machine-gun bolts, not beams', () => {
    const fx = new RayFx();
    fx.on({ type: 'shot', gun: 'machine', from: [0, 2, 62], to: [0, 0, 90] }, tip);
    fx.update(1 / 60, [{ id: 1, pos: [0, 2, 65], dir: [0, 0, 1], left: 20 }], eye);
    expect(fx.counts.beams).toBe(0);
    const bolts = fx.group.children.find((o) => o instanceof THREE.InstancedMesh && o.count === 1);
    expect(bolts).toBeDefined();
  });

  it('bursts a crab into shell chips that settle and go, never past the pools', () => {
    const fx = new RayFx();
    for (let i = 0; i < 9; i++) {
      fx.on({ type: 'pop', pos: [0, 1, 80], kind: 'brute', id: i }, tip);
      fx.on({ type: 'land', pos: [0, 0, 80], kind: 'scuttler' }, tip);
      fx.on({ type: 'shot', gun: 'ray', from: [0, 2, 62], to: [0, 0, 90] }, tip);
      fx.on({ type: 'wall', pos: [0, 0, 90], gun: 'ray' }, tip);
    }
    fx.update(1 / 60, [], eye);
    expect(fx.counts.shards).toBeLessThanOrEqual(SHARDS);
    expect(fx.counts.sparks).toBeLessThanOrEqual(SPARKS);
    expect(fx.counts.beams).toBe(BEAMS);
    for (let t = 0; t < SHARD_LIFE + 0.1; t += 1 / 60) fx.update(1 / 60, [], eye);
    expect(fx.counts.shards).toBe(0);
  });

  it('lays a ribbon from end to end', () => {
    const o = new THREE.Object3D();
    const a = new THREE.Vector3(1, 2, 3);
    const b = new THREE.Vector3(1, 2, 13);
    faceRibbon(o, a, b, 1, eye);
    expect(new THREE.Vector3(0, -0.5, 0).applyMatrix4(o.matrix).distanceTo(a)).toBeLessThan(1e-6);
    expect(new THREE.Vector3(0, 0.5, 0).applyMatrix4(o.matrix).distanceTo(b)).toBeLessThan(1e-6);
  });
});
