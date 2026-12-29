import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BIRDS, LONE, LONE_IDS } from '@/lib/art/lone-buildings';
import { MARS_GROUND } from '@/lib/art/space';
import { loneBuildings } from './lone-buildings';

const weigh = (o: THREE.Object3D) => {
  let n = 0;
  o.traverse((m) => {
    if (m instanceof THREE.Mesh)
      n += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
  });
  return n;
};

describe('the lone buildings, drawn', () => {
  const view = loneBuildings(MARS_GROUND);
  const placed = (id: string) => view.group.getObjectByName(`lone-${id}`) as THREE.Group;
  const works = (id: string) =>
    placed(id).children.find((o) => o instanceof THREE.LOD) as THREE.LOD;

  it.each(LONE_IDS)('%s stands on its spot, as high as its plan', (id) => {
    const b = LONE[id];
    expect(placed(id).position.toArray()).toEqual([b.x, MARS_GROUND, b.z]);
    const box = new THREE.Box3().setFromObject(works(id).levels[0].object);
    expect(box.max.y).toBeGreaterThan(b.high * 0.92);
    expect(box.max.y).toBeLessThan(b.high * 1.08);
    // Its foot goes down into the sand.
    expect(box.min.y).toBeLessThan(0);
  });

  it.each(LONE_IDS)('%s is light enough for a phone, and plainer from far off', (id) => {
    const [near, far] = works(id).levels.map((l) => weigh(l.object));
    expect(near).toBeLessThan(60000);
    expect(far).toBeLessThan(near * 0.75);
  });

  it('wears the Mars air on everything solid', () => {
    view.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.Material;
      if (m instanceof THREE.MeshLambertMaterial || m instanceof THREE.MeshStandardMaterial)
        expect(m.userData.air).toBe(true);
    });
  });

  it('turns the turbine and flies the birds', () => {
    const fan = view.group.getObjectByName('fan') as THREE.Object3D;
    let flock: THREE.InstancedMesh | undefined;
    view.group.traverse((o) => {
      if (o.userData.birds) flock = o as THREE.InstancedMesh;
    });
    expect(flock?.count).toBe(BIRDS);
    const where = () => {
      const m = new THREE.Matrix4();
      flock?.getMatrixAt(0, m);
      return new THREE.Vector3().setFromMatrixPosition(m);
    };
    view.update(1);
    const [turn, at] = [fan.rotation.z, where()];
    view.update(2);
    expect(fan.rotation.z).not.toBe(turn);
    expect(where().distanceTo(at)).toBeGreaterThan(1);
  });
});
