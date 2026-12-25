import * as THREE from 'three';
import { afterAll, describe, expect, it } from 'vitest';
import { buildVelo, REST, WHEEL } from './velo';

const v = buildVelo(null);
afterAll(() => v.dispose());
const box = () => {
  v.group.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(v.him.group);
};
const flames = () => {
  let n = 0;
  v.group.traverseVisible((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial) n++;
  });
  return n;
};

describe('the petit vélo', () => {
  it('stands on two small wheels, far too small for him', () => {
    v.update(REST);
    v.group.updateMatrixWorld(true);
    const all = new THREE.Box3();
    v.group.traverse((o) => {
      // The rockets' flames are drawn at another size than their shape is.
      if (o instanceof THREE.Mesh && !(o.material instanceof THREE.ShaderMaterial))
        all.expandByObject(o);
    });
    expect(all.min.y).toBeGreaterThan(-0.05);
    expect(all.min.y).toBeLessThan(0.05);
    expect(all.max.y).toBeGreaterThan(WHEEL * 2 * 2.5);
  });

  it('sticks his legs out to the sides for joy', () => {
    v.update(REST);
    const calm = box();
    v.update({ ...REST, whee: 1 });
    const joy = box();
    expect(joy.max.x - joy.min.x).toBeGreaterThan(calm.max.x - calm.min.x + 0.5);
  });

  it('raises a hand to wave', () => {
    v.update({ ...REST, wave: 1 });
    expect(box().min.x).toBeLessThan(-0.45);
  });

  it('shows the rockets burning only while they do', () => {
    v.update(REST);
    expect(flames()).toBe(0);
    v.update({ ...REST, flame: 1 });
    expect(flames()).toBe(4);
  });
});
