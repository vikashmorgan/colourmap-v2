import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { daliCloth } from './cloth';
import { daliHead } from './head';

const size = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());

describe("Dalí's head", () => {
  const head = daliHead(daliCloth(null), null, false);

  it('has a moustache that stays over his cheeks, no wider than his ears', () => {
    const s = size(head.group);
    expect(s.x).toBeLessThan(1.7);
    expect(s.y).toBeGreaterThan(s.x);
  });

  it('does not stare: his lids come down to the iris, and cover the eye when he blinks', () => {
    // From the front, straight at the eye: what is hit first just over and on its middle.
    const seen = (up: number) => {
      head.group.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(
        new THREE.Vector3(0.265, 0.1 + up, 3),
        new THREE.Vector3(0, 0, -1),
      );
      const [hit] = ray.intersectObject(head.group, true);
      return (hit.object as THREE.Mesh).material as THREE.MeshStandardMaterial;
    };
    head.look(0, 0, 0);
    const lid = seen(0.1);
    expect(seen(0)).not.toBe(lid);
    head.look(0, 0, 1);
    expect(seen(0)).toBe(lid);
    head.look(0, 0, 0);
  });

  it('smiles: the corners of his mouth are higher than its middle, and his lips do not stick out', () => {
    let line: THREE.Box3 | null = null;
    const p = new THREE.Vector3();
    let [middle, corner, front] = [0, 0, 0];
    head.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o.name !== 'smile') return;
      line = new THREE.Box3().setFromObject(o);
      const at = o.geometry.attributes.position;
      for (let i = 0; i < at.count; i++) {
        p.fromBufferAttribute(at, i);
        if (Math.abs(p.x) < 0.03) middle = p.y;
        if (Math.abs(p.x) > 0.31) corner = p.y;
        front = Math.max(front, p.z);
      }
    });
    expect(line).not.toBeNull();
    expect(corner).toBeGreaterThan(middle + 0.09);
    // Well behind the tip of his nose.
    expect(front).toBeLessThan(0.85);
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
