import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { MARS_GROUND } from '@/lib/art/space';
import { MINERS, minerAt } from '@/lib/art/space-canyon-miners';
import { MOVED, minersView } from './canyon-miners';

describe('the miners drawn', () => {
  const v = minersView();
  const meshes = v.group.children.filter(
    (o): o is THREE.InstancedMesh => o instanceof THREE.InstancedMesh,
  );
  const lights = v.group.children.find((o) => o.userData.sparks) as THREE.Points;
  const first = MINERS.findIndex((m) => m.job === 'pick');
  const spot = (m: THREE.InstancedMesh, i: number) => {
    const o = new THREE.Matrix4();
    m.getMatrixAt(i, o);
    return new THREE.Vector3().setFromMatrixPosition(o);
  };
  const sparks = () => {
    const hue = lights.geometry.attributes.aHue;
    let n = 0;
    for (let i = 0; i < lights.userData.sparks; i++) if (hue.getW(i) > 0) n++;
    return n;
  };

  it('stand where they work, in a few drawings only', () => {
    expect(v.group.position.y).toBe(MARS_GROUND);
    expect(meshes.length).toBeLessThan(12);
    const bodies = meshes.find((m) => m.count === MINERS.length) as THREE.InstancedMesh;
    const at = minerAt(MINERS[first], { aside: 0, going: 0 });
    expect(spot(bodies, 0).distanceTo(new THREE.Vector3(...at))).toBeLessThan(0.01);
  });

  it('strike sparks at work, and none when they have jumped aside', () => {
    const s = MINERS[first].s;
    let most = 0;
    for (let t = 0; t < 3; t += 0.1) {
      v.update(t, 0.1, null, s);
      most = Math.max(most, sparks());
    }
    expect(most).toBeGreaterThan(10);
    for (let t = 3; t < 5; t += 0.1) v.update(t, 0.1, s - 20, s);
    expect(v.now[0].aside).toBe(1);
    const before = spot(meshes[0], 0);
    v.update(5.1, 0.1, s - 20, s);
    expect(spot(meshes[0], 0).distanceTo(before)).toBeLessThan(0.01);
  });

  it('are not drawn from far away', () => {
    v.update(6, 0.1, null, MINERS[0].s - MOVED - 50);
    expect(v.group.visible).toBe(false);
    v.update(6, 0.1, null, MINERS[0].s);
    expect(v.group.visible).toBe(true);
  });
});
