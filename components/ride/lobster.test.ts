import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildLobster, fuse } from './lobster';

const CALM = { step: 0, pace: 0, rear: 0, slump: 0 };

describe('the space lobster', () => {
  it('stands on the sand, faces +z and is light enough to draw', () => {
    const l = buildLobster(null);
    l.update(0, CALM);
    const b = new THREE.Box3().setFromObject(l.group);
    expect(Math.abs(b.min.y)).toBeLessThan(0.15);
    expect(b.max.z - b.min.z).toBeGreaterThan(5);
    let tris = 0;
    l.group.traverse((o) => {
      if (o instanceof THREE.Mesh) tris += (o.geometry.index?.count ?? 0) / 3;
    });
    expect(tris).toBeLessThan(45000);
    l.dispose();
  });

  it('throws its claws up, and lies low when it is out of breath', () => {
    const l = buildLobster(null);
    const top = () => {
      // Its antennas are the highest otherwise.
      const s = new THREE.Vector3();
      return l.saddle.getWorldPosition(s).y;
    };
    l.update(0, CALM);
    l.group.updateMatrixWorld(true);
    const calm = top();
    const box = new THREE.Box3().setFromObject(l.group);
    l.update(0, { ...CALM, rear: 1 });
    expect(new THREE.Box3().setFromObject(l.group).max.y).toBeGreaterThan(box.max.y);
    l.update(0, { ...CALM, slump: 1 });
    l.group.updateMatrixWorld(true);
    expect(top()).toBeLessThan(calm - 0.3);
    l.dispose();
  });

  it('joins parts by material, with or without texture places', () => {
    const [a, b] = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()];
    const bare = new THREE.SphereGeometry(1, 6, 4);
    bare.deleteAttribute('uv');
    const g = new THREE.Group();
    g.add(
      new THREE.Mesh(bare, a),
      new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), a),
      new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), b),
    );
    fuse(g);
    expect(g.children).toHaveLength(2);
  });
});
