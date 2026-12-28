import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FORK, pull } from './rebel-trousers';
import { buildRebel, ROBOT_KINDS } from './rebels';

/** What you meet first from the front and from behind, at a place on the body (m, before scaling). */
function met(r: ReturnType<typeof buildRebel>, x: number, y: number, way: 1 | -1) {
  const ray = new THREE.Raycaster(
    new THREE.Vector3(x, y, way * 4),
    new THREE.Vector3(0, 0, -way),
    0,
    4,
  );
  return ray.intersectObject(r.group, true).map((h) => h.object.userData.part as string);
}

describe('the robots’ trousers', () => {
  it.each(ROBOT_KINDS)('%s has cloth from the belt to the knee, all in one piece', (kind) => {
    const r = buildRebel(kind);
    for (const [t, walk] of [
      [0, 0],
      [0.25, 1],
    ]) {
      r.update(t, walk);
      r.group.updateMatrixWorld(true);
      const cloth: THREE.Object3D[] = [];
      const parts: string[] = [];
      r.group.traverse((o) => {
        if (!o.userData.part) return;
        parts.push(o.userData.part);
        if (o.userData.part === 'trousers weave') cloth.push(o);
      });
      expect(cloth).toHaveLength(1);
      // Nothing is left of the bare hips.
      expect(parts.filter((p) => p.startsWith('pelvis') || p.startsWith('thigh'))).toEqual([]);
      const hips = cloth[0].getWorldPosition(new THREE.Vector3());
      const size = cloth[0].getWorldScale(new THREE.Vector3()).x;
      for (const down of [-0.02, -0.07, -0.12])
        for (const x of [-0.09, -0.02, 0.02, 0.09])
          expect(met(r, hips.x + x * size, hips.y + down * size, 1), `${x} ${down}`).toContain(
            'trousers weave',
          );
    }
    r.dispose();
  });

  it.each([{}, { slim: true }])('part low, in a level piece and no sharp V: %o', (choice) => {
    const r = buildRebel('robot-tall', null, { ...choice, cut: 'straight', bare: true });
    r.update(0, 0);
    r.group.updateMatrixWorld(true);
    let cloth = new THREE.Object3D();
    r.group.traverse((o) => {
      if (o.userData.part === 'trousers weave') cloth = o;
    });
    const at = cloth.getWorldPosition(new THREE.Vector3());
    const size = cloth.getWorldScale(new THREE.Vector3()).x;
    const shut = (x: number, y: number) =>
      met(r, at.x + x * size, at.y + y * size, 1).includes('trousers weave');
    // All shut down to the fork, and just under it already open for a few centimetres.
    for (const x of [-0.015, 0.001, 0.015]) {
      for (let y = -0.02; y > FORK[0] + 0.01; y -= 0.02) expect(shut(x, y), `${x} ${y}`).toBe(true);
      expect(shut(x, FORK[1] - 0.02), `under the fork at ${x}`).toBe(false);
    }
    expect(shut(0.12, FORK[1] - 0.02)).toBe(true);
    r.dispose();
  });

  it('can still be drawn once their shape is only on the graphics card', () => {
    const r = buildRebel('robot-tall');
    r.group.traverse((o) => {
      if (!(o instanceof THREE.SkinnedMesh)) return;
      expect(o.boundingSphere?.radius).toBeGreaterThan(0.5);
      expect(o.boundingBox?.isEmpty()).toBe(false);
    });
    r.dispose();
  });

  it('go with the hips at the belt, the thigh above the knee and the shin below it', () => {
    expect(pull(0.1, 0.04)).toEqual([0, 0, 0]);
    expect(pull(0.1, -0.32)[0]).toBeCloseTo(1);
    expect(pull(0.1, -0.7)[1]).toBeCloseTo(1);
    // The middle seam stays together, over the place where the legs part: half with each thigh.
    for (const y of [-0.05, -0.12, FORK[0]]) {
      const [own, shin, other] = pull(0, y);
      expect(own).toBeCloseTo(other);
      expect(own + other).toBeLessThan(0.7);
      expect(shin).toBe(0);
    }
    for (let y = 0.05; y > -0.9; y -= 0.05) {
      const [thigh, shin, other] = pull(0.12, y);
      expect(thigh + shin + other).toBeLessThanOrEqual(1);
      expect(Math.min(thigh, shin, other)).toBeGreaterThanOrEqual(0);
    }
  });
});
