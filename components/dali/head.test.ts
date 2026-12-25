import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { daliCloth } from './cloth';
import { daliHead } from './head';

const size = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());

describe("Dalí's head", () => {
  const head = daliHead(daliCloth(null), null, false);

  it('has a moustache wider than his face, that turns up', () => {
    const s = size(head.group);
    expect(s.x).toBeGreaterThan(1.6);
    expect(s.y).toBeGreaterThan(s.x * 0.7);
  });

  it('looks about, and shuts his eyes', () => {
    const turns = () => {
      const out: number[] = [];
      head.group.traverse((o) => out.push(o.rotation.x, o.rotation.y));
      return out;
    };
    head.look(0, 0, 0);
    const open = turns();
    head.look(0.3, 0.1, 0);
    const aside = turns();
    expect(aside.filter((v, i) => v !== open[i]).length).toBeGreaterThanOrEqual(4);
    head.look(0.3, 0.1, 1);
    expect(turns().filter((v, i) => v !== aside[i])).toHaveLength(2);
  });
});
