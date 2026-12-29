import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bandHead, type HeadKind } from './heads';

const KINDS: HeadKind[] = ['solace', 'beret', 'valve', 'hammer', 'delta', 'afro'];

describe('the heads of the band', () => {
  it.each(KINDS)('%s is whole, about one head high, and takes every moment', (kind) => {
    const head = bandHead(kind, null, false);
    for (const k of [0, 0.5, 1]) {
      head.lids(k);
      head.shine(k, k * 3);
    }
    const size = new THREE.Box3().setFromObject(head.group).getSize(new THREE.Vector3());
    for (const v of size.toArray()) {
      expect(v).toBeGreaterThan(0.15);
      expect(v).toBeLessThan(0.85);
    }
  });

  it('has the socket for the horn in front of the face of all four heads of the saxophonist', () => {
    for (const kind of KINDS.slice(0, 4))
      expect(bandHead(kind, null, false).mouth.z, kind).toBeGreaterThan(0.05);
  });

  it('moves the lids when he shuts his eyes', () => {
    const head = bandHead('solace', null, false);
    const pose = () => {
      const all: number[] = [];
      head.group.updateMatrixWorld(true);
      head.group.traverse((o) => all.push(...o.matrixWorld.elements));
      return all;
    };
    head.lids(0);
    const open = pose();
    head.lids(1);
    expect(pose()).not.toEqual(open);
  });
});
