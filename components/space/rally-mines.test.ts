import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MINES } from '@/lib/art/space-rally-land';
import { Forge, UMBER } from './copper';
import { BUCKETS, mineDome, minesView } from './rally-mines';

const triangles = (g: THREE.Object3D) => {
  let n = 0;
  g.traverse((o) => {
    const geo = (o as THREE.Mesh).geometry;
    if (geo) n += (geo.index?.count ?? geo.attributes.position.count) / 3;
  });
  return n;
};

describe('the dark mines', () => {
  const v = minesView({ value: 0 });

  it('stands every mine where the land has levelled a yard for it, at its size', () => {
    const stands = v.group.children.filter((c) => c instanceof THREE.Group);
    expect(stands).toHaveLength(MINES.length);
    MINES.forEach((m, i) => {
      expect(stands[i].position.x).toBe(m.x);
      expect(stands[i].position.z).toBe(m.z);
      expect(stands[i].scale.x).toBe(m.size);
    });
  });

  it('keeps each inside its yard', () => {
    v.group.updateMatrixWorld(true);
    const stands = v.group.children.filter((c) => c instanceof THREE.Group);
    MINES.forEach((m, i) => {
      const box = new THREE.Box3().setFromObject(stands[i], true);
      const far = Math.max(box.max.x - m.x, m.x - box.min.x, box.max.z - m.z, m.z - box.min.z);
      expect(far).toBeLessThan(m.r * 1.35);
    });
  });

  it('turns the bucket wheel, slowly', () => {
    const wheel = () => {
      let out: THREE.Object3D | undefined;
      v.group.traverse((o) => {
        if (o.position.x === BUCKETS.at[0] && o.position.y === BUCKETS.at[1]) out = o;
      });
      return (out as THREE.Object3D).rotation.z;
    };
    v.update(0);
    const a = wheel();
    v.update(1);
    expect(Math.abs(wheel() - a)).toBeGreaterThan(0.2);
    expect(Math.abs(wheel() - a)).toBeLessThan(1);
  });

  it('stays light: few drawings, and few enough triangles for a phone', () => {
    // From each factory in turn, the hardest places to draw from: only what is seen there counts.
    v.group.updateMatrixWorld(true);
    for (const m of MINES.filter((q) => q.kind === 'foundry')) {
      const eye = new THREE.PerspectiveCamera();
      eye.position.set(m.x, v.group.position.y, m.z);
      eye.updateMatrixWorld();
      v.group.traverse((o) => {
        if (o instanceof THREE.LOD) o.update(eye);
      });
      let [drawings, tris] = [0, 0];
      v.group.traverseVisible((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        drawings++;
        tris += triangles(new THREE.Mesh(o.geometry));
      });
      expect(drawings).toBeLessThan(40);
      expect(tris).toBeLessThan(210_000);
    }
  });

  it('builds a dome of any size, lit from within', () => {
    for (const r of [12, 40, 70]) {
      const f = new Forge(false, UMBER);
      mineDome(f, r, 7);
      const made = f.finish(new THREE.Vector3(0, 1, 0), [], [], new THREE.MeshBasicMaterial());
      expect(made.children.some((c) => c.userData.light)).toBe(true);
      const box = new THREE.Box3().setFromObject(made);
      expect(box.max.y).toBeGreaterThan(r * 0.8);
      expect(box.max.x).toBeLessThan(r * 1.2);
    }
  });
});
