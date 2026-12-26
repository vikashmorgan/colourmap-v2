import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  CRABS,
  type Crab,
  type CrabKind,
  POP_TIME,
  SNAP_AT,
  SNAP_TIME,
} from '@/lib/art/space-crabs';
import { buildSpaceCrab, EYES, flareOf, snapPose, weld } from './space-crab';

const crab = (kind: CrabKind, o: Partial<Crab> = {}): Crab => ({
  id: 1,
  kind,
  pos: [0, 0],
  y: 0,
  hp: CRABS[kind].hp,
  yaw: 0,
  state: 'run',
  since: 1,
  side: 1,
  turnAt: 1,
  push: [0, 0],
  hurt: 0,
  ...o,
});

const meshes = (g: THREE.Object3D) => {
  let n = 0;
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) n++;
  });
  return n;
};

describe('the space crabs', () => {
  it('makes a low wide scuttler and a brute that towers over you', () => {
    const size = (k: CrabKind) => {
      const v = buildSpaceCrab(k);
      v.update(0, crab(k));
      return new THREE.Box3().setFromObject(v.group).getSize(new THREE.Vector3());
    };
    const small = size('scuttler');
    const big = size('brute');
    expect(small.x).toBeGreaterThan(small.y * 1.4);
    expect(big.y).toBeGreaterThan(4);
  });

  it('stands on the floor', () => {
    const v = buildSpaceCrab('scuttler');
    v.update(0, crab('scuttler'));
    const low = new THREE.Box3().setFromObject(v.group).min.y;
    expect(Math.abs(low)).toBeLessThan(0.35);
    v.dispose();
  });

  it('is few enough draws for a phone', () => {
    expect(meshes(buildSpaceCrab('scuttler').group)).toBeLessThan(50);
  });

  it('gives some scuttlers bigger eyes, higher up, and leaves some as they were', () => {
    const top = (look: number) => {
      const v = buildSpaceCrab('scuttler', null, look);
      v.update(0, crab('scuttler'));
      const y = new THREE.Box3().setFromObject(v.group).max.y;
      expect(meshes(v.group)).toBeLessThan(50);
      v.dispose();
      return y;
    };
    const [small, big, biggest] = [top(0), top(1), top(2)];
    expect(big).toBeGreaterThan(small + 0.2);
    expect(biggest).toBeGreaterThan(big + 0.2);
    expect(top(3)).toBeCloseTo(small);
  });

  it('leaves clear space between two big eyes', () => {
    for (const look of [1, 2]) {
      const v = buildSpaceCrab('scuttler', null, look);
      v.update(0.7, crab('scuttler'));
      v.group.updateMatrixWorld(true);
      const r = (EYES[look]?.r ?? 0) * 1.28;
      const eyes: THREE.Vector3[] = [];
      v.group.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || !(o.geometry instanceof THREE.SphereGeometry)) return;
        if (Math.abs(o.geometry.parameters.radius - r) < 1e-6)
          eyes.push(o.getWorldPosition(new THREE.Vector3()));
      });
      expect(eyes).toHaveLength(2);
      expect(eyes[0].distanceTo(eyes[1])).toBeGreaterThan(2 * r);
      v.dispose();
    }
  });

  it('builds the golden crab, and swells it like the others', () => {
    const v = buildSpaceCrab('golden');
    expect(v.kind).toBe('golden');
    v.update(1, crab('golden'));
    const calm = v.group.scale.x;
    v.update(1.01, crab('golden', { state: 'pop', since: POP_TIME }));
    expect(v.group.scale.x).toBeCloseTo(calm * 1.3);
    v.dispose();
  });

  it('throws the brute at you in a new blow each time it snaps', () => {
    const v = buildSpaceCrab('brute');
    const reach = () => {
      v.update(1, crab('brute', { state: 'run' }));
      v.update(1, crab('brute', { state: 'snap', since: SNAP_TIME * 0.38 }));
      v.group.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(v.group).max.y;
    };
    const tops = [reach(), reach(), reach()].map((y) => y.toFixed(1));
    expect(new Set(tops).size).toBe(3);
    v.dispose();
  });

  it('swells as it is about to burst', () => {
    const v = buildSpaceCrab('scuttler', null, 5);
    v.update(1, crab('scuttler', { state: 'pop', since: POP_TIME }));
    expect(v.group.scale.x).toBeCloseTo(1.3);
    v.update(1, crab('scuttler'));
    expect(v.group.scale.x).toBe(1);
  });

  it('rears its claws, then shuts them', () => {
    expect(snapPose({ state: 'run', since: 0.3 })).toBe(0);
    expect(snapPose({ state: 'snap', since: SNAP_TIME * SNAP_AT * 0.99 })).toBeGreaterThan(0.95);
    expect(snapPose({ state: 'snap', since: SNAP_TIME })).toBe(0);
  });

  it('flares when hit and most of all as it bursts', () => {
    expect(flareOf({ state: 'run', since: 0, hurt: 0 })).toBe(0);
    expect(flareOf({ state: 'pop', since: POP_TIME, hurt: 0 })).toBeGreaterThan(
      flareOf({ state: 'run', since: 0, hurt: 1 }),
    );
  });

  it('welds meshes into one per material', () => {
    const m = new THREE.MeshBasicMaterial();
    const g = new THREE.Group();
    g.add(
      new THREE.Mesh(new THREE.BoxGeometry(), m),
      new THREE.Mesh(new THREE.BoxGeometry(), m),
      new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()),
    );
    expect(meshes(weld(g))).toBe(2);
  });
});
